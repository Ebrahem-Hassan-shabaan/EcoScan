const express = require('express');
const router = express.Router();
const { get, run } = require('../db');
const { identifyProduct, getEcoTwinAdvice } = require('../services/ai');

// POST /api/scan
// Body: { barcode?, product_name?, image_url?, image_base64?, use_vision? }
router.post('/', async (req, res) => {
  try {
    const { barcode, product_name, image_url, use_vision } = req.body || {};
    const image_base64 = req.body.image_base64 || req.body.image_base_64;
    let product = null;

    // Try barcode lookup first
    if (barcode) {
      product = await get('SELECT * FROM products WHERE barcode = ?', [barcode]);
    }

    // Try product name lookup
    if (!product && product_name) {
      product = await get('SELECT * FROM products WHERE name LIKE ? LIMIT 1', [`%${product_name}%`]);
    }

    // Use Vision AI if image provided or explicitly requested
    if (!product && (image_url || image_base64 || use_vision)) {
      const imageInput = image_base64 || image_url || '';
      const visionResult = await identifyProduct(imageInput);
      if (visionResult.success) {
        // Try to match vision result with DB
        product = await get('SELECT * FROM products WHERE name LIKE ? LIMIT 1', [`%${visionResult.product_name.split(' ')[0]}%`]);
        if (!product) {
          product = { id: null, name: visionResult.product_name, carbon_kg: visionResult.carbon_kg };
        }
      }
    }

    // Safety fallback
    if (!product) {
      product = { id: null, name: 'Unknown item (mock)', carbon_kg: 2.5, category: 'unknown' };
    }

    // Map to carbon score tier
    const carbon = product.carbon_kg || 2.5;
    let tier = 'C';
    if (carbon <= 1) tier = 'A';
    else if (carbon <= 4) tier = 'B';

    // Get Eco Twin advice
    let ecoTwinAdvice = null;
    try {
      const category = product.category || 'unknown';
      ecoTwinAdvice = await getEcoTwinAdvice(product.name, carbon, category);
    } catch (adviceErr) {
      console.error('Failed to get Eco Twin advice:', adviceErr);
    }

    res.json({ product, carbon_kg: carbon, tier, eco_twin_advice: ecoTwinAdvice });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'scan_failed' });
  }
});

module.exports = router;
