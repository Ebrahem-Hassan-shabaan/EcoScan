const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { init } = require('./db');

dotenv.config();

const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => {
  res.json({ status: 'success', message: 'EcoScan Backend API is running', version: '2.0.0' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// ─── Routes ──────────────────────────────────────────────────────────────────
const scanRouter      = require('./routes/scan');
const userRouter      = require('./routes/user');
const farmRouter      = require('./routes/farm');
const leaderboardRouter = require('./routes/leaderboard');
const challengeRouter = require('./routes/challenge');
const redemptionRouter = require('./routes/redemption');
const ocrRouter       = require('./routes/ocr');
const coachRouter     = require('./routes/coach');
const authRouter      = require('./routes/auth');
const searchRouter    = require('./routes/search');
const plannerRouter   = require('./routes/planner');
const passportRouter  = require('./routes/passport');
const socialRouter    = require('./routes/social');
const chatRouter      = require('./routes/chat');
const journeyRouter   = require('./routes/advice');

app.use('/api/scan',       scanRouter);
app.use('/api/user',       userRouter);
app.use('/api/farm',       farmRouter);
app.use('/api/squads',     leaderboardRouter);
app.use('/api/challenge',  challengeRouter);
app.use('/api/redemption', redemptionRouter);
app.use('/api/scan',       ocrRouter);
app.use('/api/coach',      coachRouter);
app.use('/api/auth',       authRouter);
app.use('/api/search',     searchRouter);
app.use('/api/planner',    plannerRouter);
app.use('/api/passport',   passportRouter);
app.use('/api/social',     socialRouter);
app.use('/api/chat',       chatRouter);
app.use('/api/journey',    journeyRouter);

const PORT = process.env.PORT || 4000;

init().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ EcoScan backend running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('❌ Failed to initialize DB', err);
  process.exit(1);
});

module.exports = app;
