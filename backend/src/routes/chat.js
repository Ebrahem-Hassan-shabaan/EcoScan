const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');

// ─── GET /api/chat/conversations?userId=X ──────────────────────────────────
// List all conversations for a user, with last message and unread count
router.get('/conversations', async (req, res) => {
  try {
    const userId = parseInt(req.query.userId) || 1;

    const convos = await all(
      `SELECT c.*,
        (SELECT name FROM users WHERE id = (
          SELECT sender_id FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1
        )) AS last_sender_name,
        (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message,
        (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message_at,
        (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND created_at > COALESCE(
          (SELECT joined_at FROM conversation_participants WHERE conversation_id = c.id AND user_id = ?),
          '1970-01-01'
        )) AS unread_count
       FROM conversations c
       JOIN conversation_participants cp ON cp.conversation_id = c.id
       WHERE cp.user_id = ?
       ORDER BY last_message_at DESC`,
      [userId, userId]
    );

    // Enrich with participant names and squad info
    const enriched = await Promise.all(convos.map(async (conv) => {
      const participants = await all(
        `SELECT u.id, u.name FROM users u
         JOIN conversation_participants cp ON cp.user_id = u.id
         WHERE cp.conversation_id = ?`,
        [conv.id]
      );

      let squadName = null;
      if (conv.type === 'squad' && conv.squad_id) {
        const squad = await get('SELECT name FROM squads WHERE id = ?', [conv.squad_id]);
        squadName = squad?.name || null;
      }

      return {
        ...conv,
        participants,
        squad_name: squadName,
      };
    }));

    res.json({ conversations: enriched });
  } catch (err) {
    console.error('[Chat Conversations]', err);
    res.status(500).json({ error: 'conversations_error' });
  }
});

// ─── POST /api/chat/conversations/direct ────────────────────────────────────
// Get or create a direct conversation between two users
router.post('/conversations/direct', async (req, res) => {
  try {
    const { userId, otherUserId } = req.body || {};
    if (!userId || !otherUserId) {
      return res.status(400).json({ error: 'userId and otherUserId are required' });
    }

    const a = Math.min(parseInt(userId), parseInt(otherUserId));
    const b = Math.max(parseInt(userId), parseInt(otherUserId));

    // Check if direct conversation already exists
    let conv = await get(
      `SELECT c.* FROM conversations c
       WHERE c.type = 'direct'
       AND (SELECT COUNT(*) FROM conversation_participants WHERE conversation_id = c.id AND user_id IN (?, ?)) = 2
       AND (SELECT COUNT(*) FROM conversation_participants WHERE conversation_id = c.id) = 2
       LIMIT 1`,
      [a, b]
    );

    if (!conv) {
      // Create new conversation
      const result = await run(
        `INSERT INTO conversations (type) VALUES ('direct')`
      );
      conv = { id: result.lastID, type: 'direct' };

      // Add both participants
      await run(
        `INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)`,
        [conv.id, a]
      );
      await run(
        `INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)`,
        [conv.id, b]
      );
    }

    const participants = await all(
      `SELECT u.id, u.name FROM users u
       JOIN conversation_participants cp ON cp.user_id = u.id
       WHERE cp.conversation_id = ?`,
      [conv.id]
    );

    res.json({ conversation: { ...conv, participants } });
  } catch (err) {
    console.error('[Chat Direct]', err);
    res.status(500).json({ error: 'direct_conversation_error' });
  }
});

// ─── GET /api/chat/conversations/:id/messages ───────────────────────────────
// Get paginated messages for a conversation (newest first, reverse for display)
router.get('/conversations/:id/messages', async (req, res) => {
  try {
    const conversationId = parseInt(req.params.id);
    const userId = parseInt(req.query.userId) || 1;
    const before = req.query.before;
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);

    let messages;
    if (before) {
      messages = await all(
        `SELECT m.*, u.name AS sender_name
         FROM messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.conversation_id = ? AND m.created_at < ?
         ORDER BY m.created_at DESC
         LIMIT ?`,
        [conversationId, before, limit]
      );
    } else {
      messages = await all(
        `SELECT m.*, u.name AS sender_name
         FROM messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.conversation_id = ?
         ORDER BY m.created_at DESC
         LIMIT ?`,
        [conversationId, limit]
      );
    }

    // Parse reactions JSON
    const parsed = messages.map(m => ({
      ...m,
      reactions: JSON.parse(m.reactions || '{}'),
    }));

    // Enrich reply_to messages
    const replyIds = parsed.filter(m => m.reply_to).map(m => m.reply_to);
    if (replyIds.length > 0) {
      const placeholders = replyIds.map(() => '?').join(',');
      const replyMsgs = await all(
        `SELECT m.id, m.content, u.name AS sender_name FROM messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.id IN (${placeholders})`,
        replyIds
      );
      const replyMap = {};
      replyMsgs.forEach(rm => { replyMap[rm.id] = rm; });
      parsed.forEach(m => {
        if (m.reply_to && replyMap[m.reply_to]) {
          m.reply_to_message = replyMap[m.reply_to];
        }
      });
    }

    // Update last_read_at (using joined_at as read marker)
    await run(
      `UPDATE conversation_participants SET joined_at = datetime('now')
       WHERE conversation_id = ? AND user_id = ?`,
      [conversationId, userId]
    );

    res.json({ messages: parsed.reverse() });
  } catch (err) {
    console.error('[Chat Messages]', err);
    res.status(500).json({ error: 'messages_error' });
  }
});

