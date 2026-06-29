const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');
const { getApiKey, incrementUsage, markLimitReached } = require('../services/api_rotator');

const TODAY = () => new Date().toISOString().slice(0, 10);

async function callGroqChat(apiKey, modelName, systemPrompt, userPrompt) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: modelName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
    }),
  });
  if (!response.ok) throw new Error(`Groq API returned status ${response.status}: ${await response.text()}`);
  const result = await response.json();
  return result.choices[0].message.content;
}

function extractJson(text) {
  const trimmed = (text || '').trim();
  const fenced = trimmed.match(/```json\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1] : trimmed;
  try { return JSON.parse(candidate); } catch (_) {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Invalid JSON from AI');
  }
}

async function generateAdvice(userId, retryDepth = 0) {
  if (retryDepth > 5) {
    return {
      advice: 'Every small step counts! Try swapping one packaged snack for fresh fruit today.',
      tip: 'Check your scan history to see your progress.',
    };
  }
  const activeKey = await getApiKey('advice');
  if (!activeKey) {
    return {
      advice: 'Take a moment to appreciate nature today — go for a walk and notice the greenery around you.',
      tip: 'Recycling one aluminum can saves enough energy to run a TV for 3 hours.',
    };
  }
  try {
    const user = await get('SELECT name, eco_coins, streak FROM users WHERE id = ?', [userId]);
    const name = user?.name || 'Eco Warrior';
    const streak = user?.streak || 0;
    const coins = user?.eco_coins || 0;

    const prompt = `You are EcoScan's Daily Coach. Generate one piece of personalized eco-advice for ${name}.

User context: Streak ${streak} days, ${coins} Eco Coins.

Return valid JSON:
{
  "advice": "A short, encouraging 1-2 sentence daily eco tip tailored to the user. Mention local/Egyptian context (Cairo, Nile, local markets, Egyptian products like Domty, Juhayna, Sekem). Keep it warm and actionable.",
  "tip": "A quick eco fact or statistic (under 100 chars) that's interesting and relatable to Egypt/Arab world."
}

Return ONLY valid JSON. No markdown fences.`;

    const systemPrompt = 'You are a friendly Egyptian eco-coach. Speak warmly in English but reference local Egyptian context. Keep responses concise and motivating.';
    const textResult = await callGroqChat(activeKey.api_key, activeKey.model_name, systemPrompt, prompt);
    const parsed = extractJson(textResult);
    await incrementUsage('advice', activeKey.api_key);
    return parsed;
  } catch (err) {
    console.error('[Advice AI]', err.message);
    if (err.message.includes('429') || err.message.includes('quota')) {
      await markLimitReached('advice', activeKey.api_key);
      return generateAdvice(userId, retryDepth + 1);
    }
    return {
      advice: 'Small changes add up! Try taking a reusable bag on your next grocery run.',
      tip: 'Egyptians use ~3 billion plastic bags yearly. Every reusable bag helps!',
    };
  }
}

async function generateQuizQuestions(userId, retryDepth = 0) {
  if (retryDepth > 5) {
    return getFallbackQuiz();
  }
  const activeKey = await getApiKey('advice');
  if (!activeKey) return getFallbackQuiz();
  try {
    const prompt = `Generate 5 multiple-choice quiz questions about environmental topics, carbon footprint, recycling, and sustainability relevant to Egypt and the Arab world.

Return valid JSON array:
[
  {
    "question": "string",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
    "correctIndex": 0,
    "explanation": "string"
  }
]

Rules:
- Topics: carbon footprint, recycling, renewable energy, water conservation, sustainable food, local Egyptian environmental facts
- Each question must have exactly 4 options
- correctIndex is 0-based index of the correct answer
- "explanation" is a brief 1-2 sentence explanation of why the correct answer is right, in an educational tone
- Include at least 2 questions with Egypt-specific context
- Return ONLY valid JSON array. No markdown fences.`;

    const systemPrompt = 'You are a quiz generator for an eco-friendly app called EcoScan. Generate educational but fun questions.';
    const textResult = await callGroqChat(activeKey.api_key, activeKey.model_name, systemPrompt, prompt);
    let parsed;
    try { parsed = extractJson(textResult); } catch (_) { parsed = JSON.parse(textResult); }
    if (!Array.isArray(parsed) || parsed.length < 3) throw new Error('Invalid quiz format');
    await incrementUsage('advice', activeKey.api_key);
    return parsed.map(q => ({
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
    }));
  } catch (err) {
    console.error('[Quiz AI]', err.message);
    if (err.message.includes('429') || err.message.includes('quota')) {
      await markLimitReached('advice', activeKey.api_key);
      return generateQuizQuestions(userId, retryDepth + 1);
    }
    return getFallbackQuiz();
  }
}

function getFallbackQuiz() {
  return [
    { question: 'Which gas is the largest contributor to the greenhouse effect?', options: ['A. Oxygen', 'B. Carbon dioxide', 'C. Nitrogen', 'D. Hydrogen'], correctIndex: 1, explanation: 'Carbon dioxide (CO2) is the primary greenhouse gas emitted by human activities like burning fossil fuels. It traps heat in the atmosphere, causing global warming.' },
    { question: 'What does "carbon footprint" measure?', options: ['A. Your shoe size', 'B. CO2 emissions from activities', 'C. Your weight in carbon', 'D. Air quality index'], correctIndex: 1, explanation: 'Your carbon footprint is the total amount of CO2 and other greenhouse gases emitted directly or indirectly by your activities — from driving to the food you eat.' },
    { question: 'Which is the most eco-friendly transportation method?', options: ['A. Private car', 'B. Motorcycle', 'C. Bicycle', 'D. Airplane'], correctIndex: 2, explanation: 'Bicycles produce zero emissions, require no fossil fuels, and improve your health. They are the most sustainable mode of transport.' },
    { question: 'What does recycling 1 aluminum can save?', options: ['A. Enough energy for 3 hours of TV', 'B. 1 liter of water', 'C. 1 kg of CO2', 'D. Nothing'], correctIndex: 0, explanation: 'Recycling one aluminum can saves enough energy to power a TV for about 3 hours. Aluminum recycling uses 95% less energy than producing new cans.' },
    { question: 'Which Egyptian brand is known for organic products?', options: ['A. Domty', 'B. Juhayna', 'C. Sekem', 'D. Lamar'], correctIndex: 2, explanation: 'Sekem is an Egyptian organic farm and brand founded in 1977, known for biodynamic agriculture, organic foods, and cotton products.' },
  ];
}

// ─── GET /api/advice/today?userId=X ─────────────────────────────────────────
router.get('/today', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId) || 1;
    const today = TODAY();

    // Check if already generated today
    let record = await get(
      `SELECT * FROM daily_advice WHERE user_id = ? AND date = ?`,
      [userId, today]
    );

    if (!record) {
      const ai = await generateAdvice(userId);
      const result = await run(
        `INSERT INTO daily_advice (user_id, advice_text, date, coins_awarded, collected)
         VALUES (?, ?, ?, 1, 0)`,
        [userId, JSON.stringify(ai), today]
      );
      record = { id: result.lastID, user_id: userId, advice_text: JSON.stringify(ai), date: today, coins_awarded: 1, collected: 0 };
    }

    const advice = JSON.parse(record.advice_text);

    // Get streak info
    let streak = await get('SELECT * FROM daily_advice_streaks WHERE user_id = ?', [userId]);
    if (!streak) {
      await run('INSERT INTO daily_advice_streaks (user_id) VALUES (?)', [userId]);
      streak = { current_streak: 0, longest_streak: 0, last_claim_date: null, last_weekly_bonus_week: 0, last_monthly_bonus_month: 0 };
    }

    res.json({
      advice,
      collected: record.collected === 1,
      streak: streak.current_streak,
      longest_streak: streak.longest_streak,
      coins_earned_today: record.collected ? 0 : 1,
    });
  } catch (err) {
    console.error('[Advice Today]', err);
    res.status(500).json({ error: 'advice_today_error' });
  }
});

// ─── POST /api/advice/collect ───────────────────────────────────────────────
router.post('/collect', async (req, res) => {
  try {
    const { userId } = req.body || {};
    if (!userId) return res.status(400).json({ error: 'userId required' });

    const today = TODAY();
    const record = await get(
      `SELECT * FROM daily_advice WHERE user_id = ? AND date = ?`,
      [userId, today]
    );
    if (!record) return res.status(404).json({ error: 'No advice found for today. Fetch /today first.' });
    if (record.collected) return res.json({ success: true, already_collected: true, coins_earned: 0 });

    // Mark collected
    await run(`UPDATE daily_advice SET collected = 1 WHERE id = ?`, [record.id]);

    // Award 1 coin
    await run(`UPDATE users SET eco_coins = eco_coins + 1 WHERE id = ?`, [userId]);

    // Update streak
    let streak = await get('SELECT * FROM daily_advice_streaks WHERE user_id = ?', [userId]);
    if (!streak) {
      await run('INSERT INTO daily_advice_streaks (user_id, current_streak, longest_streak, last_claim_date) VALUES (?, 1, 1, ?)', [userId, today]);
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().slice(0, 10);
      const newStreak = streak.last_claim_date === yesterdayStr ? streak.current_streak + 1 : 1;
      const longest = Math.max(newStreak, streak.longest_streak);
      await run(
        `UPDATE daily_advice_streaks SET current_streak = ?, longest_streak = ?, last_claim_date = ? WHERE user_id = ?`,
        [newStreak, longest, today, userId]
      );
      streak = { ...streak, current_streak: newStreak, longest_streak: longest, last_claim_date: today };

      // Check weekly bonus (7 days)
      const weekNum = Math.floor(new Date().getTime() / (7 * 86400000));
      if (newStreak >= 7 && streak.last_weekly_bonus_week < weekNum) {
        const weeklyBonus = 5;
        await run(`UPDATE users SET eco_coins = eco_coins + ? WHERE id = ?`, [weeklyBonus, userId]);
        await run(`UPDATE daily_advice_streaks SET last_weekly_bonus_week = ? WHERE user_id = ?`, [weekNum, userId]);
        return res.json({ success: true, coins_earned: 1, weekly_bonus: weeklyBonus, monthly_bonus: 0, streak: newStreak });
      }

      // Check monthly bonus (30 days)
      const monthNum = new Date().getMonth() + 1 + new Date().getFullYear() * 12;
      if (newStreak >= 30 && streak.last_monthly_bonus_month < monthNum) {
        const monthlyBonus = 20;
        await run(`UPDATE users SET eco_coins = eco_coins + ? WHERE id = ?`, [monthlyBonus, userId]);
        await run(`UPDATE daily_advice_streaks SET last_monthly_bonus_month = ? WHERE user_id = ?`, [monthNum, userId]);
        return res.json({ success: true, coins_earned: 1, weekly_bonus: 0, monthly_bonus: monthlyBonus, streak: newStreak });
      }
    }

    res.json({ success: true, coins_earned: 1, weekly_bonus: 0, monthly_bonus: 0, streak: newStreak ?? 1 });
  } catch (err) {
    console.error('[Advice Collect]', err);
    res.status(500).json({ error: 'collect_error' });
  }
});

// ─── GET /api/advice/streak?userId=X ────────────────────────────────────────
router.get('/streak', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId) || 1;
    let streak = await get('SELECT * FROM daily_advice_streaks WHERE user_id = ?', [userId]);
    if (!streak) {
      await run('INSERT INTO daily_advice_streaks (user_id) VALUES (?)', [userId]);
      streak = { current_streak: 0, longest_streak: 0, last_claim_date: null, last_weekly_bonus_week: 0, last_monthly_bonus_month: 0 };
    }

    // Check if already claimed today
    const today = TODAY();
    const todayRecord = await get(`SELECT * FROM daily_advice WHERE user_id = ? AND date = ?`, [userId, today]);

    res.json({
      current_streak: streak.current_streak,
      longest_streak: streak.longest_streak,
      last_claim_date: streak.last_claim_date,
      claimed_today: !!todayRecord,
      weekly_bonus_claimed: streak.last_weekly_bonus_week >= Math.floor(new Date().getTime() / (7 * 86400000)),
      monthly_bonus_claimed: streak.last_monthly_bonus_month >= (new Date().getMonth() + 1 + new Date().getFullYear() * 12),
    });
  } catch (err) {
    console.error('[Advice Streak]', err);
    res.status(500).json({ error: 'streak_error' });
  }
});

// ─── POST /api/quiz/start ───────────────────────────────────────────────────
router.post('/quiz/start', async (req, res) => {
  try {
    const { userId } = req.body || {};
    if (!userId) return res.status(400).json({ error: 'userId required' });

    // Check for active incomplete session
    const active = await get(
      `SELECT * FROM quiz_sessions WHERE user_id = ? AND completed = 0 ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );
    if (active) {
      const questions = JSON.parse(active.questions);
      const clean = questions.map(({ correctIndex, ...rest }) => rest);
      return res.json({ session_id: active.id, questions: clean, existing: true });
    }

    const questions = await generateQuizQuestions(userId);
    const result = await run(
      `INSERT INTO quiz_sessions (user_id, questions, total_questions) VALUES (?, ?, ?)`,
      [userId, JSON.stringify(questions), questions.length]
    );

    const clean = questions.map(({ correctIndex, ...rest }) => rest);
    res.json({ session_id: result.lastID, questions: clean, existing: false });
  } catch (err) {
    console.error('[Quiz Start]', err);
    res.status(500).json({ error: 'quiz_start_error' });
  }
});

