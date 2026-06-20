const express = require('express');
const router = express.Router();
const { get, run } = require('../db');

// POST /api/redemption/donate
// "Carbon Heavy" tier donation → plant tree + generate certificate
router.post('/donate', async (req, res) => {
  try {
    const { userId = 1, donation_egp = 25 } = req.body || {};
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    // Deduct eco coins equivalent (rough conversion: 1 coin = 1 EGP)
    const coins_equivalent = donation_egp;
    if (user.eco_coins < coins_equivalent) {
      return res.status(400).json({ error: 'insufficient_eco_coins' });
    }

    await run('UPDATE users SET eco_coins = eco_coins - ? WHERE id = ?', [coins_equivalent, userId]);

    // Generate certificate
    const cert_id = `CERT-${userId}-${Date.now()}`;
    const lat = (30.0444 + Math.random() * 0.1 - 0.05).toFixed(4);
    const lng = (31.2357 + Math.random() * 0.1 - 0.05).toFixed(4);

    const certificate = {
      certificate_id: cert_id,
      recipient: user.name,
      donation_amount: `EGP ${donation_egp}`,
      platform_fee: `EGP ${Math.ceil(donation_egp * 0.08)}`,
      trees_planted: Math.ceil(donation_egp / 25),
      charity_partner: 'Green Future Egypt',
      coordinates: { lat, lng },
      satellite_map_url: `https://maps.google.com/?q=${lat},${lng}`,
      issue_date: new Date().toISOString(),
      impact_statement: `Your donation will plant ${Math.ceil(donation_egp / 25)} native tree(s) in Egypt's Green Belt Initiative.`
    };

    res.json({
      success: true,
      certificate,
      remaining_eco_coins: user.eco_coins - coins_equivalent
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'donation_error' });
  }
});

module.exports = router;
