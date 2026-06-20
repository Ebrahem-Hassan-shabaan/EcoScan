const PORT = process.env.PORT || 4000;
const BASE_URL = `http://localhost:${PORT}`;

async function runTests() {
  console.log('=== STARTING ECOSCAN API ENDPOINTS TEST ===');

  const tests = [
    { name: 'GET Root Status', url: '/', method: 'GET' },
    { name: 'GET Health Check', url: '/health', method: 'GET' },
    { name: 'GET User Streak (ID: 1)', url: '/api/user/streak?userId=1', method: 'GET' },
    { name: 'GET Farm State (ID: 1)', url: '/api/farm/state?userId=1', method: 'GET' },
    { name: 'GET Weekly Leaderboard', url: '/api/squads/leaderboard', method: 'GET' },
    { name: 'GET Current Challenge', url: '/api/challenge/current', method: 'GET' },
    { name: 'GET Eco Twin Recommendations (ID: 1)', url: '/api/coach/recommendations?userId=1', method: 'GET' },
    {
      name: 'POST Scan Item (Mock)',
      url: '/api/scan',
      method: 'POST',
      body: { product_name: 'Beef Steak', use_vision: false }
    },
    {
      name: 'POST Log Scan Success',
      url: '/api/user/scan-success',
      method: 'POST',
      body: { userId: 1, productId: 1 }
    },
    {
      name: 'POST Update Challenge Progress',
      url: '/api/challenge/progress',
      method: 'POST',
      body: { userId: 1, itemsCompleted: 3 }
    },
    {
      name: 'POST Redeem Donation (Platform Fee stub)',
      url: '/api/redemption/donate',
      method: 'POST',
      body: { userId: 1, donation_egp: 25 }
    }
  ];

  let passed = 0;

  for (const test of tests) {
    try {
      console.log(`\nTesting: [${test.method}] ${test.url} (${test.name})...`);
      const options = {
        method: test.method,
        headers: { 'Content-Type': 'application/json' }
      };
      if (test.body) {
        options.body = JSON.stringify(test.body);
      }

      const res = await fetch(`${BASE_URL}${test.url}`, options);
      const text = await res.text();
      let data = text;
      try {
        data = JSON.parse(text);
      } catch (e) {}

      if (res.ok) {
        console.log(`✅ Success (Status ${res.status})`);
        console.log(JSON.stringify(data, null, 2).slice(0, 300) + (text.length > 300 ? '...' : ''));
        passed++;
      } else {
        console.error(`❌ Failed (Status ${res.status})`);
        console.error(data);
      }
    } catch (err) {
      console.error(`💥 Request Error: ${err.message}`);
    }
  }

  console.log('\n=== TEST RUN SUMMARY ===');
  console.log(`${passed}/${tests.length} tests passed.`);
}

runTests();