// ─── POST /api/quiz/submit ──────────────────────────────────────────────────
router.post('/quiz/submit', async (req, res) => {
  try {
    const { userId, sessionId, answers } = req.body || {};
    if (!userId || !sessionId || !answers) {
      return res.status(400).json({ error: 'userId, sessionId, and answers array required' });
    }

    const session = await get('SELECT * FROM quiz_sessions WHERE id = ? AND user_id = ?', [sessionId, userId]);
    if (!session) return res.status(404).json({ error: 'session_not_found' });
    if (session.completed) return res.status(400).json({ error: 'quiz_already_completed' });

    const questions = JSON.parse(session.questions);
    let score = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correctIndex) score++;
    });

    const coinsAwarded = score >= Math.ceil(questions.length * 0.6) ? 10 : score >= 1 ? Math.max(1, score) : 0;

    await run(
      `UPDATE quiz_sessions SET score = ?, completed = 1, coins_awarded = ? WHERE id = ?`,
      [score, coinsAwarded, sessionId]
    );

    if (coinsAwarded > 0) {
      await run(`UPDATE users SET eco_coins = eco_coins + ? WHERE id = ?`, [coinsAwarded, userId]);
    }

    const review = questions.map((q, i) => ({
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation || '',
      userAnswer: answers[i],
      correct: answers[i] === q.correctIndex,
    }));

    res.json({
      score,
      total: questions.length,
      passed: score >= Math.ceil(questions.length * 0.6),
      coins_awarded: coinsAwarded,
      review,
    });
  } catch (err) {
    console.error('[Quiz Submit]', err);
    res.status(500).json({ error: 'quiz_submit_error' });
  }
});

module.exports = router;
