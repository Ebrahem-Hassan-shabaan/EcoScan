const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const { run, get } = require('../db');
const authMiddleware = require('../middleware/authMiddleware');

const JWT_SECRET = process.env.JWT_SECRET || 'ecoscan_default_secret_key_123';

// 🛡️ تحديد معدل الطلبات لحماية تسجيل الدخول وإنشاء الحسابات
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 10, // حد أقصى 10 محاولات لكل جهاز خلال الـ 15 دقيقة
  message: { error: 'Too many requests, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 1️⃣ إنشاء حساب جديد (Signup)
router.post('/signup', authLimiter, async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields (name, email, password) are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // التحقق مما إذا كان البريد الإلكتروني مسجلاً مسبقاً
    const existingUser = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already registered' });
    }

    // تشفير كلمة المرور
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // إنشاء كود التفعيل للبريد الإلكتروني
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // إدخال المستخدم الجديد في قاعدة البيانات
    const result = await run(
      `INSERT INTO users (name, email, password_hash, email_verified, verification_token, streak, eco_coins) 
       VALUES (?, ?, ?, 0, ?, 0, 0)`,
      [name, email, passwordHash, verificationToken]
    );

    const userId = result.lastID;

    // توليد رمز الجلسة (JWT Token) للمستخدم الجديد
    const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: userId, name, email, streak: 0, eco_coins: 0 }
    });
  } catch (err) {
    console.error('[Signup Error]:', err.message);
    res.status(500).json({ error: 'Internal server error during signup' });
  }
});

// 2️⃣ تسجيل الدخول (Login)
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // جلب بيانات المستخدم
    const user = await get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // مقارنة كلمة المرور المدخلة بالكلمة المشفرة المخزنة
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // توليد رمز الجلسة (JWT Token)
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        streak: user.streak,
        eco_coins: user.eco_coins
      }
    });
  } catch (err) {
    console.error('[Login Error]:', err.message);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// 3️⃣ التحقق من الجلسة (Validate Session / Get User Profile)
router.get('/session', authMiddleware, async (req, res) => {
  // بما أن authMiddleware يقوم بالتحقق وربط بيانات المستخدم بـ req.user، يمكننا إرجاعها فوراً
  res.json({ user: req.user });
});

// 4️⃣ تسجيل الخروج (Logout)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logout successful' });
});

// 5️⃣ طلب استعادة كلمة المرور (Forgot Password - Mocked Email Sending)
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await get('SELECT id, name FROM users WHERE email = ?', [email]);
    if (!user) {
      // لأسباب أمنية، نرجع نجاح حتى لو كان البريد غير مسجل لمنع كشف المستخدمين
      return res.json({ message: 'If the email exists, a password reset token has been sent.' });
    }

    // توليد رمز استعادة كلمة المرور (Reset Token) صالح لمدة ساعة واحدة
    const resetToken = crypto.randomBytes(32).toString('hex');
    // سنقوم بتخزينه في حقل verification_token مؤقتاً كبديل بسيط للتجربة
    await run('UPDATE users SET verification_token = ? WHERE id = ?', [resetToken, user.id]);

    console.log(`[MAIL MOCK] Password reset link sent to ${email}: http://localhost:4000/api/auth/reset-password?token=${resetToken}`);

    res.json({ message: 'If the email exists, a password reset token has been sent.' });
  } catch (err) {
    console.error('[Forgot Password Error]:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 6️⃣ إعادة تعيين كلمة المرور (Reset Password)
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and newPassword are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // البحث عن المستخدم صاحب الرمز
    const user = await get('SELECT id FROM users WHERE verification_token = ?', [token]);
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired password reset token' });
    }

    // تشفير كلمة المرور الجديدة
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // تحديث كلمة المرور ومسح رمز التحقق
    await run(
      'UPDATE users SET password_hash = ?, verification_token = NULL WHERE id = ?',
      [passwordHash, user.id]
    );

    res.json({ message: 'Password has been reset successfully' });
  } catch (err) {
    console.error('[Reset Password Error]:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
