const router = require('express').Router();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const QRCode = require('qrcode');
const { Certificate, User } = require('./models');
const { requireAuth, requireRole } = require('./auth');
const { uploadDir, clientUrl } = require('./config');

fs.mkdirSync(uploadDir, { recursive: true });

const types = { 'application/pdf': '.pdf', 'image/png': '.png', 'image/jpeg': '.jpg' };
const fileFilter = (req, file, cb) =>
  types[file.mimetype] ? cb(null, true) : cb(Object.assign(new Error('Only PDF, PNG or JPG files'), { status: 400 }));
const limits = { fileSize: 5 * 1024 * 1024 };
const upload = multer({ storage: multer.memoryStorage(), limits, fileFilter });

const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const view = (c) => ({
  certificateId: c.certificateId,
  title: c.title,
  owner: c.owner && { name: c.owner.name, email: c.owner.email },
  revoked: c.revoked,
  issuedAt: c.createdAt,
});

// ---- Public verification (no login) ----
const findPublic = (id) => Certificate.findOne({ certificateId: id }).populate('owner', 'name');
const publicView = (c) => ({
  certificateId: c.certificateId,
  title: c.title,
  holder: c.owner?.name,
  issuedAt: c.createdAt,
  status: c.revoked ? 'revoked' : 'valid',
});

router.get('/verify/:id', async (req, res) => {
  const cert = await findPublic(req.params.id);
  if (!cert) return res.status(404).json({ message: 'Certificate not found' });
  res.json(publicView(cert));
});

// Upload a copy of the file to check that it has not been altered.
router.post('/verify/:id', upload.single('file'), async (req, res) => {
  const cert = await findPublic(req.params.id);
  if (!cert) return res.status(404).json({ message: 'Certificate not found' });
  if (!req.file) return res.status(400).json({ message: 'Choose a file' });
  res.json({ ...publicView(cert), fileMatches: sha256(req.file.buffer) === cert.fileHash });
});

// ---- Logged-in users ----
router.use(requireAuth);

// Admins see everything, students see only their own.
router.get('/', async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { owner: req.user._id };
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const owners = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    filter.$and = [{ $or: [{ title: rx }, { certificateId: rx }, { owner: { $in: owners } }] }];
  }
  const list = await Certificate.find(filter).sort('-createdAt').limit(100).populate('owner', 'name email');
  res.json(list.map(view));
});

router.post('/', requireRole('admin'), upload.single('file'), async (req, res) => {
  const { title, studentEmail } = req.body || {};
  if (!req.file || typeof title !== 'string' || !title.trim() || typeof studentEmail !== 'string') {
    return res.status(400).json({ message: 'Title, student email and file are required' });
  }
  const owner = await User.findOne({ email: studentEmail.trim().toLowerCase(), role: 'student' });
  if (!owner) return res.status(404).json({ message: 'No student with that email. Ask them to register first.' });

  const certificateId = 'CV-' + crypto.randomBytes(8).toString('hex').toUpperCase();
  const fileName = certificateId + types[req.file.mimetype];
  await fs.promises.writeFile(path.join(uploadDir, fileName), req.file.buffer);
  const cert = await Certificate.create({
    certificateId,
    title,
    owner: owner._id,
    fileName,
    originalName: req.file.originalname,
    fileHash: sha256(req.file.buffer),
  });
  cert.owner = owner;
  res.status(201).json(view(cert));
});

// Returns the certificate only if this user may access it.
async function findAllowed(req) {
  const cert = await Certificate.findOne({ certificateId: req.params.id });
  const allowed = cert && (req.user.role === 'admin' || cert.owner.equals(req.user._id));
  return allowed ? cert : null;
}

router.get('/:id/download', async (req, res) => {
  const cert = await findAllowed(req);
  if (!cert) return res.status(404).json({ message: 'Certificate not found' });
  res.download(path.join(uploadDir, cert.fileName), cert.originalName);
});

router.get('/:id/qr', async (req, res) => {
  const cert = await findAllowed(req);
  if (!cert) return res.status(404).json({ message: 'Certificate not found' });
  const url = `${clientUrl}/verify/${cert.certificateId}`;
  res.json({ url, image: await QRCode.toDataURL(url, { width: 240 }) });
});

router.patch('/:id/revoke', requireRole('admin'), async (req, res) => {
  const cert = await Certificate.findOneAndUpdate(
    { certificateId: req.params.id },
    { revoked: true },
    { returnDocument: 'after' }
  ).populate('owner', 'name email');
  if (!cert) return res.status(404).json({ message: 'Certificate not found' });
  res.json(view(cert));
});

module.exports = router;
