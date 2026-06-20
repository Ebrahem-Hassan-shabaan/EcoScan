const express = require('express');
const router = express.Router();
const { get, run } = require('../db');

// GET /api/user/streak?userId=1
router.get('/streak', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId || '1', 10);
    const user = await get('SELECT id, name, streak, last_scan_date, eco_coins FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'streak_error' });
  }
});

// POST /api/user/scan-success
// Body: { userId, productId }
router.post('/scan-success', async (req, res) => {
  try {
    const { userId = 1, productId } = req.body || {};
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    const product = productId ? await get('SELECT * FROM products WHERE id = ?', [productId]) : null;
    const carbon = product ? product.carbon_kg : req.body.carbon_kg || 2.5;

    // Insert scan record
    await run('INSERT INTO scans (user_id, product_id, carbon_kg) VALUES (?, ?, ?)', [userId, productId || null, carbon]);

    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    let newStreak = 1;
    if (user.last_scan_date === today) {
      newStreak = user.streak; // no change
    } else if (user.last_scan_date === yesterday) {
      newStreak = user.streak + 1;
    }

    // Award eco coins (1 coin per scan + bonus)
    const coins = 1 + Math.floor(Math.min(5, carbon));

    await run('UPDATE users SET streak = ?, last_scan_date = ?, eco_coins = eco_coins + ? WHERE id = ?', [newStreak, today, coins, userId]);

    const updated = await get('SELECT id, name, streak, last_scan_date, eco_coins FROM users WHERE id = ?', [userId]);
    res.json({ user: updated, awarded_coins: coins });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'scan_success_error' });
  }
});

module.exports = router;
