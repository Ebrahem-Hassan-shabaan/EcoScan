/**
 * beshoySeed.js — EcoScan dev seed for Beshoy test account
 * Run from backend/src/:  node beshoySeed.js
 */

const path = require("path");
const bcrypt = require("bcryptjs");
const { db, run, get, all, init, DB_PATH } = require("./db");

async function seed() {
  console.log("🌱  Initialising DB…");
  await init();

  // ─── 1. User ───────────────────────────────────────────────────────────────
  const passwordHash = bcrypt.hashSync("beshoy123", 10);
  const today = new Date().toISOString().split("T")[0];

  const existing = await get("SELECT id FROM users WHERE email = ?", [
    "beshoy@ecoscan.dev",
  ]);
  let userId;

  if (existing) {
    await run(
      `UPDATE users SET name=?, password_hash=?, eco_coins=?, streak=?, last_scan_date=? WHERE id=?`,
      ["Beshoy", passwordHash, 340, 22, today, existing.id],
    );
    userId = existing.id;
    console.log(`  ✓ User updated  (id=${userId})`);
  } else {
    const res = await run(
      `INSERT INTO users (name, email, password_hash, eco_coins, streak, last_scan_date, email_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ["Beshoy", "beshoy@ecoscan.dev", passwordHash, 340, 22, today, 1],
    );
    userId = res.lastID;
    console.log(`  ✓ User created  (id=${userId})`);
  }

  // ─── 2. Trees (planted_trees table) ───────────────────────────────────────
  const TREES = [
    {
      tree_type: "Neem",
      planted_at: "2025-10-14",
      growth_stage: "mature",
      growth_coins: 120,
      coordinate_lat: "24.6877",
      coordinate_lng: "46.7219",
      charity_partner: "Eden Reforestation Projects",
      certificate_id: "EDEN-EG-00421",
    },
    {
      tree_type: "Acacia",
      planted_at: "2025-11-03",
      growth_stage: "mature",
      growth_coins: 120,
      coordinate_lat: "30.0626",
      coordinate_lng: "31.2497",
      charity_partner: "Trees for the Future",
      certificate_id: "TFTF-EG-00189",
    },
    {
      tree_type: "Moringa",
      planted_at: "2025-12-20",
      growth_stage: "mature",
      growth_coins: 120,
      coordinate_lat: "25.6872",
      coordinate_lng: "32.6396",
      charity_partner: "One Tree Planted",
      certificate_id: "OTP-EG-00877",
    },
    {
      tree_type: "Olive",
      planted_at: "2026-02-10",
      growth_stage: "young",
      growth_coins: 65,
      coordinate_lat: "31.2001",
      coordinate_lng: "29.9187",
      charity_partner: "Greening Egypt Initiative",
      certificate_id: "GEI-EG-00312",
    },
    {
      tree_type: "Eucalyptus",
      planted_at: "2026-03-18",
      growth_stage: "young",
      growth_coins: 45,
      coordinate_lat: "30.5965",
      coordinate_lng: "32.2715",
      charity_partner: "Eden Reforestation Projects",
      certificate_id: "EDEN-EG-00598",
    },
    {
      tree_type: "Sycamore Fig",
      planted_at: "2026-04-02",
      growth_stage: "young",
      growth_coins: 30,
      coordinate_lat: "27.1783",
      coordinate_lng: "31.1859",
      charity_partner: "Trees for the Future",
      certificate_id: "TFTF-EG-00234",
    },
    {
      tree_type: "Doum Palm",
      planted_at: "2026-05-14",
      growth_stage: "sapling",
      growth_coins: 15,
      coordinate_lat: "23.5880",
      coordinate_lng: "35.7253",
      charity_partner: "One Tree Planted",
      certificate_id: "OTP-EG-01043",
    },
    {
      tree_type: "Tamarind",
      planted_at: "2026-06-01",
      growth_stage: "sapling",
      growth_coins: 8,
      coordinate_lat: "22.3372",
      coordinate_lng: "36.5555",
      charity_partner: "Greening Egypt Initiative",
      certificate_id: "GEI-EG-00411",
    },
  ];

  await run("DELETE FROM planted_trees WHERE user_id = ?", [userId]);
  for (const t of TREES) {
    await run(
      `INSERT INTO planted_trees
         (user_id, tree_type, planted_at, growth_stage, growth_coins, coordinate_lat, coordinate_lng, charity_partner, certificate_id)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        userId,
        t.tree_type,
        t.planted_at,
        t.growth_stage,
        t.growth_coins,
        t.coordinate_lat,
        t.coordinate_lng,
        t.charity_partner,
        t.certificate_id,
      ],
    );
  }
  console.log(`  ✓ ${TREES.length} trees inserted`);

  // ─── 3. Scan history ───────────────────────────────────────────────────────
  // scans table references product_id — we use null since these are demo scans
  const SCANS = [
    { carbon_kg: 1.2, created_at: "2026-06-20" },
    { carbon_kg: 0.8, created_at: "2026-06-19" },
    { carbon_kg: 3.4, created_at: "2026-06-18" },
    { carbon_kg: 1.5, created_at: "2026-06-17" },
    { carbon_kg: 2.1, created_at: "2026-06-15" },
    { carbon_kg: 0.5, created_at: "2026-06-14" },
    { carbon_kg: 1.8, created_at: "2026-06-12" },
    { carbon_kg: 0.6, created_at: "2026-06-10" },
    { carbon_kg: 1.1, created_at: "2026-06-08" },
    { carbon_kg: 0.9, created_at: "2026-06-05" },
  ];

  await run("DELETE FROM scans WHERE user_id = ?", [userId]);
  for (const s of SCANS) {
    await run(
      `INSERT INTO scans (user_id, product_id, carbon_kg, created_at) VALUES (?,?,?,?)`,
      [userId, null, s.carbon_kg, s.created_at],
    );
  }
  console.log(`  ✓ ${SCANS.length} scans inserted`);

  // ─── 4. Planner logs ───────────────────────────────────────────────────────
  const PLANNER = [
    {
      task_label: "Use reusable bag at Carrefour",
      carbon_saved: 0.3,
      coins_earned: 3,
      level: "best",
      logged_at: "2026-06-24",
    },
    {
      task_label: "Cycle to uni instead of Uber",
      carbon_saved: 1.4,
      coins_earned: 14,
      level: "best",
      logged_at: "2026-06-23",
    },
    {
      task_label: "Turn off AC 2 hours early",
      carbon_saved: 0.9,
      coins_earned: 5,
      level: "moderate",
      logged_at: "2026-06-22",
    },
    {
      task_label: "Eat plant-based lunch",
      carbon_saved: 2.1,
      coins_earned: 21,
      level: "best",
      logged_at: "2026-06-21",
    },
    {
      task_label: "Take metro instead of car",
      carbon_saved: 1.7,
      coins_earned: 17,
      level: "best",
      logged_at: "2026-06-20",
    },
    {
      task_label: "Cold shower (5 min shorter)",
      carbon_saved: 0.2,
      coins_earned: 2,
      level: "baseline",
      logged_at: "2026-06-19",
    },
    {
      task_label: "Bought local produce at market",
      carbon_saved: 0.8,
      coins_earned: 8,
      level: "moderate",
      logged_at: "2026-06-18",
    },
  ];

  await run("DELETE FROM planner_logs WHERE user_id = ?", [userId]);
  for (const p of PLANNER) {
    await run(
      `INSERT INTO planner_logs (user_id, task_label, carbon_saved, coins_earned, level, logged_at)
       VALUES (?,?,?,?,?,?)`,
      [
        userId,
        p.task_label,
        p.carbon_saved,
        p.coins_earned,
        p.level,
        p.logged_at,
      ],
    );
  }
  console.log(`  ✓ ${PLANNER.length} planner logs inserted`);

  // ─── 5. Streak log ─────────────────────────────────────────────────────────
  await run("DELETE FROM user_streaks WHERE user_id = ?", [userId]);
  for (let i = 0; i < 22; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    try {
      await run(
        `INSERT OR IGNORE INTO user_streaks (user_id, log_date, coins_earned) VALUES (?,?,?)`,
        [userId, dateStr, 5],
      );
    } catch (_) {}
  }
  console.log("  ✓ 22-day streak log inserted");

  // ─── 6. Challenges ─────────────────────────────────────────────────────────
  // Ensure some challenges exist, then join Beshoy to them
  const CHALLENGE_DEFS = [
    {
      week_number: 20,
      name: "Zero-Plastic June",
      description: "Avoid single-use plastic for a week.",
      target: 7,
      reward_coins: 50,
    },
    {
      week_number: 19,
      name: "Cairo Car-Free Friday",
      description: "Go car-free every Friday this week.",
      target: 1,
      reward_coins: 30,
    },
    {
      week_number: 18,
      name: "MENA Green Commute Week",
      description: "Use public transport or cycle all week.",
      target: 5,
      reward_coins: 40,
    },
    {
      week_number: 10,
      name: "Ramadan Eco Challenge",
      description: "Track food waste during Ramadan.",
      target: 10,
      reward_coins: 60,
    },
  ];

  const challengeIds = [];
  for (const ch of CHALLENGE_DEFS) {
    const existing = await get(
      "SELECT id FROM challenges WHERE week_number = ?",
      [ch.week_number],
    );
    if (existing) {
      challengeIds.push(existing.id);
    } else {
      const res = await run(
        `INSERT INTO challenges (week_number, name, description, target, reward_coins) VALUES (?,?,?,?,?)`,
        [ch.week_number, ch.name, ch.description, ch.target, ch.reward_coins],
      );
      challengeIds.push(res.lastID);
    }
  }

  await run("DELETE FROM user_challenges WHERE user_id = ?", [userId]);
  for (const cid of challengeIds) {
    await run(
      `INSERT OR IGNORE INTO user_challenges (user_id, challenge_id, completed, completed_at)
       VALUES (?,?,?,?)`,
      [userId, cid, 1, today],
    );
  }
  console.log(`  ✓ ${challengeIds.length} challenges joined`);

  // ─── Done ──────────────────────────────────────────────────────────────────
  db.close();
  console.log(`
✅  Seed complete!

   Login credentials
   ─────────────────────────────────
   Email    : beshoy@ecoscan.dev
   Password : beshoy123
   ─────────────────────────────────
   Trees    : ${TREES.length}  (3 mature · 3 young · 2 sapling)
   Streak   : 22 days
   Eco Coins: 340
   Scans    : ${SCANS.length}
   Planner  : ${PLANNER.length} tasks
   Challenges: ${challengeIds.length} joined
  `);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  db.close();
  process.exit(1);
});
