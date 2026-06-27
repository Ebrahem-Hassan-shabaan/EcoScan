const express = require('express');
const router = express.Router();
const { all, get } = require('../db');

// GET /api/search?q=chicken&limit=10
// البحث النصي عن المنتجات باستخدام LIKE (Fuzzy matching)
router.get('/', async (req, res) => {
  try {
    const query = (req.query.q || '').trim();
    const limit = Math.min(parseInt(req.query.limit || '10'), 50);

    if (!query || query.length < 2) {
      return res.status(400).json({ error: 'Query must be at least 2 characters' });
    }

    const start = Date.now();

    // البحث في قاعدة البيانات المحلية أولاً
    const results = await all(
      `SELECT id, name, barcode, carbon_kg, category, score_tier, alternatives
       FROM products
       WHERE name LIKE ? OR barcode LIKE ?
       ORDER BY 
         CASE WHEN name LIKE ? THEN 0 ELSE 1 END,
         carbon_kg ASC
       LIMIT ?`,
      [`%${query}%`, `%${query}%`, `${query}%`, limit]
    );

    const elapsed = Date.now() - start;

    const formatted = results.map(p => {
      let alts = [];
      try { alts = JSON.parse(p.alternatives || '[]'); } catch { alts = []; }
      return {
        id: p.id,
        name: p.name,
        barcode: p.barcode,
        carbon_kg: p.carbon_kg,
        category: p.category || 'unknown',
        tier: p.score_tier || (p.carbon_kg <= 1 ? 'A' : p.carbon_kg <= 4 ? 'B' : 'C'),
        alternatives: alts,
        source: 'cache',
        confidence: 'API-verified'
      };
    });

    res.json({
      query,
      count: formatted.length,
      elapsed_ms: elapsed,
      results: formatted
    });
  } catch (err) {
    console.error('[Search] Error:', err.message);
    res.status(500).json({ error: 'search_failed' });
  }
});

module.exports = router;
