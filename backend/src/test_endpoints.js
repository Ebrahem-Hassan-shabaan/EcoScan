const http = require('http');

const BASE = 'http://localhost:4000';
let passed = 0; let failed = 0;

function req(method, path, body) {
  return new Promise((resolve) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost', port: 4000,
      path, method,
      headers: { 'Content-Type': 'application/json', ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}) }
    };
    const r = http.request(options, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => resolve({ status: res.statusCode, body: (() => { try { return JSON.parse(data); } catch { return data; } })() }));
    });
    r.on('error', () => resolve({ status: 0, body: null }));
    if (payload) r.write(payload);
    r.end();
  });
}

async function test(label, method, path, body, expectStatus = 200, check) {
  const { status, body: res } = await req(method, path, body);
  const ok = status === expectStatus && (!check || check(res));
  if (ok) { console.log(`  ✅ ${label}`); passed++; }
  else { console.log(`  ❌ ${label} (status: ${status})`); failed++; }
}

async function run() {
  console.log('\n🧪 EcoScan API Test Suite\n');

  // ─── Health ──────────────────────────────────────────────────────────────
  console.log('📡 Health Checks');
  await test('GET /', 'GET', '/', null, 200);
  await test('GET /health', 'GET', '/health', null, 200);

  // ─── Auth ─────────────────────────────────────────────────────────────────
  console.log('\n🔐 Auth Endpoints');
  const email = `test_${Date.now()}@ecoscan.test`;
  let authToken = null;

  const signup = await req('POST', '/api/auth/signup', { name: 'Test User', email, password: 'testpass123' });
  if (signup.status === 201 && signup.body?.token) {
    console.log(`  ✅ POST /api/auth/signup`); passed++;
    authToken = signup.body.token;
  } else { console.log(`  ❌ POST /api/auth/signup (status: ${signup.status})`); failed++; }

  await test('POST /api/auth/login', 'POST', '/api/auth/login', { email, password: 'testpass123' }, 200, r => !!r?.token);
  await test('POST /api/auth/login (wrong pass)', 'POST', '/api/auth/login', { email, password: 'wrongpass' }, 400);
  await test('POST /api/auth/forgot-password', 'POST', '/api/auth/forgot-password', { email }, 200);

  // ─── User ─────────────────────────────────────────────────────────────────
  console.log('\n👤 User Endpoints');
  await test('GET /api/user/streak', 'GET', '/api/user/streak?userId=1', null, 200, r => !!r?.user);
  await test('POST /api/user/scan-success', 'POST', '/api/user/scan-success', { userId: 1, carbon_kg: 2.5 }, 200);

  // ─── Search ───────────────────────────────────────────────────────────────
  console.log('\n🔍 Search Endpoints');
  await test('GET /api/search?q=chicken', 'GET', '/api/search?q=chicken', null, 200, r => Array.isArray(r?.results));
  await test('GET /api/search?q=ab (too short)', 'GET', '/api/search?q=ab', null, 400);

  // ─── Scan ─────────────────────────────────────────────────────────────────
  console.log('\n📸 Scan Endpoints');
  await test('POST /api/scan (barcode)', 'POST', '/api/scan', { barcode: '011122233306' }, 200, r => !!r?.carbon_kg);
  await test('POST /api/scan (product_name)', 'POST', '/api/scan', { product_name: 'Chicken' }, 200, r => !!r?.tier);

  // ─── Farm ─────────────────────────────────────────────────────────────────
  console.log('\n🌲 Farm Endpoints');
  await test('GET /api/farm/state', 'GET', '/api/farm/state?userId=1', null, 200);

  // ─── Planner ──────────────────────────────────────────────────────────────
  console.log('\n📅 Planner Endpoints');
  await test('POST /api/planner/generate', 'POST', '/api/planner/generate', { userId: 1, activityType: 'shopping', details: 'Going to Carrefour' }, 200, r => !!r?.plan);

  // ─── Coach ────────────────────────────────────────────────────────────────
  console.log('\n🤖 Coach Endpoints');
  await test('GET /api/coach/recommendations', 'GET', '/api/coach/recommendations?userId=1', null, 200);

  // ─── Challenge ────────────────────────────────────────────────────────────
  console.log('\n🎯 Challenge Endpoints');
  await test('GET /api/challenge/current', 'GET', '/api/challenge/current', null, 200);

  // ─── Leaderboard ──────────────────────────────────────────────────────────
  console.log('\n🏆 Leaderboard Endpoints');
  await test('GET /api/squads/leaderboard', 'GET', '/api/squads/leaderboard', null, 200);

  console.log(`\n📊 Results: ${passed} passed, ${failed} failed out of ${passed + failed} tests.\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run();
