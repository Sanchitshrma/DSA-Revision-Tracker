// DSA Revision Tracker — backend API
// Provides: signup, login, and per-user save/load of the tracker's JSON state.
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { MongoClient } = require('mongodb');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const {
  MONGODB_URI,
  JWT_SECRET,
  PORT = 3000,
} = process.env;

if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET in environment variables.');
  process.exit(1);
}

const client = new MongoClient(MONGODB_URI);
let users, userdata;

async function start() {
  await client.connect();
  const db = client.db('dsa_tracker');
  users = db.collection('users');
  userdata = db.collection('userdata');
  await users.createIndex({ email: 1 }, { unique: true });
  await userdata.createIndex({ userId: 1 }, { unique: true });
  app.listen(PORT, () => console.log(`DSA Tracker backend listening on port ${PORT}`));
}

// ---------- auth middleware ----------
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ---------- routes ----------
app.post('/api/signup', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Email and a password of at least 6 characters are required' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await users.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ error: 'An account with that email already exists' });

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await users.insertOne({ email: normalizedEmail, passwordHash, createdAt: new Date() });
    const token = jwt.sign({ userId: result.insertedId.toString() }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, email: normalizedEmail });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Signup failed' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await users.findOne({ email: normalizedEmail });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
    const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, email: normalizedEmail });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Load the signed-in user's tracker data
app.get('/api/data', requireAuth, async (req, res) => {
  try {
    const doc = await userdata.findOne({ userId: req.userId });
    res.json({ data: doc ? doc.data : null });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to load data' });
  }
});

// Save (overwrite) the signed-in user's tracker data
app.put('/api/data', requireAuth, async (req, res) => {
  try {
    const { data } = req.body;
    if (data === undefined) return res.status(400).json({ error: 'Missing data field' });
    await userdata.updateOne(
      { userId: req.userId },
      { $set: { data, updatedAt: new Date() } },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to save data' });
  }
});

app.get('/', (req, res) => res.send('DSA Tracker backend is running.'));

start().catch(e => {
  console.error('Failed to start server:', e);
  process.exit(1);
});
