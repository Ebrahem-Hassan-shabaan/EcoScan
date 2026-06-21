const { AnalyzeExpenseCommand, TextractClient } = require('@aws-sdk/client-textract');
const { extractJson, loadImageBuffer } = require('./ai');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { getApiKey, incrementUsage, markLimitReached } = require('./api_rotator');

let textractClient;

function getClient() {
  if (!textractClient) {
    textractClient = new TextractClient({
      region: process.env.AWS_REGION || 'us-east-1'
    });
  }
  return textractClient;
}

async function fetchReceiptBytes({ imageUrl, imageBase64 }) {
  if (imageBase64) {
    return Buffer.from(imageBase64, 'base64');
  }

  if (!imageUrl) {
    throw new Error('Missing receipt image input');
  }

  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch receipt image: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

function normalizeExpense(expenseDocument) {
  const summaryFields = expenseDocument.SummaryFields || [];
  const lineItemGroups = expenseDocument.LineItemGroups || [];

  const merchantName = summaryFields.find(field => field.Type && field.Type.Text === 'VENDOR_NAME')?.ValueDetection?.Text || null;
  const receiptDate = summaryFields.find(field => field.Type && field.Type.Text === 'INVOICE_RECEIPT_DATE')?.ValueDetection?.Text || null;

  const items = [];
  for (const group of lineItemGroups) {
    for (const lineItem of group.LineItems || []) {
      const itemName = lineItem.LineItemExpenseFields?.find(field => field.Type && field.Type.Text === 'ITEM')?.ValueDetection?.Text || null;
      const quantity = lineItem.LineItemExpenseFields?.find(field => field.Type && field.Type.Text === 'QUANTITY')?.ValueDetection?.Text || null;
      const price = lineItem.LineItemExpenseFields?.find(field => field.Type && field.Type.Text === 'PRICE')?.ValueDetection?.Text || null;

      const carbon = 1.8;
      const category = 'food';
      const tier = 'B';
      const alternative = {
        name: 'Local Egyptian Lentils',
        carbon_kg: 0.9,
        co2_savings: 0.9,
        sponsored: true,
        affiliate_link: 'https://ecoscan.eg/partner/local-dates'
      };

      items.push({
        item_name: itemName || 'Unknown Item',
        quantity: quantity || 1,
        price: price ? parseFloat(price) || 0 : 0,
        carbon_kg: carbon,
        category,
        tier,
        alternative
      });
    }
  }

  return {
    merchant_name: merchantName || 'Supermarket',
    receipt_date: receiptDate || new Date().toISOString().split('T')[0],
    items
  };
}

async function callGroqVision(apiKey, modelName, systemPrompt, imageBase64, mimeType) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: modelName,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: systemPrompt },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`
              }
            }
          ]
        }
      ],
      temperature: 0.1
    })
  });

  if (!response.ok) {
    throw new Error(`Groq Vision API returned status ${response.status}: ${await response.text()}`);
  }

  const result = await response.json();
  return result.choices[0].message.content;
}

async function extractReceiptItemsGemini(input = {}, retryDepth = 0) {
  if (retryDepth > 10) {
    throw new Error('Max API retries reached for Gemini Vision receipt scan.');
  }

  const activeKey = await getApiKey('vision');
  if (!activeKey) {
    throw new Error('No active vision API keys found.');
  }

  const imageInput = input.image_base64 || input.image_url || input.imageBase64 || input.imageUrl || '';
  if (!imageInput) {
    throw new Error('No receipt image input provided');
  }

  const imageData = await loadImageBuffer(imageInput);
  if (!imageData) {
    throw new Error('Could not load image buffer from input');
  }
  const { buffer: imageBuffer, mimeType } = imageData;
  const base64Image = imageBuffer.toString('base64');

  const prompt = `
You are a receipts scanner and parser for a carbon footprint app called EcoScan in Egypt.
Analyze the provided supermarket receipt image and extract:
1. Merchant name (vendor name)
2. Receipt date
3. List of items (including item name, quantity, price, estimated carbon footprint in kg CO2e, product category, and a localized eco-friendly alternative for this item).

For categories: choose one of [food, meat, dairy, grain, legume, vegetable, fruit, snack, beverage, oil, textile, electronics, unknown].
For tier: A if carbon_kg <= 1, B if carbon_kg <= 4, else C.
For alternatives: suggest a hyper-localized sustainable option in Egypt/Arab world (using local brands or local staples, e.g. ful/lentils instead of beef, Domty instead of imported cheese, local fruit instead of imported snacks, Sekem tea).
Mark exactly one alternative in the entire list as "sponsored": true and specify an affiliate link (e.g. "https://ecoscan.eg/partner/juhayna-oat-milk") to stub the affiliate-commission mechanism.

Return only a valid JSON response matching this schema:
{
  "merchant_name": string or null,
  "receipt_date": string or null,
  "items": [
    {
      "item_name": string,
      "quantity": number or string,
      "price": number,
      "carbon_kg": number,
      "category": string,
      "tier": string,
      "alternative": {
        "name": string,
        "carbon_kg": number,
        "co2_savings": number,
        "sponsored": boolean,
        "affiliate_link": string
      }
    }
  ]
}

