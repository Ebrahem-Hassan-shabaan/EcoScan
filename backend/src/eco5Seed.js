/**
 * eco5Seed.js — Creates a test account with 1,000 eco coins
 * Run from backend/src/:  node eco5Seed.js
 */

const bcrypt = require("bcryptjs");
const { run, get, init } = require("./db");

async function seed() {
  console.log("🌱  Initialising DB…");
  await init();

  const passwordHash = bcrypt.hashSync("eco5pass", 10);
  const today = new Date().toISOString().split("T")[0];

  const existing = await get("SELECT id FROM users WHERE email = ?", [
    "eco5@ecoscan.dev",
  ]);

  let userId;
  if (existing) {
    await run(
      `UPDATE users SET name=?, password_hash=?, eco_coins=?, streak=?, last_scan_date=? WHERE id=?`,
      ["Eco5 Tester", passwordHash, 1000, 1, today, existing.id],
    );
    userId = existing.id;
    console.log(`  ✓ User updated  (id=${userId}, eco_coins=1000)`);
  } else {
    const res = await run(
      `INSERT INTO users (name, email, password_hash, eco_coins, streak, last_scan_date, email_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ["Eco5 Tester", "eco5@ecoscan.dev", passwordHash, 1000, 1, today, 1],
    );
    userId = res.lastID;
    console.log(`  ✓ User created  (id=${userId}, eco_coins=1000)`);
  }

  console.log(`\n✅ Done! Login with:`);
  console.log(`   Email:    eco5@ecoscan.dev`);
  console.log(`   Password: eco5pass`);
  console.log(`   Balance:  1,000 Eco Coins`);

  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
