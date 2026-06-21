const express = require('express');
const router = express.Router();
const { get, run } = require('../db');

// GET /api/farm/state?userId=1
// Returns user's farm: saplings, trees planted, tier
router.get('/state', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId || '1', 10);
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    // Calculate farm tier based on total carbon scanned
    const scans = await get(
      'SELECT COUNT(1) as count, SUM(carbon_kg) as total FROM scans WHERE user_id = ?',
      [userId]
    );
    const totalCarbon = scans?.total || 0;
    let tier = 'Carbon Heavy';
    if (totalCarbon <= 20) tier = 'Green Pioneer';
    else if (totalCarbon <= 50) tier = 'Eco Aware';

    // Saplings earned (1 per 10 eco coins)
    const saplings = Math.floor(user.eco_coins / 10);
    const treesPlanted = Math.floor(saplings / 5); // 5 saplings = 1 tree

    const challengeCountRow = await get(
      'SELECT COUNT(1) as count FROM challenge_progress WHERE user_id = ?',
      [userId]
    );
    const challengesJoined = challengeCountRow?.count || 0;

    res.json({
      user_id: userId,
      tier,
      saplings,
      trees_planted: treesPlanted,
      eco_coins: user.eco_coins,
      total_carbon_scanned: parseFloat(totalCarbon.toFixed(2)),
      streak: user.streak,
      challenges_joined: challengesJoined
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'farm_state_error' });
  }
});

// POST /api/farm/plant
// Milestone reached: unlock tree planting
router.post('/plant', async (req, res) => {
  try {
    const { userId = 1, saplings = 5 } = req.body || {};
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    if (user.eco_coins < saplings * 10) {
      return res.status(400).json({ error: 'insufficient_coins' });
    }

    // Award one tree for every 5 saplings
    const treesAwarded = Math.floor(saplings / 5);
    const coinsDeducted = saplings * 10;

    await run('UPDATE users SET eco_coins = eco_coins - ? WHERE id = ?', [coinsDeducted, userId]);

    // Generate mock GPS coordinate for tree planting
    const lat = 30.0444 + (Math.random() * 0.1 - 0.05); // Cairo area
    const lng = 31.2357 + (Math.random() * 0.1 - 0.05);

    res.json({
      trees_planted: treesAwarded,
      coordinates: { lat: lat.toFixed(4), lng: lng.toFixed(4) },
      certificate_id: `CERT-${userId}-${Date.now()}`,
      charity: 'Green Future Egypt',
      trees_still_growing: treesAwarded
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'plant_error' });
  }
});

module.exports = router;
