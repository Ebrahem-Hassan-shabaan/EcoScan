const fs = require('fs');
const http = require('http');
const https = require('https');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { getApiKey, incrementUsage, markLimitReached } = require('./api_rotator');

const mockProducts = [
  { name: 'Lentil Soup', carbon_kg: 0.9, category: 'legume' },
  { name: 'Beef Steak (1kg)', carbon_kg: 27, category: 'meat' },
  { name: 'Chicken Breast', carbon_kg: 6.9, category: 'meat' },
  { name: 'Tomato', carbon_kg: 0.5, category: 'vegetable' },
  { name: 'Rice (white)', carbon_kg: 2.7, category: 'grain' },
  { name: 'Tofu', carbon_kg: 1.9, category: 'legume' },
  { name: 'Olive Oil', carbon_kg: 5.2, category: 'oil' },
  { name: 'Chocolate Bar', carbon_kg: 2.1, category: 'snack' },
  { name: 'Banana', carbon_kg: 0.9, category: 'fruit' },
  { name: 'Water Bottle (plastic)', carbon_kg: 0.8, category: 'beverage' }
];

function getGeminiModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY');
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash'
  });
}

function fetchBufferFromUrl(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https:') ? https : http;
    client
      .get(url, (response) => {
        if (response.statusCode && response.statusCode >= 400) {
          reject(new Error(`Image download failed with status ${response.statusCode}`));
          return;
        }

        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => resolve(Buffer.concat(chunks)));
      })
      .on('error', reject);
  });
}

async function loadImageBuffer(imageInput) {
  if (!imageInput) {
    return null;
  }

  if (Buffer.isBuffer(imageInput)) {
    return imageInput;
  }

  if (typeof imageInput === 'string') {
    if (imageInput.startsWith('data:')) {
      const mimeType = imageInput.slice(5, imageInput.indexOf(';')) || 'image/jpeg';
      const base64Data = imageInput.split(',')[1];
      return { buffer: Buffer.from(base64Data, 'base64'), mimeType };
    }

    if (imageInput.startsWith('http://') || imageInput.startsWith('https://')) {
      return { buffer: await fetchBufferFromUrl(imageInput), mimeType: 'image/jpeg' };
    }

    if (fs.existsSync(imageInput)) {
      return { buffer: await fs.promises.readFile(imageInput), mimeType: 'image/jpeg' };
    }

    if (/^[A-Za-z0-9+/=\r\n]+$/.test(imageInput)) {
      return { buffer: Buffer.from(imageInput, 'base64'), mimeType: 'image/jpeg' };
    }
  }

  return null;
}

