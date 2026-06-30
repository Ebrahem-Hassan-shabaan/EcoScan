const express = require('express');
const router = express.Router();
const { get, run, all } = require('../db');

// GET /api/user/streak?userId=1
router.get('/streak', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId || '1', 10);
    const user = await get(
      'SELECT id, name, streak, last_scan_date, eco_coins FROM users WHERE id = ?',
      [userId]
    );
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    // احسب الـ Streak ديناميكياً من سجل الـ user_streaks
    const logs = await all(
      `SELECT log_date FROM user_streaks WHERE user_id = ? ORDER BY log_date DESC LIMIT 30`,
      [userId]
    );

    let dynamicStreak = 0;
    if (logs.length > 0) {
      const today = new Date().toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      let checkDate = logs[0].log_date === today ? today : (logs[0].log_date === yesterday ? yesterday : null);

      if (checkDate) {
        for (const log of logs) {
          if (log.log_date === checkDate) {
            dynamicStreak++;
            // اليوم السابق
            const prev = new Date(checkDate);
            prev.setDate(prev.getDate() - 1);
            checkDate = prev.toISOString().slice(0, 10);
          } else {
            break;
          }
        }
      }
    }

    res.json({ user: { ...user, streak: dynamicStreak } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'streak_error' });
  }
});

// POST /api/user/scan-success
router.post('/scan-success', async (req, res) => {
  try {
    const { userId = 1, productId, carbon_kg: bodyCarbon } = req.body || {};
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    const product = productId ? await get('SELECT * FROM products WHERE id = ?', [productId]) : null;
    const carbon = product ? product.carbon_kg : bodyCarbon || 2.5;


    
    await run(
      'INSERT INTO scans (user_id, product_id, carbon_kg) VALUES (?, ?, ?)',
      [userId, productId || null, carbon]
    );

    const today = new Date().toISOString().slice(0, 10);
    const coinsEarned = 1 + Math.floor(Math.min(5, carbon));


    
    await run(
      `INSERT INTO user_streaks (user_id, log_date, coins_earned)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id, log_date) DO UPDATE SET coins_earned = coins_earned + ?`,
      [userId, today, coinsEarned, coinsEarned]
    );


    const logs = await all(
      `SELECT log_date FROM user_streaks WHERE user_id = ? ORDER BY log_date DESC LIMIT 30`,
      [userId]
    );

    let newStreak = 0;
    let checkDate = today;
    for (const log of logs) {
      if (log.log_date === checkDate) {
        newStreak++;
        const prev = new Date(checkDate);
        prev.setDate(prev.getDate() - 1);
        checkDate = prev.toISOString().slice(0, 10);
      } else {
        break;
      }
    }


    await run(
      'UPDATE users SET streak = ?, last_scan_date = ?, eco_coins = eco_coins + ? WHERE id = ?',
      [newStreak, today, coinsEarned, userId]
    );

    // 4️⃣ Update user points inside all of their joined squads
    if (coinsEarned > 0) {
      await run('UPDATE squad_members SET points = points + ? WHERE user_id = ?', [coinsEarned, userId]);
    }

    const updated = await get(
      'SELECT id, name, streak, last_scan_date, eco_coins FROM users WHERE id = ?',
      [userId]
    );
    res.json({ user: updated, awarded_coins: coinsEarned });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'scan_success_error' });
  }
});

// POST /api/user/eco-coins — generic deduct / award endpoint
router.post('/eco-coins', async (req, res) => {
  try {
    const { userId = 1, amount = 0, operation = 'award' } = req.body || {};
    if (!['award', 'deduct'].includes(operation)) {
      return res.status(400).json({ error: 'invalid_operation' });
    }
    if (amount < 0) {
      return res.status(400).json({ error: 'invalid_amount' });
    }

    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    if (operation === 'deduct') {
      if (user.eco_coins < amount) {
        return res.status(400).json({ error: 'insufficient_coins' });
      }
      await run('UPDATE users SET eco_coins = eco_coins - ? WHERE id = ?', [amount, userId]);
    } else {
      await run('UPDATE users SET eco_coins = eco_coins + ? WHERE id = ?', [amount, userId]);
    }

    const updated = await get('SELECT eco_coins FROM users WHERE id = ?', [userId]);
    res.json({ eco_coins: updated.eco_coins });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'eco_coins_error' });
  }
});

module.exports = router;
