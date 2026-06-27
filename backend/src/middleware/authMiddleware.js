const jwt = require('jsonwebtoken');
const { get } = require('../db');

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header missing or invalid' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const JWT_SECRET = process.env.JWT_SECRET || 'ecoscan_default_secret_key_123';
    
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const user = await get('SELECT id, name, email, streak, eco_coins, email_verified FROM users WHERE id = ?', [decoded.userId]);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user; 
    next();
  } catch (err) {
    console.error('[Auth Middleware] Token validation error:', err.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
}

module.exports = authMiddleware;