function extractJson(text) {
  const trimmed = (text || '').trim();
  const fenced = trimmed.match(/```json\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1] : trimmed;

  try {
    return JSON.parse(candidate);
  } catch (firstError) {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw firstError;
  }
}

function getFallbackProduct() {
  const product = mockProducts[Math.floor(Math.random() * mockProducts.length)];
  return {
    success: false,
    product_name: product.name,
    carbon_kg: product.carbon_kg,
    category: product.category,
    confidence: 0.7,
    fallback: 'mock'
  };
}

async function callGroqChat(apiKey, modelName, systemPrompt, userPrompt) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: modelName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.2
    })
  });

  if (!response.ok) {
    throw new Error(`Groq API returned status ${response.status}: ${await response.text()}`);
  }

  const result = await response.json();
  return result.choices[0].message.content;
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

async function identifyProduct(imageInput, retryDepth = 0) {
  if (retryDepth > 10) {
    console.error('[Vision API] Max API retries reached. Falling back to mock data.');
    return getFallbackProduct();
  }

  const activeKey = await getApiKey('vision');
  if (!activeKey) {
    console.warn('[Vision API] No active API keys found. Using mock data.');
    return getFallbackProduct();
  }

  try {
    const imageData = await loadImageBuffer(imageInput);
    if (!imageData) {
      return getFallbackProduct();
    }
    const { buffer: imageBuffer, mimeType } = imageData;
    const base64Image = imageBuffer.toString('base64');

    const prompt = `
You are identifying a product from an image for a carbon footprint app.
Return only valid JSON with exactly these fields:
{
  "product_name": string,
  "carbon_kg": number,
  "category": string,
  "confidence": number
}

Rules:
- product_name: short common product name
- carbon_kg: estimated carbon footprint in kg CO2e for the product
- category: one of [food, meat, dairy, grain, legume, vegetable, fruit, snack, beverage, oil, textile, electronics, unknown]
- confidence: number between 0 and 1
- If unsure, choose the closest likely product and lower confidence
- Do not include markdown, code fences, or extra text
`;

    let textResult;
    if (activeKey.provider === 'groq') {
      console.log(`[Vision API] Requesting Groq Vision using key ${activeKey.api_key.slice(0, 10)}...`);
      textResult = await callGroqVision(activeKey.api_key, activeKey.model_name, prompt, base64Image, mimeType);
    } else {
      console.log(`[Vision API] Requesting Gemini Vision using key ${activeKey.api_key.slice(0, 10)}...`);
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

    if (!parsed || typeof parsed.product_name !== 'string') {
      return getFallbackProduct();
    }

    // Success! Record usage
    await incrementUsage('vision', activeKey.api_key);

    return {
      success: true,
      product_name: parsed.product_name,
      carbon_kg: Number(parsed.carbon_kg) || 2.5,
      category: parsed.category || 'unknown',
      confidence: Number(parsed.confidence) || 0.7,
      fallback: 'api'
    };
  } catch (err) {
    console.error(`[Vision API] Error with key ${activeKey.api_key.slice(0, 10)}...:`, err.message);
    const isQuotaError = err.message.includes('429') || err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('rate limit');
    const isApiKeyError = err.message.includes('401') || err.message.includes('400') || err.message.includes('403') || err.message.toLowerCase().includes('api key') || err.message.toLowerCase().includes('invalid');
    
    if (isQuotaError || isApiKeyError) {
      await markLimitReached('vision', activeKey.api_key);
      // Retry recursively with the next key
      return identifyProduct(imageInput, retryDepth + 1);
    }
    return getFallbackProduct();
  }
}

async function structuredProductIdentify(imageInput) {
  const result = await identifyProduct(imageInput);
  return {
    structured_result: {
      product: {
        name: result.product_name,
        carbon_kg: result.carbon_kg,
        category: result.category,
        confidence_score: result.confidence || 0.7
      },
      tier: result.carbon_kg <= 1 ? 'A' : result.carbon_kg <= 4 ? 'B' : 'C',
      source: result.fallback === 'api' ? 'api' : 'mock'
    }
  };
}

async function getEcoTwinAdvice(productName, carbonKg, category, retryDepth = 0) {
  if (retryDepth > 10) {
    throw new Error('Max API retries reached for Eco Twin advice.');
  }

  let activeKey = null;
  try {
    activeKey = await getApiKey('reasoning');
    if (!activeKey) {
      throw new Error('No active reasoning keys found.');
    }

    const prompt = `
You are the Eco Twin coach for an eco-friendly carbon footprint app. Your job is to suggest sustainable, hyper-localized alternative products for Egypt and the Arab world, and provide a short, encouraging coaching advice.

Current scanned product:
- Name: "${productName}"
- Carbon Footprint: ${carbonKg} kg CO2e
- Category: "${category}"

Rules:
1. Provide a response in valid JSON matching this schema:
{
  "advice": string,
  "alternatives": [
    {
      "name": string,
      "carbon_kg": number,
      "category": string,
      "co2_savings": number,
      "impact_equivalent": string,
      "sponsored": boolean,
      "affiliate_link": string
    }
  ]
}

2. Suggest 1 to 2 alternatives.
3. For alternatives, prioritize hyper-localized context relevant to Egypt/Arab world.
   - For dairy/cheese, suggest local white cheese (e.g. Domty, Gebna Beyda, Areesh cheese) or local oat/almond milk (Juhayna, Lamar).
   - For meats, suggest local legumes (Egyptian fava beans/ful, lentils, chickpeas).
   - For snacks/chocolates, suggest local organic dates (Abu Auf, Siwa dates) or local herbal teas (Isis, Sekem).
   - Alternatives MUST have lower carbon footprint than the scanned product.
4. "co2_savings" is the difference: current carbon_kg minus alternative's carbon_kg.
5. "impact_equivalent" should express co2_savings in relatable, fun local terms (e.g., equivalent to "charging an iPhone in Cairo 120 times", "driving a Cairo microbus/toktok for 0.5 km", or "running a washing machine in Egypt for 2 cycles").
6. Set "sponsored" to true for exactly one alternative to stub the affiliate-commission mechanism, and provide a fake affiliate link like "https://ecoscan.eg/partner/local-dates".
7. "advice" should be a short personalized message (1-2 sentences) in a friendly coaching tone, containing Egyptian/Arab cultural touchpoints if appropriate (e.g., mentioning Cairo, local supermarkets, or saving the local environment).
8. Return ONLY valid JSON. No markdown formatting, code block fences, or extra text.
`;
    let textResult;
    if (activeKey.provider === 'groq') {
      console.log(`[Reasoning API] Requesting Groq Chat using key ${activeKey.api_key.slice(0, 10)}...`);
      textResult = await callGroqChat(activeKey.api_key, activeKey.model_name, "You are the Eco Twin coach for EcoScan.", prompt);
    } else {
      console.log(`[Reasoning API] Requesting Gemini Chat using key ${activeKey.api_key.slice(0, 10)}...`);
      const genAI = new GoogleGenerativeAI(activeKey.api_key);
      const model = genAI.getGenerativeModel({ model: activeKey.model_name });
      const result = await model.generateContent([prompt]);
      textResult = result.response.text();
    }

    const parsed = extractJson(textResult);

    if (!parsed || !parsed.advice || !Array.isArray(parsed.alternatives)) {
      throw new Error('Invalid JSON response format from AI service');
    }

    // Success! Record usage
    await incrementUsage('reasoning', activeKey.api_key);

    return parsed;
  } catch (err) {
    const keyMsg = activeKey ? `key ${activeKey.api_key.slice(0, 10)}...` : 'unknown key';
    console.error(`[Reasoning API] Error with ${keyMsg}:`, err.message);
    const isQuotaError = activeKey && (err.message.includes('429') || err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('rate limit'));
    const isApiKeyError = activeKey && (err.message.includes('401') || err.message.includes('400') || err.message.includes('403') || err.message.toLowerCase().includes('api key') || err.message.toLowerCase().includes('invalid'));
    
    if (isQuotaError || isApiKeyError) {
      await markLimitReached('reasoning', activeKey.api_key);
      // Retry recursively with the next key
      return getEcoTwinAdvice(productName, carbonKg, category, retryDepth + 1);
    }
    
    // Default fallback advice if error is not quota-related
    const mockAlt = category === 'meat' ? { name: 'Local Egyptian Lentils', carbon_kg: 0.9 } : { name: 'Local Organic Dates', carbon_kg: 0.8 };
    const savings = Math.max(0.1, carbonKg - mockAlt.carbon_kg);
    return {
      advice: `Nice effort! Consider swapping this for local Egyptian options to reduce emissions and support regional farmers in Egypt.`,
      alternatives: [
        {
          name: mockAlt.name,
          carbon_kg: mockAlt.carbon_kg,
          category: category,
          co2_savings: parseFloat(savings.toFixed(2)),
          impact_equivalent: `equivalent to running a washing machine in Cairo for 1 cycle`,
          sponsored: true,
          affiliate_link: `https://ecoscan.eg/partner/local-dates`
        }
      ]
    };
  }
}

