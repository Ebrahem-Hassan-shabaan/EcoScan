const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dataDir = path.resolve(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const DB_PATH = path.join(dataDir, 'ecoscan.db');
const db = new sqlite3.Database(DB_PATH);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function init() {
  await run(`PRAGMA foreign_keys = ON;`);

  await run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY,
    barcode TEXT,
    name TEXT NOT NULL,
    carbon_kg REAL NOT NULL,
    category TEXT,
    score_tier TEXT,
    alternatives TEXT
  );`);

   await run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    password_hash TEXT,
    email_verified INTEGER DEFAULT 0,
    verification_token TEXT,
    streak INTEGER DEFAULT 0,
    last_scan_date TEXT,
    eco_coins INTEGER DEFAULT 0
  );`);

  const userColumns = await all(`PRAGMA table_info(users);`);
  const userColNames = userColumns.map(c => c.name);

  if (!userColNames.includes('email')) {
    try {
      await run(`ALTER TABLE users ADD COLUMN email TEXT;`);
      await run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
      console.log("[DB Migration] Added 'email' column to users table.");
    } catch (err) {
      console.warn("Could not add email column or unique index to users:", err.message);
    }
  }

  if (!userColNames.includes('password_hash')) {
    try {
      await run(`ALTER TABLE users ADD COLUMN password_hash TEXT;`);
      console.log("[DB Migration] Added 'password_hash' column to users table.");
    } catch (err) {
      console.warn("Could not add password_hash column to users:", err.message);
    }
  }

  if (!userColNames.includes('email_verified')) {
    try {
      await run(`ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0;`);
      console.log("[DB Migration] Added 'email_verified' column to users table.");
    } catch (err) {
      console.warn("Could not add email_verified column to users:", err.message);
    }
  }

  if (!userColNames.includes('verification_token')) {
    try {
      await run(`ALTER TABLE users ADD COLUMN verification_token TEXT;`);
      console.log("[DB Migration] Added 'verification_token' column to users table.");
    } catch (err) {
      console.warn("Could not add verification_token column to users:", err.message);
    }
  }

  const productColumns = await all(`PRAGMA table_info(products);`);
  const productColNames = productColumns.map(c => c.name);

  if (!productColNames.includes('category')) {
    try {
      await run(`ALTER TABLE products ADD COLUMN category TEXT;`);
      console.log("[DB Migration] Added 'category' column to products table.");
    } catch (_) {}
  }
  if (!productColNames.includes('score_tier')) {
    try {
      await run(`ALTER TABLE products ADD COLUMN score_tier TEXT;`);
      console.log("[DB Migration] Added 'score_tier' column to products table.");
    } catch (_) {}
  }
  if (!productColNames.includes('alternatives')) {
    try {
      await run(`ALTER TABLE products ADD COLUMN alternatives TEXT;`);
      console.log("[DB Migration] Added 'alternatives' column to products table.");
    } catch (_) {}
  }

  const squadMemberColumns = await all(`PRAGMA table_info(squad_members);`);
  const smColNames = squadMemberColumns.map(c => c.name);

  if (!smColNames.includes('points')) {
    try {
      await run(`ALTER TABLE squad_members ADD COLUMN points INTEGER DEFAULT 0;`);
      console.log("[DB Migration] Added 'points' column to squad_members table.");
    } catch (_) {}
  }

  await run(`CREATE TABLE IF NOT EXISTS scans (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    product_id INTEGER,
    carbon_kg REAL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS challenges (
    id INTEGER PRIMARY KEY,
    week_number INTEGER UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    target INTEGER NOT NULL,
    reward_coins INTEGER NOT NULL,
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );`);

  await run(`CREATE TABLE IF NOT EXISTS challenge_progress (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    challenge_id INTEGER NOT NULL,
    progress INTEGER DEFAULT 0,
    completed INTEGER DEFAULT 0,
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, challenge_id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(challenge_id) REFERENCES challenges(id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS vision_apis (
    id INTEGER PRIMARY KEY,
    api_key TEXT UNIQUE NOT NULL,
    provider TEXT NOT NULL,
    model_name TEXT NOT NULL,
    daily_limit INTEGER DEFAULT 1000,
    usage_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'ready to work',
    last_limit_reached TEXT
  );`);

  await run(`CREATE TABLE IF NOT EXISTS reasoning_apis (
    id INTEGER PRIMARY KEY,
    api_key TEXT UNIQUE NOT NULL,
    provider TEXT NOT NULL,
    model_name TEXT NOT NULL,
    daily_limit INTEGER DEFAULT 1000,
    usage_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'ready to work',
    last_limit_reached TEXT
  );`);

  await run(`CREATE TABLE IF NOT EXISTS squads (
    id INTEGER PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    invite_code TEXT UNIQUE NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );`);

  await run(`CREATE TABLE IF NOT EXISTS squad_members (
    id INTEGER PRIMARY KEY,
    squad_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    joined_at TEXT DEFAULT (datetime('now')),
    points INTEGER DEFAULT 0,
    FOREIGN KEY(squad_id) REFERENCES squads(id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    UNIQUE(squad_id, user_id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS planted_trees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    tree_type TEXT NOT NULL,
    growth_coins INTEGER DEFAULT 0,
    growth_stage TEXT DEFAULT 'sapling',
    coordinate_lat TEXT NOT NULL,
    coordinate_lng TEXT NOT NULL,
    charity_partner TEXT NOT NULL,
    certificate_id TEXT NOT NULL,
    planted_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS user_upgrades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    upgrade_id TEXT NOT NULL,
    purchased_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id),
    UNIQUE(user_id, upgrade_id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS planner_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    task_id TEXT,
    task_label TEXT NOT NULL,
    carbon_saved REAL DEFAULT 0,
    coins_earned INTEGER DEFAULT 0,
    level TEXT DEFAULT 'best',
    logged_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);
  // ─── Phase 2: Gamification Tables ────────────────────────────────────────


  await run(`CREATE TABLE IF NOT EXISTS user_streaks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    log_date TEXT NOT NULL,
    coins_earned INTEGER DEFAULT 0,
    UNIQUE(user_id, log_date),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);


  await run(`CREATE TABLE IF NOT EXISTS user_challenges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    challenge_id INTEGER NOT NULL,
    joined_at TEXT DEFAULT (datetime('now')),
    completed INTEGER DEFAULT 0,
    completed_at TEXT,
    UNIQUE(user_id, challenge_id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(challenge_id) REFERENCES challenges(id)
  );`);


  await run(`CREATE TABLE IF NOT EXISTS user_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    plan TEXT DEFAULT 'free',
    trial_start TEXT,
    trial_end TEXT,
    subscribed_at TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);


  const streakColumns = await all(`PRAGMA table_info(user_streaks);`);
  const streakColNames = streakColumns.map(c => c.name);
  if (!streakColNames.includes('coins_earned')) {
    try {
      await run(`ALTER TABLE user_streaks ADD COLUMN coins_earned INTEGER DEFAULT 0;`);
    } catch (_) {}
  }

  // ─── Social Layer ──────────────────────────────────────────────────────────
  await run(`CREATE TABLE IF NOT EXISTS friendships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    friend_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(friend_id) REFERENCES users(id),
    UNIQUE(user_id, friend_id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    status TEXT DEFAULT 'unread',
    related_id INTEGER,
    message TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(sender_id) REFERENCES users(id)
  );`);

  // ─── Chat Tables ───────────────────────────────────────────────────────────
  await run(`CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL DEFAULT 'direct',
    name TEXT,
    squad_id INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(squad_id) REFERENCES squads(id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS conversation_participants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    joined_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id),
    UNIQUE(conversation_id, user_id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    reply_to INTEGER,
    reactions TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    FOREIGN KEY(sender_id) REFERENCES users(id),
    FOREIGN KEY(reply_to) REFERENCES messages(id)
  );`);

  await run(`CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);`);

  // ─── Daily Advice & Quiz Tables ──────────────────────────────────────────
  await run(`CREATE TABLE IF NOT EXISTS advice_apis (
    id INTEGER PRIMARY KEY,
    api_key TEXT UNIQUE NOT NULL,
    provider TEXT NOT NULL,
    model_name TEXT NOT NULL,
    daily_limit INTEGER DEFAULT 1000,
    usage_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'ready to work',
    last_limit_reached TEXT
  );`);

  await run(`CREATE TABLE IF NOT EXISTS daily_advice (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    advice_text TEXT NOT NULL,
    date TEXT NOT NULL,
    coins_awarded INTEGER DEFAULT 1,
    collected INTEGER DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id),
    UNIQUE(user_id, date)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS daily_advice_streaks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_claim_date TEXT,
    last_weekly_bonus_week INTEGER DEFAULT 0,
    last_monthly_bonus_month INTEGER DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS quiz_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    questions TEXT NOT NULL,
    score INTEGER DEFAULT 0,
    total_questions INTEGER NOT NULL,
    completed INTEGER DEFAULT 0,
    coins_awarded INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS eco_journey_lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day_number INTEGER NOT NULL UNIQUE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT NOT NULL,
    coin_reward INTEGER DEFAULT 2,
    question TEXT NOT NULL,
    options TEXT NOT NULL,
    correct_index INTEGER NOT NULL,
    explanation TEXT NOT NULL,
    encouragement TEXT NOT NULL
  );`);

  await run(`CREATE TABLE IF NOT EXISTS eco_journey_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    day_number INTEGER NOT NULL,
    completed_at TEXT DEFAULT (datetime('now')),
    answered_correctly INTEGER DEFAULT 0,
    coins_awarded INTEGER DEFAULT 0,
    selected_index INTEGER,
    UNIQUE(user_id, day_number),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(day_number) REFERENCES eco_journey_lessons(day_number)
  );`);

  await run(`CREATE TABLE IF NOT EXISTS eco_journey_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    insight_chain INTEGER DEFAULT 0,
    best_insight_chain INTEGER DEFAULT 0,
    lessons_completed INTEGER DEFAULT 0,
    last_completed_date TEXT,
    last_completed_day INTEGER DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`);

  await run(`CREATE INDEX IF NOT EXISTS idx_eco_journey_progress_user_day ON eco_journey_progress(user_id, day_number);`);
}

module.exports = { db, run, get, all, init, DB_PATH };
