const express = require('express');
const router = express.Router();
const { get, run, all } = require('../db');
const { identifyProduct, getEcoTwinAdvice } = require('../services/ai');

// POST /api/scan
// Body: { barcode?, product_name?, image_url?, image_base64?, use_vision? }
router.post('/', async (req, res) => {
  try {
    const { barcode, product_name, use_vision } = req.body || {};
    const image_base64 = req.body.image_base64 || req.body.image_base_64;
    const image_url = req.body.image_url;

    let product = null;
    let dataSource = 'AI-estimated';  // Default: نعتبره تقدير AI لحد ما نجد مصدر أفضل

    // 1️⃣ جرب البحث بالباركود أولاً (أسرع وأدق)
    if (barcode) {
      product = await get('SELECT * FROM products WHERE barcode = ?', [barcode]);
      if (product) dataSource = 'API-verified';
    }

    // 2️⃣ جرب البحث بالاسم في الكاش المحلي
    if (!product && product_name) {
      product = await get(
        `SELECT * FROM products WHERE name LIKE ? LIMIT 1`,
        [`%${product_name}%`]
      );
      if (product) dataSource = 'API-verified';
    }

    // 3️⃣ استخدام AI Vision إذا وُجدت صورة أو طُلب صراحةً
    let visionResult = null;
    if (!product && (image_url || image_base64 || use_vision)) {
      const imageInput = image_base64 || image_url || '';
      visionResult = await identifyProduct(imageInput);

      if (visionResult.success) {
        dataSource = 'AI-estimated';

        // حاول مطابقة اسم المنتج في الكاش المحلي
        const firstWord = visionResult.product_name.split(' ')[0];
        const cached = await get(
          'SELECT * FROM products WHERE name LIKE ? LIMIT 1',
          [`%${firstWord}%`]
        );

        if (cached) {
          product = cached;
          dataSource = 'API-verified';
        } else {
          // منتج جديد من AI — نخزنه في الكاش مؤقتاً بعلامة AI-estimated
          product = {
            id: null,
            name: visionResult.product_name,
            carbon_kg: visionResult.carbon_kg,
            category: visionResult.category || 'unknown',
            source_tag: 'AI-estimated'
          };
        }
      }
    }

    // 4️⃣ Safety fallback إذا فشل كل شيء
    if (!product) {
      product = {
        id: null,
        name: 'Unknown item',
        carbon_kg: 2.5,
        category: 'unknown',
        source_tag: 'AI-estimated'
      };
    }

    // احسب الـ Tier
    const carbon = product.carbon_kg || 2.5;
    let tier = 'C';
    if (carbon <= 1) tier = 'A';
    else if (carbon <= 4) tier = 'B';

    // احسب الـ confidence label
    const confidenceBadge = dataSource === 'API-verified'
      ? '✅ API Verified'
      : '🤖 AI Estimated';

    // 5️⃣ جلب Eco Twin Advice
    let ecoTwinAdvice = null;
    try {
      const category = product.category || 'unknown';
      ecoTwinAdvice = await getEcoTwinAdvice(product.name, carbon, category);
    } catch (adviceErr) {
      console.error('Failed to get Eco Twin advice:', adviceErr);
      ecoTwinAdvice = {
        advice: 'Consider choosing local Egyptian alternatives to reduce your footprint.',
        alternatives: []
      };
    }

    res.json({
      product: {
        id: product.id,
        name: product.name,
        carbon_kg: carbon,
        category: product.category || 'unknown'
      },
      carbon_kg: carbon,
      tier,
      data_source: dataSource,
      confidence_badge: confidenceBadge,
      eco_twin_advice: ecoTwinAdvice
    });
  } catch (err) {
    console.error('[Scan] Error:', err.message);
    res.status(500).json({ error: 'scan_failed' });
  }
});

module.exports = router;
