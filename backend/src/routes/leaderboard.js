const express = require('express');
const router = express.Router();
const { all, get } = require('../db');

// GET /api/squads/leaderboard
// Returns top users by eco_coins for the week
router.get('/leaderboard', async (req, res) => {
  try {
    const users = await all(
      'SELECT id, name, eco_coins, streak FROM users ORDER BY eco_coins DESC LIMIT 20'
    );

    // Enrich with scans this week
    const leaderboard = await Promise.all(
      users.map(async (user) => {
        const weekScans = await get(
          `SELECT COUNT(1) as count FROM scans WHERE user_id = ? 
           AND created_at > datetime('now', '-7 days')`,
          [user.id]
        );
        return {
          rank: users.indexOf(user) + 1,
          user_id: user.id,
          name: user.name,
          eco_coins: user.eco_coins,
          streak: user.streak,
          scans_this_week: weekScans?.count || 0
        };
      })
    );

    res.json({ leaderboard });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'leaderboard_error' });
  }
});

module.exports = router;
