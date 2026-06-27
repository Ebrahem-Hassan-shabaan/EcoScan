const express = require('express');
const router = express.Router();
const { get, all, run } = require('../db');

async function getCurrentChallenge() {
  const columns = await all('PRAGMA table_info(challenges)');
  const hasWeekNumber = columns.some(column => column.name === 'week_number');

  if (hasWeekNumber) {
    const weekNum = Math.floor((Date.now() / (1000 * 60 * 60 * 24)) / 7);
    const challenge = await get('SELECT * FROM challenges WHERE week_number = ? AND active = 1', [weekNum]);

    if (challenge) {
      return { challengeKey: weekNum, challenge };
    }

    const fallbackChallenge = await get('SELECT * FROM challenges WHERE active = 1 ORDER BY week_number DESC LIMIT 1');
    return { challengeKey: weekNum, challenge: fallbackChallenge };
  }

  const today = new Date().toISOString().slice(0, 10);
  const currentChallenge = await get(
    `SELECT * FROM challenges
     WHERE active = 1
       AND (start_date IS NULL OR start_date <= ?)
       AND (end_date IS NULL OR end_date >= ?)
     ORDER BY sort_order ASC, id ASC
     LIMIT 1`,
    [today, today]
  );

  if (currentChallenge) {
    return { challengeKey: today, challenge: currentChallenge };
  }

  const fallbackChallenge = await get('SELECT * FROM challenges WHERE active = 1 ORDER BY sort_order ASC, id ASC LIMIT 1');
  return { challengeKey: today, challenge: fallbackChallenge };
}

// GET /api/challenge/current
// Returns current week's challenge
router.get('/current', async (req, res) => {
  try {
    const { challengeKey, challenge } = await getCurrentChallenge();

    if (!challenge) {
      return res.status(404).json({ error: 'challenge_not_found' });
    }
    
    res.json({
      challenge_id: challenge.id,
      name: challenge.name,
      description: challenge.description,
      target: challenge.target,
      reward_coins: challenge.reward_coins,
      challenge_key: challengeKey
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'challenge_error' });
  }
});

// GET /api/challenge/progress?userId=1
router.get('/progress', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId || '1', 10);
    const { challenge } = await getCurrentChallenge();
    if (!challenge) return res.status(404).json({ error: 'challenge_not_found' });

    const progressRow = await get(
      'SELECT progress, completed FROM challenge_progress WHERE user_id = ? AND challenge_id = ?',
      [userId, challenge.id]
    );

    const progress = progressRow?.progress || 0;
    const completed = progressRow?.completed === 1;
    const percentComplete = Math.floor((progress / challenge.target) * 100);

    res.json({
      challenge_id: challenge.id,
      challenge_name: challenge.name,
      description: challenge.description,
      progress,
      target: challenge.target,
      percent_complete: percentComplete,
      completed,
      reward_coins: challenge.reward_coins
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'progress_error' });
  }
});

// POST /api/challenge/progress
// Track user progress on current challenge
router.post('/progress', async (req, res) => {
  try {
    const { userId = 1, itemsCompleted } = req.body || {};
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    const { challenge } = await getCurrentChallenge();
    if (!challenge) return res.status(404).json({ error: 'challenge_not_found' });

    const progress = Math.min(itemsCompleted || 0, challenge.target);
    const percentComplete = Math.floor((progress / challenge.target) * 100);
    const completed = progress >= challenge.target;

    await run(
      `INSERT INTO challenge_progress (user_id, challenge_id, progress, completed, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, challenge_id)
       DO UPDATE SET progress = excluded.progress, completed = excluded.completed, updated_at = excluded.updated_at`,
      [userId, challenge.id, progress, completed ? 1 : 0]
    );

    // Award coins if completed
    if (completed) {
      await run('UPDATE users SET eco_coins = eco_coins + ? WHERE id = ?', [challenge.reward_coins, userId]);
      await run('UPDATE squad_members SET points = points + ? WHERE user_id = ?', [challenge.reward_coins, userId]);
    }

    res.json({
      challenge_name: challenge.name,
      progress,
      target: challenge.target,
      percent_complete: percentComplete,
      completed,
      reward_coins: completed ? challenge.reward_coins : 0,
      badge: completed ? 'challenge-badge' : null
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'progress_error' });
  }
});

// POST /api/challenge/confirm-increment
// Body: { userId, actionType }
router.post('/confirm-increment', async (req, res) => {
  try {
    const { userId = 1, actionType } = req.body || {};
    if (!actionType) return res.status(400).json({ error: 'action_type_required' });

    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    const { challenge } = await getCurrentChallenge();
    if (!challenge) return res.status(404).json({ error: 'challenge_not_found' });

    // Verify if actionType matches active challenge
    let matches = false;
    if (challenge.slug === 'local-hero' && actionType === 'local-scan') matches = true;
    else if (challenge.slug === 'plastic-free-week' && actionType === 'plastic-free-scan') matches = true;
    else if (challenge.slug === 'green-commuter' && actionType === 'eco-commute') matches = true;
    else if (challenge.slug === 'plant-based' && actionType === 'green-diet') matches = true;
    else if (challenge.slug === 'water-saver' && actionType === 'eco-consumer') matches = true;

    if (!matches) {
      return res.status(400).json({ error: 'action_does_not_match_active_challenge' });
    }

    // Get current progress
    const progressRow = await get(
      'SELECT progress, completed FROM challenge_progress WHERE user_id = ? AND challenge_id = ?',
      [userId, challenge.id]
    );

    const currentProgress = progressRow?.progress || 0;
    const isAlreadyCompleted = progressRow?.completed === 1;

    if (isAlreadyCompleted) {
      return res.json({
        success: true,
        already_completed: true,
        progress: currentProgress,
        target: challenge.target,
        completed: true,
        reward_coins: 0
      });
    }

    const nextProgress = Math.min(currentProgress + 1, challenge.target);
    const completed = nextProgress >= challenge.target;

    await run(
      `INSERT INTO challenge_progress (user_id, challenge_id, progress, completed, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, challenge_id)
       DO UPDATE SET progress = excluded.progress, completed = excluded.completed, updated_at = excluded.updated_at`,
      [userId, challenge.id, nextProgress, completed ? 1 : 0]
    );

    let awardedCoins = 0;
    if (completed) {
      awardedCoins = challenge.reward_coins;
      await run('UPDATE users SET eco_coins = eco_coins + ? WHERE id = ?', [awardedCoins, userId]);
      await run('UPDATE squad_members SET points = points + ? WHERE user_id = ?', [awardedCoins, userId]);
    }

    res.json({
      success: true,
      challenge_name: challenge.name,
      progress: nextProgress,
      target: challenge.target,
      completed,
      reward_coins: awardedCoins
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'confirm_increment_failed' });
  }
});

module.exports = router;
