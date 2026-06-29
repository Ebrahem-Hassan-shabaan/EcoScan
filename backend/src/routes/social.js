const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');

// ─── Helper: format Eco ID ─────────────────────────────────────────────────
const toEcoId = (id) => `ECO-${id}`;
const parseEcoId = (ecoId) => {
  if (!ecoId) return null;
  const m = String(ecoId).match(/^ECO-(\d+)$/i);
  return m ? parseInt(m[1]) : null;
};

// ─── GET /api/social/search ────────────────────────────────────────────────
// Search users by name or ECO-ID. Excludes self.
router.get('/search', async (req, res) => {
  try {
    const { query, userId } = req.query;
    if (!query || query.trim().length < 1) {
      return res.status(400).json({ error: 'Query is too short' });
    }
    const currentId = parseInt(userId) || 1;

    // Check if it's an Eco ID search
    const ecoNumericId = parseEcoId(query.trim());
    let users = [];
    if (ecoNumericId) {
      const u = await get(
        `SELECT id, name, email, eco_coins, streak FROM users WHERE id = ? AND id != ?`,
        [ecoNumericId, currentId]
      );
      users = u ? [u] : [];
    } else {
      users = await all(
        `SELECT id, name, email, eco_coins, streak FROM users WHERE name LIKE ? AND id != ? LIMIT 10`,
        [`%${query.trim()}%`, currentId]
      );
    }

    // Check friendship status for each result
    const enriched = await Promise.all(users.map(async (u) => {
      const existing = await get(
        `SELECT status FROM friendships WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
        [currentId, u.id, u.id, currentId]
      );
      return {
        id: u.id,
        eco_id: toEcoId(u.id),
        name: u.name,
        eco_coins: u.eco_coins,
        streak: u.streak,
        friendship_status: existing?.status || null
      };
    }));

    res.json({ users: enriched });
  } catch (err) {
    console.error('[Social Search]', err);
    res.status(500).json({ error: 'search_error' });
  }
});

// ─── GET /api/social/friends ───────────────────────────────────────────────
// Returns list of accepted friends for a user
router.get('/friends', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId) || 1;
    const friends = await all(
      `SELECT u.id, u.name, u.eco_coins, u.streak
       FROM friendships f
       JOIN users u ON (
         CASE WHEN f.user_id = ? THEN f.friend_id ELSE f.user_id END = u.id
       )
       WHERE (f.user_id = ? OR f.friend_id = ?) AND f.status = 'accepted'`,
      [userId, userId, userId]
    );
    res.json({
      friends: friends.map(f => ({ ...f, eco_id: toEcoId(f.id) })),
      count: friends.length
    });
  } catch (err) {
    console.error('[Social Friends]', err);
    res.status(500).json({ error: 'friends_error' });
  }
});

// ─── POST /api/social/friend-request ──────────────────────────────────────
// Send a friend request by Eco ID or user name
router.post('/friend-request', async (req, res) => {
  try {
    const { userId, targetEcoId } = req.body || {};
    if (!userId || !targetEcoId) {
      return res.status(400).json({ error: 'userId and targetEcoId are required' });
    }

    const targetNumericId = parseEcoId(targetEcoId);
    if (!targetNumericId) {
      return res.status(400).json({ error: 'Invalid Eco ID format. Use ECO-123' });
    }
    if (targetNumericId === parseInt(userId)) {
      return res.status(400).json({ error: 'Cannot send friend request to yourself' });
    }

    const targetUser = await get('SELECT id, name FROM users WHERE id = ?', [targetNumericId]);
    if (!targetUser) {
      return res.status(404).json({ error: 'user_not_found' });
    }

    const sender = await get('SELECT id, name FROM users WHERE id = ?', [userId]);

    // Check existing friendship/request
    const existing = await get(
      `SELECT * FROM friendships WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      [userId, targetNumericId, targetNumericId, userId]
    );
    if (existing) {
      return res.status(400).json({ error: 'request_already_exists', status: existing.status });
    }

    // Create friendship row
    await run(
      `INSERT INTO friendships (user_id, friend_id, status) VALUES (?, ?, 'pending')`,
      [userId, targetNumericId]
    );

    // Create notification for target user
    await run(
      `INSERT INTO notifications (user_id, sender_id, type, status, message)
       VALUES (?, ?, 'friend_request', 'unread', ?)`,
      [targetNumericId, userId, `${sender.name} sent you a friend request!`]
    );

    res.json({ success: true, message: `Friend request sent to ${targetUser.name}` });
  } catch (err) {
    console.error('[Social FriendRequest]', err);
    res.status(500).json({ error: 'friend_request_error' });
  }
});

// ─── POST /api/social/friend-respond ──────────────────────────────────────
// Accept or reject a friend request via notification ID
router.post('/friend-respond', async (req, res) => {
  try {
    const { userId, notificationId, action } = req.body || {};
    if (!userId || !notificationId || !action) {
      return res.status(400).json({ error: 'userId, notificationId, action required' });
    }
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'action must be accept or reject' });
    }

    const notif = await get(
      `SELECT * FROM notifications WHERE id = ? AND user_id = ? AND type = 'friend_request'`,
      [notificationId, userId]
    );
    if (!notif) return res.status(404).json({ error: 'notification_not_found' });

    const senderId = notif.sender_id;

    if (action === 'accept') {
      await run(
        `UPDATE friendships SET status = 'accepted' WHERE user_id = ? AND friend_id = ?`,
        [senderId, userId]
      );
      // Notify sender that request was accepted
      const accepter = await get('SELECT name FROM users WHERE id = ?', [userId]);
      await run(
        `INSERT INTO notifications (user_id, sender_id, type, status, message)
         VALUES (?, ?, 'friend_accepted', 'unread', ?)`,
        [senderId, userId, `${accepter.name} accepted your friend request! 🎉`]
      );
    } else {
      // Reject: delete the friendship row
      await run(
        `DELETE FROM friendships WHERE user_id = ? AND friend_id = ?`,
        [senderId, userId]
      );
    }

    // Mark notification as read
    await run(`UPDATE notifications SET status = 'read' WHERE id = ?`, [notificationId]);

    res.json({ success: true, action });
  } catch (err) {
    console.error('[Social FriendRespond]', err);
    res.status(500).json({ error: 'respond_error' });
  }
});

