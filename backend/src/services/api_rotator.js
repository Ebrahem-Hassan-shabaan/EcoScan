const { run, get, all } = require('../db');

/**
 * Resets keys that have been marked 'out of work' for more than 24 hours.
 * @param {string} tableName - 'vision_apis' or 'reasoning_apis'
 */
async function resetExpiredKeys(tableName) {
  try {
    const query = `
      UPDATE ${tableName}
      SET status = 'ready to work',
          usage_count = 0,
          last_limit_reached = NULL
      WHERE status = 'out of work'
        AND datetime(last_limit_reached, '+24 hours') <= datetime('now')
    `;
    const result = await run(query);
    if (result.changes > 0) {
      console.log(`[API Rotator] Reset ${result.changes} expired keys in ${tableName} to 'ready to work'.`);
    }
  } catch (err) {
    console.error(`[API Rotator] Error resetting expired keys in ${tableName}:`, err.message);
  }
}

/**
 * Retrieves the first active API key of the given type.
 * @param {string} type - 'vision' or 'reasoning'
 * @returns {Promise<{ api_key: string, provider: string, model_name: string }|null>}
 */
async function getApiKey(type) {
  const tableName = type === 'vision' ? 'vision_apis' : type === 'advice' ? 'advice_apis' : 'reasoning_apis';
  
  // 1. Reset expired keys
  await resetExpiredKeys(tableName);

  try {
    // 2. Query the first ready key
    const row = await get(`SELECT api_key, provider, model_name FROM ${tableName} WHERE status = 'ready to work' ORDER BY id ASC LIMIT 1`);
    
    if (row) {
      return {
        api_key: row.api_key,
        provider: row.provider,
        model_name: row.model_name
      };
    }
  } catch (err) {
    console.error(`[API Rotator] Error fetching active API key from ${tableName}:`, err.message);
  }

  // 3. Fallback to process.env if database returns no keys
  console.log(`[API Rotator] No ready keys in database for ${type}. Checking env fallbacks...`);
  if (type === 'vision') {
    const envKey = process.env.GEMINI_API_KEY;
    if (envKey) {
      return {
        api_key: envKey,
        provider: 'gemini',
        model_name: process.env.GEMINI_MODEL || 'gemini-1.5-flash'
      };
    }
  } else {
    const envKey = process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY;
    const provider = process.env.GROQ_API_KEY ? 'groq' : 'gemini';
    const model = process.env.GROQ_API_KEY 
      ? (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile')
      : (process.env.GEMINI_MODEL || 'gemini-1.5-flash');
      
    if (envKey) {
      return {
        api_key: envKey,
        provider,
        model_name: model
      };
    }
  }

  return null;
}

/**
 * Increments usage count of a key and flags it 'out of work' if limit is exceeded.
 * @param {string} type - 'vision' or 'reasoning'
 * @param {string} apiKey - The key that was used
 */
async function incrementUsage(type, apiKey) {
  const tableName = type === 'vision' ? 'vision_apis' : type === 'advice' ? 'advice_apis' : 'reasoning_apis';
  
  try {
    // Increment usage
    await run(`UPDATE ${tableName} SET usage_count = usage_count + 1 WHERE api_key = ?`, [apiKey]);
    
    // Check if usage exceeded daily limit
    const keyData = await get(`SELECT usage_count, daily_limit FROM ${tableName} WHERE api_key = ?`, [apiKey]);
    if (keyData && keyData.usage_count >= keyData.daily_limit) {
      await run(
        `UPDATE ${tableName} 
         SET status = 'out of work', 
             last_limit_reached = datetime('now') 
         WHERE api_key = ?`,
        [apiKey]
      );
      console.log(`[API Rotator] Key exceeded daily limit and marked 'out of work': ${apiKey.slice(0, 10)}...`);
    }
  } catch (err) {
    console.error(`[API Rotator] Error incrementing usage for key in ${tableName}:`, err.message);
  }
}

/**
 * Forcefully marks a key as 'out of work' due to quota exceeded/rate limit errors at runtime.
 * @param {string} type - 'vision' or 'reasoning'
 * @param {string} apiKey - The key that failed
 */
async function markLimitReached(type, apiKey) {
  const tableName = type === 'vision' ? 'vision_apis' : type === 'advice' ? 'advice_apis' : 'reasoning_apis';
  
  try {
    await run(
      `UPDATE ${tableName} 
       SET status = 'out of work', 
           last_limit_reached = datetime('now') 
       WHERE api_key = ?`,
      [apiKey]
    );
    console.warn(`[API Rotator] Rate limit or quota error detected. Key marked 'out of work': ${apiKey.slice(0, 10)}...`);
  } catch (err) {
    console.error(`[API Rotator] Error marking key as limit reached in ${tableName}:`, err.message);
  }
}

module.exports = {
  getApiKey,
  incrementUsage,
  markLimitReached
};