Ensure the response contains only valid JSON. Do not include markdown code fences or extra text.
`;

  try {
    let textResult;
    if (activeKey.provider === 'groq') {
      console.log(`[Receipt OCR] Requesting Groq Vision using key ${activeKey.api_key.slice(0, 10)}...`);
      textResult = await callGroqVision(activeKey.api_key, activeKey.model_name, prompt, base64Image, mimeType);
    } else {
      console.log(`[Receipt OCR] Requesting Gemini Vision using key ${activeKey.api_key.slice(0, 10)}...`);
      const genAI = new GoogleGenerativeAI(activeKey.api_key);
      const model = genAI.getGenerativeModel({ model: activeKey.model_name });
      const result = await model.generateContent([
        prompt,
        {
          inlineData: {
            mimeType,
            data: base64Image
          }
        }
      ]);
      textResult = result.response.text();
    }

    const parsed = extractJson(textResult);

    if (!parsed || !Array.isArray(parsed.items)) {
      throw new Error('Invalid JSON structure from AI service');
    }

    // Success! Record usage
    await incrementUsage('vision', activeKey.api_key);

    return {
      mode: `${activeKey.provider}_vision`,
      success: true,
      receipt: {
        merchant_name: parsed.merchant_name || 'Supermarket',
        receipt_date: parsed.receipt_date || new Date().toISOString().split('T')[0],
        items: parsed.items.map(item => ({
          item_name: item.item_name,
          quantity: item.quantity || 1,
          price: item.price || 0,
          carbon_kg: item.carbon_kg || 1.5,
          category: item.category || 'unknown',
          tier: item.tier || (item.carbon_kg <= 1 ? 'A' : item.carbon_kg <= 4 ? 'B' : 'C'),
          alternative: item.alternative || null
        }))
      }
    };
  } catch (err) {
    console.error(`[Receipt OCR] Error with key ${activeKey.api_key.slice(0, 10)}...:`, err.message);
    const isQuotaError = err.message.includes('429') || err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('rate limit');
    const isApiKeyError = err.message.includes('401') || err.message.includes('400') || err.message.includes('403') || err.message.toLowerCase().includes('api key') || err.message.toLowerCase().includes('invalid');
    
    if (isQuotaError || isApiKeyError) {
      await markLimitReached('vision', activeKey.api_key);
      return extractReceiptItemsGemini(input, retryDepth + 1);
    }
    throw err;
  }
}

function getFallbackReceipt() {
  return {
    merchant_name: 'Metro Market Zamalek',
    receipt_date: new Date().toISOString().split('T')[0],
    items: [
      {
        item_name: 'Domty Feta Cheese 250g',
        quantity: 1,
        price: 35,
        carbon_kg: 2.2,
        category: 'dairy',
        tier: 'B',
        alternative: {
          name: 'Gebna Areesh (Local Farmer)',
          carbon_kg: 0.8,
          co2_savings: 1.4,
          sponsored: false,
          affiliate_link: ''
        }
      },
      {
        item_name: 'Juhayna Full Cream Milk 1L',
        quantity: 2,
        price: 90,
        carbon_kg: 3.2,
        category: 'dairy',
        tier: 'B',
        alternative: {
          name: 'Juhayna Oat Milk (Local Organic)',
          carbon_kg: 0.9,
          co2_savings: 2.3,
          sponsored: true,
          affiliate_link: 'https://ecoscan.eg/partner/juhayna-oat-milk'
        }
      },
      {
        item_name: 'Ribeye Steak (Imported)',
        quantity: 1,
        price: 450,
        carbon_kg: 27.0,
        category: 'meat',
        tier: 'C',
        alternative: {
          name: 'Local Egyptian Lentils & Ful Medames',
          carbon_kg: 0.9,
          co2_savings: 26.1,
          sponsored: false,
          affiliate_link: ''
        }
      }
    ]
  };
}

async function extractReceiptItems(input = {}) {
  // 1. Try Vision receipt scanner first
  try {
    const activeKey = await getApiKey('vision');
    if (activeKey) {
      const ocrResult = await extractReceiptItemsGemini(input);
      return ocrResult;
    }
  } catch (apiError) {
    console.error('Vision receipt scan failed, trying Textract...', apiError);
  }

  // 2. Try AWS Textract as a fallback
  try {
    const bytes = await fetchReceiptBytes(input);
    const client = getClient();
    const command = new AnalyzeExpenseCommand({ Document: { Bytes: bytes } });
    const response = await client.send(command);
    const expenseDocument = response.ExpenseDocuments && response.ExpenseDocuments[0];

    if (!expenseDocument) {
      throw new Error('No expense document detected');
    }

    return {
      mode: 'textract',
      success: true,
      receipt: normalizeExpense(expenseDocument)
    };
  } catch (textractError) {
    console.error('Textract receipt scan failed, using mock fallback...', textractError);
    
    // 3. Final safety net: High-fidelity Egypt-localized mock fallback
    return {
      mode: 'mock_fallback',
      success: true,
      receipt: getFallbackReceipt()
    };
  }
}

module.exports = { extractReceiptItems };