async function getHistoryCoachAdvice(scans, retryDepth = 0) {
  if (retryDepth > 10) {
    throw new Error('Max API retries reached for history coach advice.');
  }

  let activeKey = null;
  try {
    activeKey = await getApiKey('reasoning');
    if (!activeKey) {
      throw new Error('No active reasoning keys found.');
    }

    const scanSummary = scans.map(s => `- Product: "${s.name}", Category: "${s.category || 'unknown'}", Carbon: ${s.carbon_kg} kg CO2e, Date: ${s.created_at}`).join('\n');
    const prompt = `
You are the Eco Twin coach for EcoScan, a carbon footprint tracking app in Egypt. Review the user's recent scan history:
${scanSummary}

Analyze their carbon footprint trend and habits, and return a JSON object with this schema:
{
  "summary": string,
  "weekly_tip": string,
  "savings_achievement": string
}

Rules:
1. "summary": 2-3 sentences summarizing their carbon performance. Keep it hyper-localized to Egypt/Arab world (mentioning Cairo, EGP, or local habits).
2. "weekly_tip": A concrete, actionable tip to lower their footprint this week by shopping at regional supermarkets or picking local brands (e.g. Juhayna, Domty, Sekem).
3. "savings_achievement": A friendly encouraging statement highlighting their positive contribution.
4. Return ONLY valid JSON. No markdown code fences.
`;
    let textResult;
    if (activeKey.provider === 'groq') {
      console.log(`[Coach API] Requesting Groq Chat using key ${activeKey.api_key.slice(0, 10)}...`);
      textResult = await callGroqChat(activeKey.api_key, activeKey.model_name, "You are the Eco Twin coach for EcoScan in Egypt.", prompt);
    } else {
      console.log(`[Coach API] Requesting Gemini Chat using key ${activeKey.api_key.slice(0, 10)}...`);
      const genAI = new GoogleGenerativeAI(activeKey.api_key);
      const model = genAI.getGenerativeModel({ model: activeKey.model_name });
      const result = await model.generateContent([prompt]);
      textResult = result.response.text();
    }

    const parsed = extractJson(textResult);

    if (!parsed || !parsed.summary || !parsed.weekly_tip || !parsed.savings_achievement) {
      throw new Error('Invalid JSON response format from AI service');
    }

    // Success! Record usage
    await incrementUsage('reasoning', activeKey.api_key);

    return parsed;
  } catch (err) {
    const keyMsg = activeKey ? `key ${activeKey.api_key.slice(0, 10)}...` : 'unknown key';
    console.error(`[Coach API] Error with ${keyMsg}:`, err.message);
    const isQuotaError = activeKey && (err.message.includes('429') || err.message.toLowerCase().includes('quota') || err.message.toLowerCase().includes('rate limit'));
    const isApiKeyError = activeKey && (err.message.includes('401') || err.message.includes('400') || err.message.includes('403') || err.message.toLowerCase().includes('api key') || err.message.toLowerCase().includes('invalid'));
    
    if (isQuotaError || isApiKeyError) {
      await markLimitReached('reasoning', activeKey.api_key);
      return getHistoryCoachAdvice(scans, retryDepth + 1);
    }
    
    return {
      summary: "You are doing great tracking your footprint. Keep scanning to understand your impact better.",
      weekly_tip: "Try swapping imported dairy for local Egyptian brands like Domty or Juhayna on your next supermarket trip.",
      savings_achievement: "By tracking your scans, you are taking the first step towards a greener Egypt."
    };
  }
}

module.exports = {
  identifyProduct,
  structuredProductIdentify,
  getEcoTwinAdvice,
  getHistoryCoachAdvice,
  getGeminiModel,
  extractJson,
  loadImageBuffer,
  mockProducts
};