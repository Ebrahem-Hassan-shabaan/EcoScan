const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');

const TOTAL_DAYS = 30;
const TODAY = () => new Date().toISOString().slice(0, 10);

async function ensureStats(userId) {
  let stats = await get('SELECT * FROM eco_journey_stats WHERE user_id = ?', [userId]);
  if (!stats) {
    await run('INSERT INTO eco_journey_stats (user_id) VALUES (?)', [userId]);
    stats = await get('SELECT * FROM eco_journey_stats WHERE user_id = ?', [userId]);
  }
  return stats;
}

function getDayStatus(day, stats, progressMap, today = TODAY()) {
  const progress = progressMap.get(day);
  if (progress) {
    return {
      day,
      status: 'completed',
      correct: progress.answered_correctly === 1,
    };
  }

  const lastDay = stats?.last_completed_day || 0;
  const lastDate = stats?.last_completed_date || null;

  if (day === 1 && lastDay === 0) return { day, status: 'available' };
  if (day === lastDay + 1) {
    if (!lastDate || today > lastDate) return { day, status: 'available' };
    return { day, status: 'waiting', unlocks_at: nextDate(lastDate) };
  }
  return { day, status: 'locked' };
}

function nextDate(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

async function getProgressMap(userId) {
  const rows = await all(
    'SELECT day_number, answered_correctly FROM eco_journey_progress WHERE user_id = ?',
    [userId]
  );
  return new Map(rows.map((row) => [row.day_number, row]));
}

async function getAvailableStatus(userId, day) {
  const stats = await ensureStats(userId);
  const progressMap = await getProgressMap(userId);
  return getDayStatus(day, stats, progressMap);
}

router.get('/progress', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId, 10) || 1;
    const stats = await ensureStats(userId);
    const progressMap = await getProgressMap(userId);
    const days = Array.from({ length: TOTAL_DAYS }, (_, index) =>
      getDayStatus(index + 1, stats, progressMap)
    );

    res.json({
      lessons_completed: stats.lessons_completed || 0,
      insight_chain: stats.insight_chain || 0,
      best_insight_chain: stats.best_insight_chain || 0,
      days,
      can_open_today: days.some((day) => day.status === 'available'),
    });
  } catch (err) {
    console.error('[Journey Progress]', err);
    res.status(500).json({ error: 'journey_progress_error' });
  }
});

router.get('/lesson/:day', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId, 10) || 1;
    const day = parseInt(req.params.day, 10);
    if (!Number.isInteger(day) || day < 1 || day > TOTAL_DAYS) {
      return res.status(400).json({ error: 'invalid_day' });
    }

    const status = await getAvailableStatus(userId, day);
    if (status.status !== 'available') {
      return res.status(403).json({ error: 'lesson_not_available', status });
    }

    const lesson = await get(
      `SELECT day_number, title, content, category, coin_reward, question, options
       FROM eco_journey_lessons WHERE day_number = ?`,
      [day]
    );
    if (!lesson) return res.status(404).json({ error: 'lesson_not_found' });

    res.json({
      day: lesson.day_number,
      title: lesson.title,
      content: lesson.content,
      category: lesson.category,
      coin_reward: lesson.coin_reward,
      question: lesson.question,
      options: JSON.parse(lesson.options),
    });
  } catch (err) {
    console.error('[Journey Lesson]', err);
    res.status(500).json({ error: 'journey_lesson_error' });
  }
});

router.post('/submit', async (req, res) => {
  try {
    const { userId, day, selectedIndex } = req.body || {};
    const parsedUserId = parseInt(userId, 10);
    const parsedDay = parseInt(day, 10);
    const parsedSelectedIndex = parseInt(selectedIndex, 10);

    if (!parsedUserId || !Number.isInteger(parsedDay) || parsedDay < 1 || parsedDay > TOTAL_DAYS) {
      return res.status(400).json({ error: 'userId and valid day required' });
    }
    if (!Number.isInteger(parsedSelectedIndex) || parsedSelectedIndex < 0 || parsedSelectedIndex > 3) {
      return res.status(400).json({ error: 'selectedIndex must be 0-3' });
    }

    const status = await getAvailableStatus(parsedUserId, parsedDay);
    if (status.status !== 'available') {
      return res.status(403).json({ error: 'lesson_not_available', status });
    }

    const lesson = await get('SELECT * FROM eco_journey_lessons WHERE day_number = ?', [parsedDay]);
    if (!lesson) return res.status(404).json({ error: 'lesson_not_found' });

    const correct = parsedSelectedIndex === lesson.correct_index;
    const coinsAwarded = correct ? lesson.coin_reward : 0;
    const today = TODAY();

    await run(
      `INSERT INTO eco_journey_progress
       (user_id, day_number, answered_correctly, coins_awarded, selected_index)
       VALUES (?, ?, ?, ?, ?)`,
      [parsedUserId, parsedDay, correct ? 1 : 0, coinsAwarded, parsedSelectedIndex]
    );

    if (coinsAwarded > 0) {
      await run('UPDATE users SET eco_coins = eco_coins + ? WHERE id = ?', [coinsAwarded, parsedUserId]);
    }

    const previousStats = await ensureStats(parsedUserId);
    const insightChain = correct ? (previousStats.insight_chain || 0) + 1 : 0;
    const bestInsightChain = Math.max(previousStats.best_insight_chain || 0, insightChain);
    const completedCount = await get(
      'SELECT COUNT(*) AS count FROM eco_journey_progress WHERE user_id = ?',
      [parsedUserId]
    );
    const lastCompletedDay = Math.max(previousStats.last_completed_day || 0, parsedDay);

    await run(
      `UPDATE eco_journey_stats
       SET insight_chain = ?,
           best_insight_chain = ?,
           lessons_completed = ?,
           last_completed_date = ?,
           last_completed_day = ?
       WHERE user_id = ?`,
      [insightChain, bestInsightChain, completedCount.count, today, lastCompletedDay, parsedUserId]
    );

    const options = JSON.parse(lesson.options);
    res.json({
      correct,
      explanation: lesson.explanation,
      encouragement: lesson.encouragement,
      coins_awarded: coinsAwarded,
      insight_chain: insightChain,
      next_day_unlocks_at: parsedDay >= TOTAL_DAYS ? null : nextDate(today),
      correct_index: lesson.correct_index,
      correct_answer: options[lesson.correct_index],
    });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'lesson_already_completed' });
    }
    console.error('[Journey Submit]', err);
    res.status(500).json({ error: 'journey_submit_error' });
  }
});

module.exports = router;
