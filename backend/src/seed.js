const { run, get, all, init } = require('./db');

async function seed() {
  await init();

  // Insert demo user if not exists
  const user = await get('SELECT * FROM users WHERE id = 1');
  if (!user) {
    await run('INSERT INTO users (id, name, streak, eco_coins) VALUES (1, ?, 0, 0)', ['Demo User']);
  }

  // Seed products with 200 mock items if table is empty
  const existing = await get('SELECT COUNT(1) as c FROM products');
  if (existing && existing.c > 0) {
    console.log('Products already seeded.');
  } else {
    console.log('Seeding 200 mock products...');
    const categories = ['meat', 'vegetable', 'dairy', 'grain', 'legume', 'snack'];
    for (let i = 1; i <= 200; i++) {
      const name = `${categories[i % categories.length]} product ${i}`;
      const carbon = parseFloat((Math.random() * 10 + (i % 5)).toFixed(2));
      const barcode = `0000${100000 + i}`;
      await run('INSERT INTO products (barcode, name, carbon_kg) VALUES (?, ?, ?)', [barcode, name, carbon]);
    }
    console.log('Products seeded.');
  }

  // Seed demo scan history (14 days) for demo user
  const existingScans = await get('SELECT COUNT(1) as c FROM scans WHERE user_id = 1');
  if (existingScans && existingScans.c === 0) {
    console.log('Seeding 14 days of demo scan history...');
    for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
      const date = new Date();
      date.setDate(date.getDate() - dayOffset);
      const isoDate = date.toISOString();
      
      // 1-3 scans per day
      const scansToday = Math.floor(Math.random() * 3) + 1;
      for (let scan = 0; scan < scansToday; scan++) {
        const productId = Math.floor(Math.random() * 200) + 1;
        const product = await get('SELECT carbon_kg FROM products WHERE id = ?', [productId]);
        const carbon = product?.carbon_kg || 2.5;
        
        await run('INSERT INTO scans (user_id, product_id, carbon_kg, created_at) VALUES (?, ?, ?, ?)', 
          [1, productId, carbon, isoDate]);
      }
    }
    console.log('Demo scan history seeded.');
    
    // Update user streak and eco coins
    const totalEcoCoins = Math.floor(Math.random() * 200) + 100;
    const streak = Math.floor(Math.random() * 10) + 1;
    await run('UPDATE users SET eco_coins = ?, streak = ?, last_scan_date = ? WHERE id = 1', 
      [totalEcoCoins, streak, new Date().toISOString().slice(0, 10)]);
  }

  // Seed demo trees for user ID 1 if table is empty
  const existingTrees = await get('SELECT COUNT(1) as c FROM planted_trees WHERE user_id = 1');
  if (existingTrees && existingTrees.c === 0) {
    console.log('Seeding demo trees for user 1...');
    const treeTypes = ['Acacia Tree', 'Olive Tree', 'Pomegranate Tree'];
    const charities = ['Green Future Egypt', 'Sinai Reforestation', 'Nile Delta Greening'];
    const latBase = 30.0444; // Cairo area
    const lngBase = 31.2357;

    for (let i = 0; i < 3; i++) {
      const type = treeTypes[i];
      const charity = charities[i];
      const lat = (latBase + (Math.random() * 0.1 - 0.05)).toFixed(4);
      const lng = (lngBase + (Math.random() * 0.1 - 0.05)).toFixed(4);
      const growthCoins = i === 0 ? 120 : i === 1 ? 75 : 30; // mature, young, sapling
      const growthStage = growthCoins >= 120 ? 'mature' : growthCoins >= 60 ? 'young' : 'sapling';
      const certId = `CERT-1-SEED-00${i + 1}`;
      
      const date = new Date();
      date.setMonth(date.getMonth() - (i + 1));
      const plantedAt = date.toISOString().slice(0, 10);

      await run(
        `INSERT INTO planted_trees (user_id, tree_type, growth_coins, growth_stage, coordinate_lat, coordinate_lng, charity_partner, certificate_id, planted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [1, type, growthCoins, growthStage, lat, lng, charity, certId, plantedAt]
      );
    }
    console.log('Demo trees seeded.');
  }

  // Ensure the ten global challenge rows exist even when the table already has a few entries.
  const challengeColumns = await all('PRAGMA table_info(challenges)');
  const hasWeekNumber = challengeColumns.some(column => column.name === 'week_number');
  const hasSlug = challengeColumns.some(column => column.name === 'slug');

  const existingChallenges = hasSlug 
    ? await all('SELECT slug, name FROM challenges')
    : await all('SELECT name FROM challenges');
  const existingSlugSet = new Set(existingChallenges.map(row => row.slug).filter(Boolean));
  const existingNameSet = new Set(existingChallenges.map(row => row.name));

  const challengeDefs = [
    ['plastic-free-week', 'Plastic-Free Week', 'Scan 5 plastic-free items', 5, 50],
    ['local-hero', 'Local Hero', 'Scan 7 local Egyptian products', 7, 75],
    ['vegan-victory', 'Vegan Victory', 'Scan 10 plant-based items', 10, 100],
    ['refill-first', 'Refill First', 'Scan 6 reusable-container products', 6, 60],
    ['food-waste-fighter', 'Food Waste Fighter', 'Scan 5 rescued or low-waste items', 5, 55],
    ['transit-saver', 'Transit Saver', 'Scan 8 lower-carbon transport or delivery choices', 8, 70],
    ['water-wise', 'Water Wise', 'Scan 6 water-efficient household items', 6, 65],
    ['compost-hero', 'Compost Hero', 'Scan 7 compostable or organic items', 7, 80],
    ['repair-before-replace', 'Repair Before Replace', 'Scan 5 repairable or durable products', 5, 75],
    ['swap-and-share', 'Swap & Share', 'Scan 9 second-hand or shared-use alternatives', 9, 90]
  ];

  if (hasWeekNumber) {
    const baseWeek = Math.floor((Date.now() / (1000 * 60 * 60 * 24)) / 7);

    for (let index = 0; index < challengeDefs.length; index++) {
      const [slug, name, description, target, rewardCoins] = challengeDefs[index];
      if (existingNameSet.has(name)) continue;

      await run(
        'INSERT INTO challenges (week_number, name, description, target, reward_coins, active) VALUES (?, ?, ?, ?, ?, ?)',
        [baseWeek + index, name, description, target, rewardCoins, 1]
      );
    }
  } else {
    for (let index = 0; index < challengeDefs.length; index++) {
      const [slug, name, description, target, rewardCoins] = challengeDefs[index];
      if (existingSlugSet.has(slug)) continue;

      const startDate = new Date();
      startDate.setDate(startDate.getDate() + (index * 7));
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 7);

      await run(
        'INSERT INTO challenges (slug, name, description, target, reward_coins, start_date, end_date, active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          slug,
          name,
          description,
          target,
          rewardCoins,
          startDate.toISOString().slice(0, 10),
          index === 0 ? endDate.toISOString().slice(0, 10) : null,
          1,
          index + 1
        ]
      );
    }
  }

  // Seed Groq API keys
  console.log('Seeding Groq API keys...');
  const visionKeys = [
    { key: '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', provider: 'groq', model: 'llama-3.2-11b-vision-preview' },
    { key: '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', provider: 'groq', model: 'llama-3.2-11b-vision-preview' },
    { key: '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', provider: 'groq', model: 'llama-3.2-11b-vision-preview' },
    { key: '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', provider: 'groq', model: 'llama-3.2-11b-vision-preview' },
    { key: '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', provider: 'groq', model: 'llama-3.2-11b-vision-preview' }
  ];

  const reasoningKeys = [
    { key: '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', provider: 'groq', model: 'llama-3.3-70b-versatile' },
    { key: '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', provider: 'groq', model: 'llama-3.3-70b-versatile' },
    { key: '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', provider: 'groq', model: 'llama-3.3-70b-versatile' },
    { key: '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', provider: 'groq', model: 'llama-3.3-70b-versatile' }
  ];

  for (const item of visionKeys) {
    const existing = await get('SELECT 1 FROM vision_apis WHERE api_key = ?', [item.key]);
    if (!existing) {
      await run('INSERT INTO vision_apis (api_key, provider, model_name) VALUES (?, ?, ?)', [item.key, item.provider, item.model]);
    }
  }

  for (const item of reasoningKeys) {
    const existing = await get('SELECT 1 FROM reasoning_apis WHERE api_key = ?', [item.key]);
    if (!existing) {
      await run('INSERT INTO reasoning_apis (api_key, provider, model_name) VALUES (?, ?, ?)', [item.key, item.provider, item.model]);
    }
  }

  console.log('Seeding complete.');
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
