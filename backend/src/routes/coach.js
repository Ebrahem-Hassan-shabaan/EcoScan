const express = require('express');
const router = express.Router();
const { get, all } = require('../db');
const { getHistoryCoachAdvice } = require('../services/ai');

// GET /api/coach/recommendations?userId=1
router.get('/recommendations', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId || '1', 10);
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ error: 'user_not_found' });
    }

    // Get user's recent scans to analyze
    const scans = await all(
      `SELECT s.id, s.carbon_kg, s.created_at, p.name
       FROM scans s
       LEFT JOIN products p ON s.product_id = p.id
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC
       LIMIT 15`,
      [userId]
    );

    let coachAdvice;
    if (scans && scans.length > 0) {
      coachAdvice = await getHistoryCoachAdvice(scans);
    } else {
      // Default advice for new users
      coachAdvice = {
        summary: "Welcome to EcoScan! Start scanning your daily purchases to build up your carbon footprint log.",
        weekly_tip: "For a great start, try scanning local Egyptian vegetables like tomatoes and onions, which have a very low carbon footprint.",
        savings_achievement: "You are embarking on a journey to support local green initiatives in Egypt."
      };
    }

    res.json({
      user_id: userId,
      name: user.name,
      streak: user.streak,
      eco_coins: user.eco_coins,
      coach_advice: coachAdvice
    });
  } catch (err) {
    console.error('Coach route error:', err);
    res.status(500).json({ error: 'coach_failed' });
  }
});

module.exports = router;