// ─── POST /api/chat/conversations/:id/messages ──────────────────────────────
// Send a message in a conversation
router.post('/conversations/:id/messages', async (req, res) => {
  try {
    const conversationId = parseInt(req.params.id);
    const { userId, content, replyTo } = req.body || {};

    if (!userId || !content || !content.trim()) {
      return res.status(400).json({ error: 'userId and content are required' });
    }

    const result = await run(
      `INSERT INTO messages (conversation_id, sender_id, content, reply_to) VALUES (?, ?, ?, ?)`,
      [conversationId, userId, content.trim(), replyTo || null]
    );

    const message = await get(
      `SELECT m.*, u.name AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.id = ?`,
      [result.lastID]
    );

    res.json({ message: { ...message, reactions: JSON.parse(message.reactions || '{}') } });
  } catch (err) {
    console.error('[Chat SendMessage]', err);
    res.status(500).json({ error: 'send_message_error' });
  }
});

// ─── DELETE /api/chat/messages/:id ──────────────────────────────────────────
// Delete a message (only sender can delete)
router.delete('/messages/:id', async (req, res) => {
  try {
    const messageId = parseInt(req.params.id);
    const { userId } = req.body || {};

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const message = await get('SELECT * FROM messages WHERE id = ?', [messageId]);
    if (!message) return res.status(404).json({ error: 'message_not_found' });

    if (message.sender_id !== parseInt(userId)) {
      return res.status(403).json({ error: 'You can only delete your own messages' });
    }

    await run('UPDATE messages SET content = \'[deleted]\', reply_to = NULL, reactions = \'{}\' WHERE id = ?', [messageId]);

    res.json({ success: true });
  } catch (err) {
    console.error('[Chat DeleteMessage]', err);
    res.status(500).json({ error: 'delete_message_error' });
  }
});

// ─── POST /api/chat/messages/:id/reaction ───────────────────────────────────
// Toggle an emoji reaction on a message
router.post('/messages/:id/reaction', async (req, res) => {
  try {
    const messageId = parseInt(req.params.id);
    const { userId, emoji } = req.body || {};

    if (!userId || !emoji) {
      return res.status(400).json({ error: 'userId and emoji are required' });
    }

    const message = await get('SELECT * FROM messages WHERE id = ?', [messageId]);
    if (!message) return res.status(404).json({ error: 'message_not_found' });

    const reactions = JSON.parse(message.reactions || '{}');

    if (reactions[userId] === emoji) {
      delete reactions[userId];
    } else {
      reactions[userId] = emoji;
    }

    await run('UPDATE messages SET reactions = ? WHERE id = ?', [JSON.stringify(reactions), messageId]);

    res.json({ success: true, reactions });
  } catch (err) {
    console.error('[Chat Reaction]', err);
    res.status(500).json({ error: 'reaction_error' });
  }
});

// ─── POST /api/chat/conversations/squad/:squadId ────────────────────────────
// Get or create a squad conversation (auto-creates on first access)
router.post('/conversations/squad/:squadId', async (req, res) => {
  try {
    const squadId = parseInt(req.params.squadId);
    const userId = parseInt(req.body.userId) || 1;

    // Find existing squad conversation
    let conv = await get(
      `SELECT * FROM conversations WHERE type = 'squad' AND squad_id = ? LIMIT 1`,
      [squadId]
    );

    if (!conv) {
      const squad = await get('SELECT name FROM squads WHERE id = ?', [squadId]);
      const result = await run(
        `INSERT INTO conversations (type, name, squad_id) VALUES ('squad', ?, ?)`,
        [squad?.name || 'Squad Chat', squadId]
      );
      conv = { id: result.lastID, type: 'squad', squad_id: squadId };

      // Add all squad members
      const members = await all('SELECT user_id FROM squad_members WHERE squad_id = ?', [squadId]);
      for (const m of members) {
        await run(
          `INSERT OR IGNORE INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)`,
          [conv.id, m.user_id]
        );
      }
    } else {
      // Ensure requesting user is a participant
      await run(
        `INSERT OR IGNORE INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)`,
        [conv.id, userId]
      );
    }

    const participants = await all(
      `SELECT u.id, u.name FROM users u
       JOIN conversation_participants cp ON cp.user_id = u.id
       WHERE cp.conversation_id = ?`,
      [conv.id]
    );

    res.json({ conversation: { ...conv, participants, squad_id: squadId } });
  } catch (err) {
    console.error('[Chat Squad]', err);
    res.status(500).json({ error: 'squad_conversation_error' });
  }
});

module.exports = router;
