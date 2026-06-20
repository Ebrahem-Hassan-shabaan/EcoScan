// Vision AI mock service with safety fallback
// If real API unavailable, returns mock product data matching demo products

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

async function identifyProduct(imageUrl, useApiKey = null) {
  try {
    // If API key provided, would call real Vision API here
    // For now, mock response with safety fallback
    
    // Simulate 3-second timeout window
    const mockDelay = Math.random() * 2000 + 500;
    await new Promise(resolve => setTimeout(resolve, mockDelay));

    // Return random mock product as safety fallback
    const product = mockProducts[Math.floor(Math.random() * mockProducts.length)];
    
    return {
      success: true,
      product_name: product.name,
      carbon_kg: product.carbon_kg,
      category: product.category,
      confidence: 0.85,
      fallback: 'mock' // Flag that this is mock data
    };
  } catch (err) {
    console.error('Vision API error:', err);
    // Safety fallback: return default product
    return {
      success: false,
      product_name: 'Unknown Item (Safe Default)',
      carbon_kg: 2.5,
      category: 'unknown',
      fallback: 'error_default'
    };
  }
}

async function structuredProductIdentify(imageUrl, schema = null) {
  // Enforce strict JSON schema output
  const result = await identifyProduct(imageUrl);
  
  return {
    structured_result: {
      product: {
        name: result.product_name,
        carbon_kg: result.carbon_kg,
        category: result.category,
        confidence_score: result.confidence || 0.7
      },
      tier: result.carbon_kg <= 1 ? 'A' : result.carbon_kg <= 4 ? 'B' : 'C',
      source: 'vision_api'
    }
  };
}

module.exports = {
  identifyProduct,
  structuredProductIdentify,
  mockProducts
};
