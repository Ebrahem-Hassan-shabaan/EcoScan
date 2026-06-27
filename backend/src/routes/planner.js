const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');
const { getApiKey, incrementUsage, markLimitReached } = require('../services/api_rotator');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { extractJson, callGroqChat } = require('../services/ai');

// ─── Helper: توليد خطة اليوم عبر AI ──────────────────────────────────────────
async function generateDailyPlan(activityType, details, retryDepth = 0) {
  if (retryDepth > 5) {
    return getMockPlan(activityType);
  }

  const activeKey = await getApiKey('reasoning');
  if (!activeKey) return getMockPlan(activityType);

  const prompt = `
You are the Eco Twin Daily Planner for EcoScan, a carbon footprint app in Egypt.
The user's plan for today: activity type = "${activityType}", details = "${details}".

Generate a JSON response with exactly this schema:
{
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
      return generateDailyPlan(activityType, details, retryDepth + 1);
    }
    return getMockPlan(activityType);
  }
}

function getMockPlan(activityType) {
  return {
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
// Body: { userId, activityType, details }
router.post('/generate', async (req, res) => {
  try {
    const { userId = 1, activityType = 'shopping', details = '' } = req.body || {};
    const plan = await generateDailyPlan(activityType, details);
    res.json({ userId, plan });
  } catch (err) {
    console.error('[Planner] Generate error:', err.message);
    res.status(500).json({ error: 'planner_generate_failed' });
  }
});

// POST /api/planner/complete
// Body: { userId, taskId, selectedLevel }
// يحفظ اختيار المستخدم، يمنح الكوينز، ويعيد ملخص اليوم
router.post('/complete', async (req, res) => {
  try {
    const { userId = 1, completedTasks } = req.body || {};
    // completedTasks: [{ taskId, selectedLevel, coins, carbon_saved_kg }]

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
    }

    // منح الكوينز للمستخدم
    if (totalCoins > 0) {
      await run(
        'UPDATE users SET eco_coins = eco_coins + ? WHERE id = ?',
        [totalCoins, userId]
      );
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

module.exports = router;
