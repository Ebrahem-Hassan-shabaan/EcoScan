const express = require('express');
const router = express.Router();
const { all, get, run } = require('../db');

async function generateUniqueInviteCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  while (true) {
    let code = 'ECO-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const existing = await get('SELECT id FROM squads WHERE invite_code = ?', [code]);
    if (!existing) return code;
  }
}

// POST /api/squads/create
router.post('/create', async (req, res) => {
  try {
    const { name, userId = 1 } = req.body || {};
    if (!name) {
      return res.status(400).json({ error: 'squad_name_required' });
    }

    const existingSquad = await get('SELECT id FROM squads WHERE name = ?', [name]);
    if (existingSquad) {
      return res.status(400).json({ error: 'squad_name_taken' });
    }

    const inviteCode = await generateUniqueInviteCode();
    const result = await run('INSERT INTO squads (name, invite_code) VALUES (?, ?)', [name, inviteCode]);
    const squadId = result.lastID;

    await run('INSERT INTO squad_members (squad_id, user_id) VALUES (?, ?)', [squadId, userId]);

    // Retrieve full squad details with members list for client
    const members = await all(
      `SELECT u.id, u.name, sm.points as eco_coins, u.streak 
       FROM squad_members sm
       JOIN users u ON sm.user_id = u.id
       WHERE sm.squad_id = ?
       ORDER BY sm.points DESC`,
      [squadId]
    );

    res.json({
      success: true,
      squad: {
        id: squadId,
        name,
        invite_code: inviteCode,
        members
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'squad_creation_failed' });
  }
});

// POST /api/squads/join
router.post('/join', async (req, res) => {
  try {
    const { inviteCode, userId = 1 } = req.body || {};
    if (!inviteCode) {
      return res.status(400).json({ error: 'invite_code_required' });
    }

    const squad = await get('SELECT * FROM squads WHERE invite_code = ?', [inviteCode.toUpperCase()]);
    if (!squad) {
      return res.status(404).json({ error: 'squad_not_found' });
    }

    const alreadyMember = await get('SELECT id FROM squad_members WHERE squad_id = ? AND user_id = ?', [squad.id, userId]);
    if (alreadyMember) {
      return res.status(400).json({ error: 'user_already_in_squad' });
    }

    await run('INSERT INTO squad_members (squad_id, user_id) VALUES (?, ?)', [squad.id, userId]);

    res.json({
      success: true,
      squad: {
        id: squad.id,
        name: squad.name,
        invite_code: squad.invite_code
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'squad_join_failed' });
  }
});

// GET /api/squads/my-squad
router.get('/my-squad', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId || '1', 10);
    const memberships = await all('SELECT squad_id FROM squad_members WHERE user_id = ?', [userId]);

    if (!memberships || memberships.length === 0) {
      return res.json({ squads: [] });
    }

    const squads = await Promise.all(
      memberships.map(async (m) => {
        const squad = await get('SELECT * FROM squads WHERE id = ?', [m.squad_id]);
        if (!squad) return null;
        
        const members = await all(
          `SELECT u.id, u.name, sm.points as eco_coins, u.streak 
           FROM squad_members sm
           JOIN users u ON sm.user_id = u.id
           WHERE sm.squad_id = ?
           ORDER BY sm.points DESC`,
          [squad.id]
        );
        return {
          id: squad.id,
          name: squad.name,
          invite_code: squad.invite_code,
          members
        };
      })
    );

    res.json({
      squads: squads.filter(Boolean)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'get_my_squad_failed' });
  }
});

// POST /api/squads/leave
router.post('/leave', async (req, res) => {
  try {
    const { userId = 1, squadId } = req.body || {};
    if (!squadId) {
      return res.status(400).json({ error: 'squad_id_required' });
    }

    await run('DELETE FROM squad_members WHERE squad_id = ? AND user_id = ?', [squadId, userId]);

    // Cleanup: delete the squad if there are no members left in it
    const remaining = await get('SELECT COUNT(1) as count FROM squad_members WHERE squad_id = ?', [squadId]);
    if (remaining && remaining.count === 0) {
      await run('DELETE FROM squads WHERE id = ?', [squadId]);
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'leave_squad_failed' });
  }
});

// POST /api/squads/add-member
router.post('/add-member', async (req, res) => {
  try {
    const { squadId, username } = req.body || {};
    if (!squadId || !username) {
      return res.status(400).json({ error: 'squad_id_and_username_required' });
    }

    const user = await get('SELECT id, name FROM users WHERE LOWER(name) = ?', [username.trim().toLowerCase()]);
    if (!user) {
      return res.status(404).json({ error: 'user_not_found' });
    }

    const alreadyMember = await get('SELECT id FROM squad_members WHERE squad_id = ? AND user_id = ?', [squadId, user.id]);
    if (alreadyMember) {
      return res.status(400).json({ error: 'user_already_in_squad' });
    }

    await run('INSERT INTO squad_members (squad_id, user_id) VALUES (?, ?)', [squadId, user.id]);

    res.json({
      success: true,
      added_user: {
        id: user.id,
        name: user.name
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'add_member_failed' });
  }
});

// GET /api/squads/leaderboard
// Returns top users by eco_coins for the week
router.get('/leaderboard', async (req, res) => {
  try {
    const users = await all(
      'SELECT id, name, eco_coins, streak FROM users ORDER BY eco_coins DESC LIMIT 20'
    );

    // Enrich with scans this week
    const leaderboard = await Promise.all(
      users.map(async (user) => {
        const weekScans = await get(
          `SELECT COUNT(1) as count FROM scans WHERE user_id = ? 
           AND created_at > datetime('now', '-7 days')`,
          [user.id]
        );
        return {
          rank: users.indexOf(user) + 1,
          user_id: user.id,
          name: user.name,
          eco_coins: user.eco_coins,
          streak: user.streak,
          scans_this_week: weekScans?.count || 0
        };
      })
    );

    res.json({ leaderboard });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'leaderboard_error' });
  }
});

module.exports = router;
