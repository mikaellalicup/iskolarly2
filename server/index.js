require('dotenv').config();
const express   = require('express');
const helmet    = require('helmet');
const cors      = require('cors');
const rateLimit = require('express-rate-limit');
const path      = require('path');

const authRoutes     = require('./routes/auth');
const profileRoutes  = require('./routes/profile');
const documentRoutes = require('./routes/documents');
const adminRoutes    = require('./routes/admin');
const publicRoutes   = require('./routes/public');

const app = express();

// ── Security headers ──────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));

// ── Rate limiting ─────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,  // stricter for login/register
  message: { error: 'Too many login attempts. Please wait 15 minutes.' }
});

app.use('/api/', limiter);
app.use('/api/auth/', authLimiter);

// ── Static frontend files ─────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../public')));

// ── API Routes ────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/profile',   profileRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin',     adminRoutes);
app.use('/api/public',    publicRoutes);

// ── SPA fallback ──────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/Index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Iskolarly running on port ${PORT}`));