const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');
const { getApiKey, incrementUsage, markLimitReached } = require('../services/api_rotator');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { extractJson, callGroqChat } = require('../services/ai');

// ─── Helper: توليد خطة اليوم عبر AI ──────────────────────────────────────────
async function generateDailyPlan(activityType, details, followUps = {}, retryDepth = 0) {
  if (retryDepth > 5) {
    return getMockPlan(activityType);
  }

  const activeKey = await getApiKey('reasoning');
  if (!activeKey) return getMockPlan(activityType);

  const prompt = `
You are the Eco Twin Daily Planner for EcoScan, a carbon footprint app in Egypt.
The user's plan:
- Primary Activity: ${activityType}
- Details: ${details}
- Follow-up Q1 (Diet/Shopping scale): ${followUps.q1 || 'Not specified'}
- Follow-up Q2 (Dinner/Cooking style): ${followUps.q2 || 'Not specified'}
- Detail Q3 (Transport mode): ${followUps.q3 || 'Not specified'}
- Detail Q4 (Packaging/Plastic choice): ${followUps.q4 || 'Not specified'}
- Detail Q5 (Frequency/Routine): ${followUps.q5 || 'Not specified'}

First, perform a deep-detail extraction and create an internal structured summary of the user's plan.
Extract:
1. Activity type
2. Key items/materials involved
3. Estimated carbon-relevant factors (transport mode, implied ingredients like meat/dairy, cooking method)
4. Scale (number of people, frequency)

Based on this extracted context, generate a JSON response with exactly this schema:
{
  "internal_summary": {
    "activity_type": "...",
    "key_items": "...",
    "carbon_factors": "...",
    "scale": "..."
  },
  "summary": "Short 1-sentence summary of today's eco plan",
  "tasks": [
    {
      "id": 1,
      "task": "Task description",
      "category": "food | transport | energy | shopping",
      "options": [
        { "level": "baseline", "description": "Business-as-usual option", "carbon_kg": 2.5, "coins": 0 },
        { "level": "moderate", "description": "Partial green alternative", "carbon_kg": 1.5, "coins": 3 },
        { "level": "best", "description": "Best eco choice", "carbon_kg": 0.5, "coins": 6 }
      ]
    }
  ]
}

Rules:
1. Generate 2 to 4 tasks relevant to the user's activity.
2. All tasks must be hyper-localized to Egypt (mention Cairo, Egyptian products like Juhayna, Domty, local markets, Metro supermarket, etc.)
3. The "baseline" option has 0 coins, "moderate" has 3 coins, "best" has 6 coins.
4. Carbon values should be realistic estimates in kg CO2e.
5. Return ONLY valid JSON. No markdown, no code fences.
`;

  try {
    let textResult;
    if (activeKey.provider === 'groq') {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${activeKey.api_key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: activeKey.model_name,
          messages: [
            { role: 'system', content: 'You are the Eco Twin Daily Planner for EcoScan Egypt.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3
        })
      });
      if (!response.ok) throw new Error(`Groq ${response.status}`);
      const json = await response.json();
      textResult = json.choices[0].message.content;
    } else {
      const genAI = new GoogleGenerativeAI(activeKey.api_key);
      const model = genAI.getGenerativeModel({ model: activeKey.model_name });
      const result = await model.generateContent([prompt]);
      textResult = result.response.text();
    }

    const parsed = extractJson(textResult);
    if (!parsed || !Array.isArray(parsed.tasks)) throw new Error('Invalid plan format');
    await incrementUsage('reasoning', activeKey.api_key);
    return parsed;
  } catch (err) {
    const isQuota = err.message.includes('429') || err.message.toLowerCase().includes('quota');
    if (isQuota) {
      await markLimitReached('reasoning', activeKey.api_key);
      return generateDailyPlan(activityType, details, followUps, retryDepth + 1);
    }
    return getMockPlan(activityType);
  }
}

function getMockPlan(activityType) {
  return {
    internal_summary: {
      activity_type: activityType,
      key_items: 'mock shopping items',
      carbon_factors: 'mock local transport',
      scale: 'one-off plan'
    },
    summary: `Here's your eco plan for a ${activityType} day in Cairo!`,
    tasks: [
      {
        id: 1,
        task: 'Choose your breakfast wisely',
        category: 'food',
        options: [
          { level: 'baseline', description: 'Imported cereal with imported milk', carbon_kg: 2.8, coins: 0 },
          { level: 'moderate', description: 'Egyptian ful medames with local bread', carbon_kg: 0.9, coins: 3 },
          { level: 'best', description: 'Organic local dates with oat milk (Lamar)', carbon_kg: 0.3, coins: 6 }
        ]
      },
      {
        id: 2,
        task: 'Plan your commute',
        category: 'transport',
        options: [
          { level: 'baseline', description: 'Private car (petrol) in Cairo traffic', carbon_kg: 4.2, coins: 0 },
          { level: 'moderate', description: 'Uber Pool or shared taxi', carbon_kg: 2.1, coins: 3 },
          { level: 'best', description: 'Cairo Metro or bicycle for short trips', carbon_kg: 0.4, coins: 6 }
        ]
      }
    ]
  };
}

