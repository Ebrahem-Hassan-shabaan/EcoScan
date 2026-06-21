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
    carbon_kg REAL NOT NULL
  );`);

  await run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    streak INTEGER DEFAULT 0,
    last_scan_date TEXT,
    eco_coins INTEGER DEFAULT 0
  );`);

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
}

module.exports = { db, run, get, all, init, DB_PATH };
