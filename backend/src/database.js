const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, '../database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.serialize(() => {
    // 1. Create Products Table
    db.run(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        barcode TEXT UNIQUE,
        category TEXT NOT NULL,
        co2_value REAL NOT NULL,
        score_tier TEXT NOT NULL,
        alternatives TEXT
      )
    `);

    // 2. Create Users Table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE,
        daily_streak INTEGER DEFAULT 0,
        last_scan_date TEXT,
        coins INTEGER DEFAULT 0,
        farm_saplings INTEGER DEFAULT 0
      )
    `);

    // 3. Create Farm Trees Table
    db.run(`
      CREATE TABLE IF NOT EXISTS farm_trees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        month_earned TEXT,
        planted_lat REAL,
        planted_lng REAL,
        certificate_id TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    // Seed mock data if empty
    checkAndSeed();
  });
}

function checkAndSeed() {
  db.get('SELECT COUNT(*) as count FROM products', [], (err, row) => {
    if (err) {
      console.error('Error checking product count:', err.message);
      return;
    }

    if (row.count === 0) {
      console.log('Seeding initial products data...');
      seedProducts();
    }
  });

  db.get('SELECT COUNT(*) as count FROM users', [], (err, row) => {
    if (err) {
      console.error('Error checking user count:', err.message);
      return;
    }

    if (row.count === 0) {
      console.log('Seeding initial demo user...');
      seedDemoUser();
    }
  });
}

function seedProducts() {
  const products = [
    // --- FOOD: MEAT & PROTEIN (High CO2) ---
    { name: 'Ribeye Beef Steak', barcode: '011122233301', category: 'Food', co2_value: 27.0, score_tier: 'C', alternatives: JSON.stringify(['Lentils', 'Organic Tofu', 'Impossible Burger']) },
    { name: 'Ground Beef', barcode: '011122233302', category: 'Food', co2_value: 26.5, score_tier: 'C', alternatives: JSON.stringify(['Organic Tofu', 'Lentils', 'Impossible Burger']) },
    { name: 'Lamb Chops', barcode: '011122233303', category: 'Food', co2_value: 39.2, score_tier: 'C', alternatives: JSON.stringify(['Grilled Chicken Breast', 'Organic Tofu']) },
    { name: 'Pork Chops', barcode: '011122233304', category: 'Food', co2_value: 12.1, score_tier: 'C', alternatives: JSON.stringify(['Grilled Chicken Breast', 'Organic Tofu']) },
    { name: 'Bacon', barcode: '011122233305', category: 'Food', co2_value: 11.5, score_tier: 'C', alternatives: JSON.stringify(['Turkey Bacon', 'Plant-based Bacon']) },
    
    // --- FOOD: POULTRY & SEAFOOD (Medium CO2) ---
    { name: 'Chicken Breast', barcode: '011122233306', category: 'Food', co2_value: 6.9, score_tier: 'B', alternatives: JSON.stringify(['Organic Tofu', 'Lentils']) },
    { name: 'Turkey Breast', barcode: '011122233307', category: 'Food', co2_value: 6.1, score_tier: 'B', alternatives: JSON.stringify(['Organic Tofu', 'Lentils']) },
    { name: 'Fresh Salmon', barcode: '011122233308', category: 'Food', co2_value: 5.4, score_tier: 'B', alternatives: JSON.stringify(['Canned Sardines', 'Organic Tofu']) },
    { name: 'Canned Tuna', barcode: '011122233309', category: 'Food', co2_value: 3.1, score_tier: 'B', alternatives: JSON.stringify(['Organic Tofu', 'Lentils']) },
    
    // --- FOOD: DAIRY (Medium-High CO2) ---
    { name: 'Cheddar Cheese', barcode: '011122233310', category: 'Food', co2_value: 13.5, score_tier: 'C', alternatives: JSON.stringify(['Oat-based Cheese', 'Cashew Cheese']) },
    { name: 'Whole Cow Milk', barcode: '011122233311', category: 'Food', co2_value: 3.2, score_tier: 'B', alternatives: JSON.stringify(['Oat Milk', 'Almond Milk', 'Soy Milk']) },
    { name: 'Greek Yogurt', barcode: '011122233312', category: 'Food', co2_value: 4.8, score_tier: 'B', alternatives: JSON.stringify(['Coconut Yogurt', 'Oat Yogurt']) },
    { name: 'Salted Butter', barcode: '011122233313', category: 'Food', co2_value: 11.0, score_tier: 'C', alternatives: JSON.stringify(['Plant-based Butter', 'Olive Oil']) },

    // --- FOOD: VEGETABLE & GRAINS (Low CO2) ---
    { name: 'Oat Milk', barcode: '011122233314', category: 'Food', co2_value: 0.9, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'Almond Milk', barcode: '011122233315', category: 'Food', co2_value: 0.7, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'Organic Tofu', barcode: '011122233316', category: 'Food', co2_value: 1.0, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'Lentils', barcode: '011122233317', category: 'Food', co2_value: 0.9, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'Brown Rice', barcode: '011122233318', category: 'Food', co2_value: 1.2, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'White Potatoes', barcode: '011122233319', category: 'Food', co2_value: 0.5, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'Organic Apples', barcode: '011122233320', category: 'Food', co2_value: 0.4, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'Avocados', barcode: '011122233321', category: 'Food', co2_value: 1.3, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'Fresh Tomatoes', barcode: '011122233322', category: 'Food', co2_value: 0.8, score_tier: 'A', alternatives: JSON.stringify([]) },
    { name: 'Impossible Burger', barcode: '011122233323', category: 'Food', co2_value: 3.5, score_tier: 'B', alternatives: JSON.stringify(['Organic Tofu', 'Lentils']) },

    // --- OTHER DRINKS & SNACKS ---
    { name: 'Dark Chocolate Bar', barcode: '011122233324', category: 'Food', co2_value: 19.0, score_tier: 'C', alternatives: JSON.stringify(['Local Organic Dates', 'Dried Figs']) },
    { name: 'Arabica Coffee Beans', barcode: '011122233325', category: 'Food', co2_value: 10.1, score_tier: 'C', alternatives: JSON.stringify(['Local Herbal Tea', 'Chicory Coffee']) },
    { name: 'Organic Green Tea', barcode: '011122233326', category: 'Food', co2_value: 1.1, score_tier: 'A', alternatives: JSON.stringify([]) },

    // --- HOUSEHOLD & ELECTRONICS ---
    { name: 'Generic Smartphone', barcode: '011122233327', category: 'Electronics', co2_value: 80.0, score_tier: 'C', alternatives: JSON.stringify(['Refurbished Smartphone']) },
    { name: 'Refurbished Smartphone', barcode: '011122233328', category: 'Electronics', co2_value: 15.0, score_tier: 'B', alternatives: JSON.stringify([]) },
    { name: 'Cotton T-Shirt', barcode: '011122233329', category: 'Clothing', co2_value: 8.5, score_tier: 'C', alternatives: JSON.stringify(['Organic Linen T-Shirt', 'Recycled Cotton T-Shirt']) },
    { name: 'Recycled Cotton T-Shirt', barcode: '011122233330', category: 'Clothing', co2_value: 2.1, score_tier: 'B', alternatives: JSON.stringify([]) }
  ];

  // Dynamically add up to 200 items by duplicating with subtle name differences or category variations to satisfy the ~200 items goal
  // Let's generate a loop to expand the dataset to ~200 items.
  const categories = ['Food', 'Drink', 'Household', 'Clothing', 'Electronics'];
  const prefixes = ['Organic', 'Eco-friendly', 'Premium', 'Local', 'Imported', 'Budget', 'Natural', 'Artisanal', 'Farm-fresh', 'Bulk'];
  const baselineFoods = [
    { name: 'Rice', co2: 1.6, tier: 'B', alt: 'Quinoa' },
    { name: 'Oats', co2: 0.6, tier: 'A', alt: '' },
    { name: 'Flour', co2: 0.7, tier: 'A', alt: '' },
    { name: 'Sugar', co2: 3.0, tier: 'B', alt: 'Honey' },
    { name: 'Honey', co2: 1.0, tier: 'A', alt: '' },
    { name: 'Olive Oil', co2: 4.5, tier: 'B', alt: '' },
    { name: 'Coconut Oil', co2: 6.8, tier: 'B', alt: 'Olive Oil' },
    { name: 'Sunflower Oil', co2: 3.5, tier: 'B', alt: 'Olive Oil' },
    { name: 'Pasta', co2: 1.1, tier: 'A', alt: '' },
    { name: 'Quinoa', co2: 1.3, tier: 'A', alt: '' },
    { name: 'Eggs', co2: 4.8, tier: 'B', alt: 'Tofu' },
    { name: 'Spinach', co2: 0.3, tier: 'A', alt: '' },
    { name: 'Broccoli', co2: 0.4, tier: 'A', alt: '' },
    { name: 'Carrots', co2: 0.2, tier: 'A', alt: '' },
    { name: 'Onions', co2: 0.4, tier: 'A', alt: '' },
    { name: 'Garlic', co2: 0.4, tier: 'A', alt: '' },
    { name: 'Bananas', co2: 0.8, tier: 'A', alt: '' },
    { name: 'Oranges', co2: 0.5, tier: 'A', alt: '' },
    { name: 'Strawberries', co2: 1.2, tier: 'A', alt: '' },
    { name: 'Blueberries', co2: 1.5, tier: 'B', alt: '' },
    { name: 'Yogurt', co2: 2.2, tier: 'B', alt: 'Cashew Yogurt' },
    { name: 'Ice Cream', co2: 6.4, tier: 'B', alt: 'Vegan Ice Cream' },
    { name: 'Peanut Butter', co2: 1.9, tier: 'B', alt: '' },
    { name: 'Cashew Butter', co2: 3.1, tier: 'B', alt: '' }
  ];

  let barcodeCounter = 999900000000;
  
  // Add generated food items
  prefixes.forEach((prefix) => {
    baselineFoods.forEach((food) => {
      const name = `${prefix} ${food.name}`;
      const barcode = String(++barcodeCounter);
      // Alter co2 value slightly to represent prefix
      let co2 = food.co2;
      if (prefix === 'Organic' || prefix === 'Local') co2 *= 0.8;
      if (prefix === 'Imported') co2 *= 1.4;
      co2 = parseFloat(co2.toFixed(2));
      
      let tier = 'A';
      if (co2 >= 1.5 && co2 <= 7.0) tier = 'B';
      if (co2 > 7.0) tier = 'C';

      products.push({
        name,
        barcode,
        category: 'Food',
        co2_value: co2,
        score_tier: tier,
        alternatives: food.alt ? JSON.stringify([`${prefix} ${food.alt}`]) : JSON.stringify([])
      });
    });
  });

  const stmt = db.prepare('INSERT OR IGNORE INTO products (name, barcode, category, co2_value, score_tier, alternatives) VALUES (?, ?, ?, ?, ?, ?)');
  
  products.forEach((p) => {
    stmt.run(p.name, p.barcode, p.category, p.co2_value, p.score_tier, p.alternatives);
  });
  
  stmt.finalize(() => {
    console.log(`Successfully seeded ${products.length} products into database.`);
  });
}

function seedDemoUser() {
  db.run(
    `INSERT INTO users (name, email, daily_streak, last_scan_date, coins, farm_saplings)
     VALUES (?, ?, ?, ?, ?, ?)`,
    ['Eco Warrior', 'demo@ecoscan.org', 5, new Date().toISOString().split('T')[0], 120, 2],
    (err) => {
      if (err) {
        console.error('Error seeding demo user:', err.message);
      } else {
        console.log('Seeded demo user successfully.');
      }
    }
  );
}

module.exports = db;
