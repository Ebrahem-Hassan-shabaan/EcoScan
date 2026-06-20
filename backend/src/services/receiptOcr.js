const { AnalyzeExpenseCommand, TextractClient } = require('@aws-sdk/client-textract');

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

      items.push({ item_name: itemName, quantity, price });
    }
  }

  return {
    merchant_name: merchantName,
    receipt_date: receiptDate,
    items
  };
}

async function extractReceiptItems(input = {}) {
  try {
    const bytes = await fetchReceiptBytes(input);
    const client = getClient();
    const command = new AnalyzeExpenseCommand({ Document: { Bytes: bytes } });
    const response = await client.send(command);
    const expenseDocument = response.ExpenseDocuments && response.ExpenseDocuments[0];

    if (!expenseDocument) {
      return { mode: 'textract', success: false, error: 'No expense document detected', receipt: null };
    }

    return {
      mode: 'textract',
      success: true,
      receipt: normalizeExpense(expenseDocument)
    };
  } catch (error) {
    return {
      mode: 'textract_fallback',
      success: false,
      error: error.message,
      receipt: {
        merchant_name: null,
        receipt_date: null,
        items: []
      }
    };
  }
}

module.exports = { extractReceiptItems };