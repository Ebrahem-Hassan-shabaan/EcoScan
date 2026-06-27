const express = require('express');
const router = express.Router();
const { all, get, run } = require('../db');
const { searchProductByName } = require('../services/ai');

// GET /api/search?q=chicken&limit=10
router.get('/', async (req, res) => {
  try {
    const query = (req.query.q || '').trim();
    const limit = Math.min(parseInt(req.query.limit || '10'), 50);

    if (!query || query.length < 2) {
      return res.status(400).json({ error: 'Query must be at least 2 characters' });
    }

    const start = Date.now();

    // ─── Step 1: Fast SQLite LIKE search ───────────────────────────────────────
    const dbResults = await all(
      `SELECT id, name, barcode, carbon_kg, category, score_tier, alternatives
       FROM products
       WHERE name LIKE ? OR barcode LIKE ?
       ORDER BY
         CASE WHEN name LIKE ? THEN 0 ELSE 1 END,
         carbon_kg ASC
       LIMIT ?`,
      [`%${query}%`, `%${query}%`, `${query}%`, limit]
    );

    if (dbResults.length > 0) {
      const formatted = dbResults.map(p => formatProduct(p, 'cache'));
      return res.json({
        query, count: formatted.length, elapsed_ms: Date.now() - start,
        ai_used: false, results: formatted,
      });
    }

    // ─── Step 2: AI fallback when DB has no match ──────────────────────────────
    let aiResult = null;
    try {
      aiResult = await searchProductByName(query);
    } catch (aiErr) {
      console.warn('[Search] AI fallback failed:', aiErr.message);
    }

    if (!aiResult || !aiResult.is_product) {
      return res.json({
        query, count: 0, elapsed_ms: Date.now() - start,
        ai_used: true, ai_no_match: true, results: [],
      });
    }

    // ─── Step 3: Cache AI result into products table ───────────────────────────
    const tier = aiResult.carbon_kg <= 1 ? 'A' : aiResult.carbon_kg <= 4 ? 'B' : 'C';
    const defaultSizeCarbon = aiResult.sizes?.[aiResult.default_size_idx]?.carbon_kg || aiResult.carbon_kg;

    try {
      await run(
        `INSERT OR IGNORE INTO products (name, carbon_kg, category, score_tier) VALUES (?, ?, ?, ?)`,
        [aiResult.product_name, defaultSizeCarbon, aiResult.category, tier]
      );
    } catch (insertErr) {
      console.warn('[Search] DB cache insert failed:', insertErr.message);
    }

    const saved = await get(
      `SELECT id FROM products WHERE name = ?`, [aiResult.product_name]
    );

    return res.json({
      query, count: 1, elapsed_ms: Date.now() - start, ai_used: true,
      results: [{
        id: saved?.id || null,
        name: aiResult.product_name,
        brand: aiResult.brand,
        carbon_kg: defaultSizeCarbon,
        category: aiResult.category,
        tier,
        sizes: aiResult.sizes,
        default_size_idx: aiResult.default_size_idx,
        alternatives: [],
        source: 'ai',
        confidence: 'AI-estimated',
      }],
    });

  } catch (err) {
    console.error('[Search] Error:', err.message);
    res.status(500).json({ error: 'search_failed' });
  }
});

function formatProduct(p, source) {
  let alts = [];
  try { alts = JSON.parse(p.alternatives || '[]'); } catch { alts = []; }
  return {
    id: p.id, name: p.name, barcode: p.barcode,
    carbon_kg: p.carbon_kg, category: p.category || 'unknown',
    tier: p.score_tier || (p.carbon_kg <= 1 ? 'A' : p.carbon_kg <= 4 ? 'B' : 'C'),
    alternatives: alts, source, confidence: source === 'cache' ? 'DB-verified' : 'AI-estimated',
  };
}

module.exports = router;


