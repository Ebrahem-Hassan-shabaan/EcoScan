const bcrypt = require("bcryptjs");
const { run, get, all, init } = require("./db");

async function seed() {
  console.log("🌱  Initialising DB…");
  await init();

  const passwordHash = bcrypt.hashSync("bosh13", 10);
  const today = new Date().toISOString().split("T")[0];

  const existing = await get("SELECT id FROM users WHERE email = ?", [
    "bosh@ecoscan.com",
  ]);
  let userId;

  if (existing) {
    await run(
      `UPDATE users SET name=?, password_hash=?, eco_coins=?, streak=?, last_scan_date=? WHERE id=?`,
      ["Bosh", passwordHash, 850, 35, today, existing.id],
    );
    userId = existing.id;
    console.log(`  ✓ User updated  (id=${userId})`);
  } else {
    const res = await run(
      `INSERT INTO users (name, email, password_hash, eco_coins, streak, last_scan_date, email_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ["Bosh", "bosh@ecoscan.com", passwordHash, 850, 35, today, 1],
    );
    userId = res.lastID;
    console.log(`  ✓ User created  (id=${userId})`);
  }

  // ─── Trees ──────────────────────────────────────────────────────────────────
  const TREES = [
    { tree_type: "Baobab", planted_at: "2025-08-01", growth_stage: "mature", growth_coins: 200, coordinate_lat: "29.9792", coordinate_lng: "31.1342", charity_partner: "Eden Reforestation Projects", certificate_id: "EDEN-EG-00100" },
    { tree_type: "Cedar of Lebanon", planted_at: "2025-09-15", growth_stage: "mature", growth_coins: 180, coordinate_lat: "30.0444", coordinate_lng: "31.2357", charity_partner: "Trees for the Future", certificate_id: "TFTF-EG-00200" },
    { tree_type: "Neem", planted_at: "2025-10-20", growth_stage: "mature", growth_coins: 150, coordinate_lat: "30.0626", coordinate_lng: "31.2497", charity_partner: "One Tree Planted", certificate_id: "OTP-EG-00300" },
    { tree_type: "Acacia", planted_at: "2025-11-10", growth_stage: "mature", growth_coins: 140, coordinate_lat: "31.2001", coordinate_lng: "29.9187", charity_partner: "Greening Egypt Initiative", certificate_id: "GEI-EG-00400" },
    { tree_type: "Moringa", planted_at: "2025-12-05", growth_stage: "mature", growth_coins: 130, coordinate_lat: "25.6872", coordinate_lng: "32.6396", charity_partner: "Eden Reforestation Projects", certificate_id: "EDEN-EG-00500" },
    { tree_type: "Olive", planted_at: "2026-01-08", growth_stage: "mature", growth_coins: 120, coordinate_lat: "27.1783", coordinate_lng: "31.1859", charity_partner: "Trees for the Future", certificate_id: "TFTF-EG-00600" },
    { tree_type: "Eucalyptus", planted_at: "2026-02-14", growth_stage: "young", growth_coins: 80, coordinate_lat: "30.5965", coordinate_lng: "32.2715", charity_partner: "One Tree Planted", certificate_id: "OTP-EG-00700" },
    { tree_type: "Sycamore Fig", planted_at: "2026-03-01", growth_stage: "young", growth_coins: 70, coordinate_lat: "24.6877", coordinate_lng: "46.7219", charity_partner: "Greening Egypt Initiative", certificate_id: "GEI-EG-00800" },
    { tree_type: "Doum Palm", planted_at: "2026-03-22", growth_stage: "young", growth_coins: 55, coordinate_lat: "23.5880", coordinate_lng: "35.7253", charity_partner: "Eden Reforestation Projects", certificate_id: "EDEN-EG-00900" },
    { tree_type: "Tamarind", planted_at: "2026-04-18", growth_stage: "young", growth_coins: 40, coordinate_lat: "22.3372", coordinate_lng: "36.5555", charity_partner: "Trees for the Future", certificate_id: "TFTF-EG-01000" },
    { tree_type: "Pomegranate", planted_at: "2026-05-20", growth_stage: "sapling", growth_coins: 20, coordinate_lat: "25.6822", coordinate_lng: "32.6036", charity_partner: "One Tree Planted", certificate_id: "OTP-EG-01100" },
    { tree_type: "Fig", planted_at: "2026-06-10", growth_stage: "sapling", growth_coins: 10, coordinate_lat: "31.0409", coordinate_lng: "31.3785", charity_partner: "Greening Egypt Initiative", certificate_id: "GEI-EG-01200" },
  ];

  await run("DELETE FROM planted_trees WHERE user_id = ?", [userId]);
  for (const t of TREES) {
    await run(
      `INSERT INTO planted_trees (user_id, tree_type, planted_at, growth_stage, growth_coins, coordinate_lat, coordinate_lng, charity_partner, certificate_id) VALUES (?,?,?,?,?,?,?,?,?)`,
      [userId, t.tree_type, t.planted_at, t.growth_stage, t.growth_coins, t.coordinate_lat, t.coordinate_lng, t.charity_partner, t.certificate_id],
    );
  }
  console.log(`  ✓ ${TREES.length} trees inserted`);

  // ─── Scans ───────────────────────────────────────────────────────────────────
  const SCANS = [
    { carbon_kg: 4.2, created_at: "2026-06-30" },
    { carbon_kg: 2.8, created_at: "2026-06-29" },
    { carbon_kg: 3.5, created_at: "2026-06-28" },
    { carbon_kg: 1.2, created_at: "2026-06-27" },
    { carbon_kg: 5.1, created_at: "2026-06-26" },
    { carbon_kg: 2.3, created_at: "2026-06-25" },
    { carbon_kg: 0.9, created_at: "2026-06-24" },
    { carbon_kg: 3.8, created_at: "2026-06-23" },
    { carbon_kg: 1.7, created_at: "2026-06-22" },
    { carbon_kg: 2.5, created_at: "2026-06-21" },
    { carbon_kg: 4.0, created_at: "2026-06-20" },
    { carbon_kg: 1.5, created_at: "2026-06-19" },
    { carbon_kg: 3.2, created_at: "2026-06-18" },
    { carbon_kg: 0.7, created_at: "2026-06-17" },
    { carbon_kg: 2.9, created_at: "2026-06-16" },
    { carbon_kg: 1.1, created_at: "2026-06-15" },
    { carbon_kg: 4.5, created_at: "2026-06-14" },
    { carbon_kg: 1.8, created_at: "2026-06-13" },
    { carbon_kg: 3.0, created_at: "2026-06-12" },
    { carbon_kg: 2.0, created_at: "2026-06-11" },
  ];

  await run("DELETE FROM scans WHERE user_id = ?", [userId]);
  for (const s of SCANS) {
    await run("INSERT INTO scans (user_id, product_id, carbon_kg, created_at) VALUES (?,?,?,?)",
      [userId, null, s.carbon_kg, s.created_at]);
  }
  console.log(`  ✓ ${SCANS.length} scans inserted`);

  // ─── Planner logs ────────────────────────────────────────────────────────────
  const PLANNER = [
    { task_label: "Walked to work instead of driving", carbon_saved: 2.3, coins_earned: 23, level: "best", logged_at: "2026-06-30" },
    { task_label: "Used reusable water bottle all day", carbon_saved: 0.4, coins_earned: 4, level: "baseline", logged_at: "2026-06-29" },
    { task_label: "Ate vegan breakfast & lunch", carbon_saved: 3.1, coins_earned: 31, level: "best", logged_at: "2026-06-28" },
    { task_label: "Bought bulk goods at farmers market", carbon_saved: 1.8, coins_earned: 18, level: "best", logged_at: "2026-06-27" },
    { task_label: "Cycled to university (30 km round trip)", carbon_saved: 4.6, coins_earned: 46, level: "best", logged_at: "2026-06-26" },
    { task_label: "Composted kitchen scraps", carbon_saved: 1.2, coins_earned: 12, level: "moderate", logged_at: "2026-06-25" },
    { task_label: "Turned off AC for 4 hours", carbon_saved: 1.5, coins_earned: 15, level: "moderate", logged_at: "2026-06-24" },
    { task_label: "Repaired torn jeans instead of buying new", carbon_saved: 3.8, coins_earned: 38, level: "best", logged_at: "2026-06-23" },
    { task_label: "Took metro across the city", carbon_saved: 2.7, coins_earned: 27, level: "best", logged_at: "2026-06-22" },
    { task_label: "Installed energy-saving LED bulbs", carbon_saved: 0.9, coins_earned: 9, level: "moderate", logged_at: "2026-06-21" },
    { task_label: "Brought own containers for takeaway", carbon_saved: 0.5, coins_earned: 5, level: "baseline", logged_at: "2026-06-20" },
    { task_label: "Collected rainwater for plants", carbon_saved: 0.3, coins_earned: 3, level: "baseline", logged_at: "2026-06-19" },
    { task_label: "Started a mini herb garden on balcony", carbon_saved: 1.0, coins_earned: 10, level: "moderate", logged_at: "2026-06-18" },
    { task_label: "Donated old clothes instead of trashing", carbon_saved: 5.2, coins_earned: 52, level: "best", logged_at: "2026-06-17" },
    { task_label: "Reduced shower by 3 minutes", carbon_saved: 0.2, coins_earned: 2, level: "baseline", logged_at: "2026-06-16" },
  ];

  await run("DELETE FROM planner_logs WHERE user_id = ?", [userId]);
  for (const p of PLANNER) {
    await run("INSERT INTO planner_logs (user_id, task_label, carbon_saved, coins_earned, level, logged_at) VALUES (?,?,?,?,?,?)",
      [userId, p.task_label, p.carbon_saved, p.coins_earned, p.level, p.logged_at]);
  }
  console.log(`  ✓ ${PLANNER.length} planner logs inserted`);

  // ─── Streak log (35 days) ────────────────────────────────────────────────────
  await run("DELETE FROM user_streaks WHERE user_id = ?", [userId]);
  for (let i = 0; i < 35; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    try {
      await run("INSERT OR IGNORE INTO user_streaks (user_id, log_date, coins_earned) VALUES (?,?,?)",
        [userId, dateStr, 5]);
    } catch (_) {}
  }
  console.log("  ✓ 35-day streak log inserted");

  // ─── Challenges ──────────────────────────────────────────────────────────────
  const CHALLENGE_DEFS = [
    { week_number: 22, name: "Plastic-Free July", description: "Avoid single-use plastic for a full week.", target: 7, reward_coins: 60 },
    { week_number: 21, name: "Public Transport Champion", description: "Use public transport every day this week.", target: 7, reward_coins: 50 },
    { week_number: 20, name: "Zero Food Waste", description: "Track and eliminate food waste for 7 days.", target: 7, reward_coins: 55 },
    { week_number: 19, name: "Plant-Based Power", description: "Eat fully plant-based meals all week.", target: 7, reward_coins: 70 },
    { week_number: 18, name: "Energy Saver", description: "Reduce electricity usage by 20% compared to last week.", target: 5, reward_coins: 45 },
    { week_number: 17, name: "Water Conservation Week", description: "Cut shower time and fix leaks to save water.", target: 5, reward_coins: 40 },
  ];

  const challengeIds = [];
  for (const ch of CHALLENGE_DEFS) {
    const existing = await get("SELECT id FROM challenges WHERE week_number = ?", [ch.week_number]);
    if (existing) {
      challengeIds.push(existing.id);
    } else {
      const res = await run("INSERT INTO challenges (week_number, name, description, target, reward_coins) VALUES (?,?,?,?,?)",
        [ch.week_number, ch.name, ch.description, ch.target, ch.reward_coins]);
      challengeIds.push(res.lastID);
    }
  }

  await run("DELETE FROM user_challenges WHERE user_id = ?", [userId]);
  for (const cid of challengeIds) {
    await run("INSERT OR IGNORE INTO user_challenges (user_id, challenge_id, completed, completed_at) VALUES (?,?,?,?)",
      [userId, cid, 1, today]);
  }
  console.log(`  ✓ ${challengeIds.length} challenges completed`);

  // ─── Upgrades ────────────────────────────────────────────────────────────────
  const UPGRADES = ["fertiliser", "rain", "solar", "rare_seed"];
  await run("DELETE FROM user_upgrades WHERE user_id = ?", [userId]);
  for (const uid of UPGRADES) {
    await run("INSERT OR IGNORE INTO user_upgrades (user_id, upgrade_id) VALUES (?,?)",
      [userId, uid]);
  }
  console.log(`  ✓ ${UPGRADES.length} upgrades purchased`);

  // ─── Subscriptions ──────────────────────────────────────────────────────────
  await run("DELETE FROM user_subscriptions WHERE user_id = ?", [userId]);
  await run("INSERT INTO user_subscriptions (user_id, plan) VALUES (?,?)", [userId, "premium"]);

  console.log(`
✅  Seed complete!

   Login credentials
   ─────────────────────────────────
   Email    : bosh@ecoscan.com
   Password : bosh13
   ─────────────────────────────────
   Trees    : ${TREES.length}  (6 mature · 4 young · 2 sapling)
   Streak   : 35 days
   Eco Coins: 850
   Scans    : ${SCANS.length}
   Planner  : ${PLANNER.length} tasks
   Challenges: ${challengeIds.length} completed
   Upgrades : ${UPGRADES.length} active
   Plan     : Premium
  `);

  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
