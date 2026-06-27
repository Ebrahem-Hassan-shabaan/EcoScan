const express = require('express');
const router = express.Router();
const { get, all } = require('../db');

// GET /api/passport/impact?userId=1
router.get('/impact', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId || req.query.user_id || '1');

    const user = await get('SELECT id, name, eco_coins, streak FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    // Scanner impact
    const scanRow = await get(
      'SELECT COUNT(*) as scan_count, SUM(carbon_kg) as total_carbon FROM scans WHERE user_id = ?',
      [userId]
    );
    const topScans = await all(
      'SELECT p.name, s.carbon_kg FROM scans s LEFT JOIN products p ON p.id = s.product_id ORDER BY s.created_at DESC LIMIT 3'
    );
    const scanCo2 = parseFloat((scanRow?.total_carbon || 0).toFixed(2));

    // Planner impact
    const plannerRow = await get(
      'SELECT COUNT(*) as tasks_done, SUM(carbon_saved) as total_carbon FROM planner_logs WHERE user_id = ?',
      [userId]
    );
    const topPlanner = await all(
      'SELECT task_label, carbon_saved, level FROM planner_logs WHERE user_id = ? ORDER BY logged_at DESC LIMIT 5',
      [userId]
    );
    const plannerCo2 = parseFloat((plannerRow?.total_carbon || 0).toFixed(2));

    // Challenge impact: 0.5 kg CO2 saved per confirmed action
    const challengeRows = await all(
      'SELECT cp.progress, c.name FROM challenge_progress cp JOIN challenges c ON c.id = cp.challenge_id WHERE cp.user_id = ?',
      [userId]
    );
    const challengeCo2 = parseFloat(challengeRows.reduce((s, r) => s + (r.progress || 0) * 0.5, 0).toFixed(2));
    const challengeNames = challengeRows.filter(r => r.progress > 0).map(r => r.name);

    const totalCo2 = parseFloat((scanCo2 + plannerCo2 + challengeCo2).toFixed(2));

    const iphones = Math.round(totalCo2 * 20);
    const km = Math.round(totalCo2 * 6);
    const equivalent = totalCo2 >= 1
      ? 'Equivalent to charging ' + iphones + ' iPhones in Cairo, or skipping a ' + km + ' km microbus ride'
      : 'Every gram counts! You saved ' + Math.round(totalCo2 * 1000) + 'g CO2 so far — keep going!';

    res.json({
      user: { id: user.id, name: user.name, eco_coins: user.eco_coins, streak: user.streak },
      total_co2_saved_kg: totalCo2,
      equivalent,
      breakdown: {
        scanner: {
          co2_kg: scanCo2,
          scan_count: scanRow?.scan_count || 0,
          top_products: topScans.map(s => s.name || 'Unknown product'),
        },
        planner: {
          co2_kg: plannerCo2,
          tasks_completed: plannerRow?.tasks_done || 0,
          top_choices: topPlanner.map(t => ({ label: t.task_label, carbon_saved: t.carbon_saved, level: t.level })),
        },
        challenges: {
          co2_kg: challengeCo2,
          challenge_names: challengeNames,
        },
      },
    });
  } catch (err) {
    console.error('[Passport] Error:', err.message);
    res.status(500).json({ error: 'passport_failed' });
  }
});

module.exports = router;
