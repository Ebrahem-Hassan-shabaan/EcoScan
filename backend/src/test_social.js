const BASE = 'http://localhost:4000/api/social';

async function run() {
  console.log('🧪 Testing Social APIs...\n');
  
  // 1. Get friends (should be empty for user 1 initially)
  const f = await fetch(`${BASE}/friends?userId=1`);
  const fd = await f.json();
  console.log(f.ok ? '✅ GET /friends:' : '❌ GET /friends:', JSON.stringify(fd).slice(0, 80));
  
  // 2. Get notifications
  const n = await fetch(`${BASE}/notifications?userId=1`);
  const nd = await n.json();
  console.log(n.ok ? '✅ GET /notifications:' : '❌ GET /notifications:', JSON.stringify(nd).slice(0, 80));
  
  // 3. Search user
  const s = await fetch(`${BASE}/search?query=test&userId=1`);
  const sd = await s.json();
  console.log(s.ok ? '✅ GET /search:' : '❌ GET /search:', JSON.stringify(sd).slice(0, 80));
  
  // 4. Send friend request (ECO-1 → ECO-2)
  const r = await fetch(`${BASE}/friend-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 1, targetEcoId: 'ECO-2' })
  });
  const rd = await r.json();
  console.log(r.ok ? '✅ POST /friend-request:' : '⚠️  POST /friend-request:', JSON.stringify(rd).slice(0, 80));
  
  // 5. Get notifications for user 2 (should see the request)
  const n2 = await fetch(`${BASE}/notifications?userId=2`);
  const nd2 = await n2.json();
  console.log(n2.ok ? '✅ GET /notifications (user 2):' : '❌ GET /notifications (user 2):', JSON.stringify(nd2).slice(0, 100));
  
  console.log('\n🎉 Social API tests complete!');
}

run().catch(e => console.error('❌ Error:', e.message));