// ─── GET /api/social/notifications ────────────────────────────────────────
// Get all unread notifications for a user
router.get('/notifications', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId) || 1;
    const notifs = await all(
      `SELECT n.*, u.name as sender_name
       FROM notifications n
       JOIN users u ON n.sender_id = u.id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [userId]
    );
    const unreadCount = notifs.filter(n => n.status === 'unread').length;
    res.json({ notifications: notifs, unread_count: unreadCount });
  } catch (err) {
    console.error('[Social Notifications]', err);
    res.status(500).json({ error: 'notifications_error' });
  }
});

// ─── POST /api/social/mark-read ───────────────────────────────────────────
// Mark a specific notification as read
router.post('/mark-read', async (req, res) => {
  try {
    const { notificationId, userId } = req.body || {};
    await run(
      `UPDATE notifications SET status = 'read' WHERE id = ? AND user_id = ?`,
      [notificationId, userId]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'mark_read_error' });
  }
});

// ─── POST /api/social/squad-invite ────────────────────────────────────────
// Invite a friend to a specific Green Squad
router.post('/squad-invite', async (req, res) => {
  try {
    const { userId, friendId, squadId } = req.body || {};
    if (!userId || !friendId || !squadId) {
      return res.status(400).json({ error: 'userId, friendId and squadId are required' });
    }

    // Validate they are friends
    const friendship = await get(
      `SELECT * FROM friendships WHERE ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)) AND status = 'accepted'`,
      [userId, friendId, friendId, userId]
    );
    if (!friendship) {
      return res.status(400).json({ error: 'You can only invite your accepted friends' });
    }

    const squad = await get('SELECT * FROM squads WHERE id = ?', [squadId]);
    if (!squad) return res.status(404).json({ error: 'squad_not_found' });

    const sender = await get('SELECT name FROM users WHERE id = ?', [userId]);

    // Check already a member
    const alreadyMember = await get(
      `SELECT * FROM squad_members WHERE squad_id = ? AND user_id = ?`,
      [squadId, friendId]
    );
    if (alreadyMember) {
      return res.status(400).json({ error: 'User is already a member of this squad' });
    }

    // Create squad invite notification
    await run(
      `INSERT INTO notifications (user_id, sender_id, type, status, related_id, message)
       VALUES (?, ?, 'squad_invite', 'unread', ?, ?)`,
      [friendId, userId, squadId, `${sender.name} invited you to join "${squad.name}" squad! 🌿`]
    );

    res.json({ success: true, message: `Invitation sent to friend for squad "${squad.name}"` });
  } catch (err) {
    console.error('[Social SquadInvite]', err);
    res.status(500).json({ error: 'squad_invite_error' });
  }
});

// ─── POST /api/social/squad-respond ───────────────────────────────────────
// Accept or decline a squad invite notification
router.post('/squad-respond', async (req, res) => {
  try {
    const { userId, notificationId, action } = req.body || {};
    if (!userId || !notificationId || !action) {
      return res.status(400).json({ error: 'userId, notificationId, action required' });
    }

    const notif = await get(
      `SELECT * FROM notifications WHERE id = ? AND user_id = ? AND type = 'squad_invite'`,
      [notificationId, userId]
    );
    if (!notif) return res.status(404).json({ error: 'notification_not_found' });

    const squadId = notif.related_id;

    if (action === 'accept') {
      // Add user to squad
      await run(
        `INSERT OR IGNORE INTO squad_members (squad_id, user_id) VALUES (?, ?)`,
        [squadId, userId]
      );
      const squad = await get('SELECT name FROM squads WHERE id = ?', [squadId]);
      // Notify inviter
      const accepter = await get('SELECT name FROM users WHERE id = ?', [userId]);
      await run(
        `INSERT INTO notifications (user_id, sender_id, type, status, message)
         VALUES (?, ?, 'squad_accepted', 'unread', ?)`,
        [notif.sender_id, userId, `${accepter.name} joined your squad "${squad?.name || ''}"! 🎉`]
      );
    }

    // Mark notification as read regardless
    await run(`UPDATE notifications SET status = 'read' WHERE id = ?`, [notificationId]);

    res.json({ success: true, action });
  } catch (err) {
    console.error('[Social SquadRespond]', err);
    res.status(500).json({ error: 'squad_respond_error' });
  }
});

module.exports = router;