// POST /api/planner/generate
// Body: { userId, activityType, details, followUps }
router.post('/generate', async (req, res) => {
  try {
    const { userId = 1, activityType = 'shopping', details = '', followUps = {} } = req.body || {};
    const plan = await generateDailyPlan(activityType, details, followUps);
    res.json({ userId, plan });
  } catch (err) {
    console.error('[Planner] Generate error:', err.message);
    res.status(500).json({ error: 'planner_generate_failed' });
  }
});

// POST /api/planner/complete
// Body: { userId, completedTasks }
router.post('/complete', async (req, res) => {
  try {
    const { userId = 1, completedTasks } = req.body || {};

    if (!Array.isArray(completedTasks) || completedTasks.length === 0) {
      return res.status(400).json({ error: 'completedTasks array is required' });
    }

    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) return res.status(404).json({ error: 'user_not_found' });

    let totalCoins = 0;
    let totalCarbonSaved = 0;

    for (const task of completedTasks) {
      totalCoins += task.coins || 0;
      totalCarbonSaved += task.carbon_saved_kg || 0;

      // Log each task into planner_logs for Carbon Passport impact tracking
      if ((task.carbon_saved_kg || 0) > 0 || (task.coins || 0) > 0) {
        try {
          await run(
            `INSERT INTO planner_logs (user_id, task_id, task_label, carbon_saved, coins_earned, level)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              userId,
              String(task.id || ''),
              task.task || task.description || 'Eco task',
              task.carbon_saved_kg || 0,
              task.coins || 0,
              task.level || 'best',
            ]
          );
        } catch (logErr) {
          console.warn('[Planner] Could not log to planner_logs:', logErr.message);
        }
      }
    }

    const today = new Date().toISOString().slice(0, 10);

    // 1️⃣ Record in user_streaks log
    if (totalCoins > 0) {
      await run(
        `INSERT INTO user_streaks (user_id, log_date, coins_earned)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, log_date) DO UPDATE SET coins_earned = coins_earned + ?`,
        [userId, today, totalCoins, totalCoins]
      );
    }

    // 2️⃣ Recalculate streak based on log activity history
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

    // 3️⃣ Update users table with new dynamic streak and increased coins
    await run(
      'UPDATE users SET streak = ?, last_scan_date = ?, eco_coins = eco_coins + ? WHERE id = ?',
      [newStreak, today, totalCoins, userId]
    );

    // 4️⃣ Update user points inside all of their joined squads
    if (totalCoins > 0) {
      await run('UPDATE squad_members SET points = points + ? WHERE user_id = ?', [totalCoins, userId]);
    }

    const updatedUser = await get(
      'SELECT id, name, eco_coins, streak FROM users WHERE id = ?',
      [userId]
    );

    res.json({
      success: true,
      summary_card: {
        message: `Today's plan saved ${totalCarbonSaved.toFixed(2)} kg CO2e! 🌿`,
        coins_earned: totalCoins,
        total_eco_coins: updatedUser.eco_coins,
        tasks_completed: completedTasks.length
      },
      user: updatedUser
    });
  } catch (err) {
    console.error('[Planner] Complete error:', err.message);
    res.status(500).json({ error: 'planner_complete_failed' });
  }
});

// POST /api/planner/generate-dynamic-question
// Body: { activitySelections, prePreparedAnswers, detailsText }
router.post('/generate-dynamic-question', async (req, res) => {
  try {
    const { activitySelections = [], prePreparedAnswers = {}, detailsText = '' } = req.body || {};

    const activeKey = await getApiKey('reasoning');
    if (!activeKey) {
      return res.json({
        question: "What is your main green goal for this activity today?",
        options: ["Minimize carbon footprint", "Avoid plastic waste", "Support local Egyptian brands", "Save energy & fuel"]
      });
    }

    const prompt = `
You are the Eco Twin Assistant. The user is planning their day.
They selected these activities: ${activitySelections.join(', ')}.
Details provided: "${detailsText}".
Answers to standard questions:
${Object.entries(prePreparedAnswers).map(([q, a]) => `- ${q}: ${a}`).join('\n')}

Generate exactly ONE highly relevant, personalized follow-up question about details that would help evaluate their carbon footprint or sustainability today.
Provide exactly 4 quick chip choices as answers.

Return ONLY a valid JSON object matching this schema:
{
  "question": "The follow-up question",
  "options": ["Choice 1", "Choice 2", "Choice 3", "Choice 4"]
}
Do not return any markdown or extra text.
`;

    let textResult;
    if (activeKey.provider === 'groq') {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${activeKey.api_key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: activeKey.model_name,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5
        })
      });
      const json = await response.json();
      textResult = json.choices[0].message.content;
    } else {
      const genAI = new GoogleGenerativeAI(activeKey.api_key);
      const model = genAI.getGenerativeModel({ model: activeKey.model_name });
      const result = await model.generateContent([prompt]);
      textResult = result.response.text();
    }

    const parsed = extractJson(textResult);
    if (!parsed || !parsed.question || !Array.isArray(parsed.options)) {
      throw new Error('Invalid dynamic question format');
    }
    await incrementUsage('reasoning', activeKey.api_key);
    res.json(parsed);
  } catch (err) {
    console.error('[Dynamic Q] Error:', err.message);
    res.json({
      question: "What is your main green goal for this activity today?",
      options: ["Minimize carbon footprint", "Avoid plastic waste", "Support local Egyptian brands", "Save energy & fuel"]
    });
  }
});

module.exports = router;
