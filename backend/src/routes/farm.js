const express = require('express');
const router = express.Router();
const { get, all, run } = require('../db');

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

    // Fetch user upgrades
    const upgrades = await all('SELECT upgrade_id FROM user_upgrades WHERE user_id = ?', [userId]);
    const upgradeIds = upgrades.map(u => u.upgrade_id);

    // Calculate growth factor based on upgrades
    let growthSpeedFactor = 1.0;
    if (upgradeIds.includes('fertiliser')) growthSpeedFactor += 0.2;
    if (upgradeIds.includes('advanced_irrigation')) growthSpeedFactor += 0.3;

    const stageDurationDays = 10 / growthSpeedFactor;
    const stageDurationMs = stageDurationDays * 24 * 60 * 60 * 1000;

    // Fetch planted trees from database
    let trees = await all('SELECT * FROM planted_trees WHERE user_id = ? ORDER BY planted_at DESC', [userId]);

    trees = trees.map(tree => {
       const plantedDate = new Date(tree.planted_at).getTime();
       const now = Date.now();
       const ageMs = now - plantedDate;

       let currentStage = 'sapling';
       let daysUntilNext = 0;

       if (ageMs >= 2 * stageDurationMs) {
          currentStage = 'mature';
       } else if (ageMs >= stageDurationMs) {
          currentStage = 'young';
          daysUntilNext = Math.ceil((2 * stageDurationMs - ageMs) / (1000 * 60 * 60 * 24));
       } else {
          currentStage = 'sapling';
          daysUntilNext = Math.ceil((stageDurationMs - ageMs) / (1000 * 60 * 60 * 24));
       }

       return { ...tree, growth_stage: currentStage, days_until_next_stage: daysUntilNext };
    });

    const challengeCountRow = await get(
      'SELECT COUNT(1) as count FROM challenge_progress WHERE user_id = ?',
      [userId]
    );
    const challengesJoined = challengeCountRow?.count || 0;

    res.json({
      user_id: userId,
      tier,
      saplings,
      trees_planted: trees.length,
      eco_coins: user.eco_coins,
      total_carbon_scanned: parseFloat(totalCarbon.toFixed(2)),
      streak: user.streak,
      challenges_joined: challengesJoined,
      trees: trees,
      upgrades: upgradeIds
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
    const { userId = 1, treeType = 'Acacia Tree', cost = 50 } = req.body || {};
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    if (user.eco_coins < cost) {
      return res.status(400).json({ error: 'insufficient_coins' });
    }

    await run('UPDATE users SET eco_coins = eco_coins - ? WHERE id = ?', [cost, userId]);

    const charities = ['Green Future Egypt', 'Sinai Reforestation', 'Nile Delta Greening'];
    
    const lat = (30.0444 + (Math.random() * 0.1 - 0.05)).toFixed(4);
    const lng = (31.2357 + (Math.random() * 0.1 - 0.05)).toFixed(4);
    const certId = `CERT-${userId}-${Date.now()}`;
    const charity = charities[Math.floor(Math.random() * charities.length)];
    const todayStr = new Date().toISOString(); // Using full ISO string for precise time tracking

    // Record the newly planted tree in DB
    await run(
      `INSERT INTO planted_trees (user_id, tree_type, growth_coins, growth_stage, coordinate_lat, coordinate_lng, charity_partner, certificate_id, planted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, treeType, 50, 'sapling', lat, lng, charity, certId, todayStr]
    );

    res.json({
      success: true,
      trees_planted: 1,
      coordinates: { lat, lng },
      certificate_id: certId,
      charity: charity,
      tree_type: treeType
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'plant_error' });
  }
});

// POST /api/farm/upgrade
router.post('/upgrade', async (req, res) => {
  try {
    const { userId = 1, upgradeId, cost } = req.body || {};
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    if (user.eco_coins < cost) {
      return res.status(400).json({ error: 'insufficient_coins' });
    }

    // Check if already purchased
    const existing = await get('SELECT * FROM user_upgrades WHERE user_id = ? AND upgrade_id = ?', [userId, upgradeId]);
    if (existing) {
      return res.status(400).json({ error: 'already_purchased' });
    }

    await run('UPDATE users SET eco_coins = eco_coins - ? WHERE id = ?', [cost, userId]);
    await run(
      `INSERT INTO user_upgrades (user_id, upgrade_id) VALUES (?, ?)`,
      [userId, upgradeId]
    );

    res.json({ success: true, upgradeId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'upgrade_error' });
  }
});

module.exports = router;
