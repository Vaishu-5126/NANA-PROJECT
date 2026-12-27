const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { User } = require('./models');
const { jwtSecret } = require('./config');

const sign = (user) => jwt.sign({ id: user._id }, jwtSecret, { expiresIn: '2h' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

// Checks the token, then loads the user so role changes apply at once.
async function requireAuth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const { id } = jwt.verify(token, jwtSecret);
    req.user = await User.findById(id);
    if (!req.user) throw new Error('No user');
    next();
  } catch {
    res.status(401).json({ message: 'Please log in again' });
  }
}

const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ message: 'Not allowed' });

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50 });

// Public registration always creates a student. Admins are created by the seed script.
router.post('/register', limiter, async (req, res) => {
  const { name, email, password } = req.body || {};
  if (![name, email, password].every((v) => typeof v === 'string' && v.trim()) || password.length < 8) {
    return res.status(400).json({ message: 'Name, email and a password of 8+ characters are required' });
  }
  if (await User.exists({ email: email.trim().toLowerCase() })) {
    return res.status(409).json({ message: 'Email already registered' });
  }
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

router.post('/login', limiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json({ token: sign(user), user: publicUser(user) });
});

module.exports = { router, requireAuth, requireRole };
