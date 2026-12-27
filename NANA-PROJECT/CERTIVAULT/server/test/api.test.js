const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('os');
const fs = require('fs');
const path = require('path');

process.env.JWT_SECRET = 'test-secret';
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-'));

const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { User } = require('../src/models');

let db, api, admin, student, other, id;
const pdf = Buffer.from('%PDF-1.4 sample certificate');
const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const register = async (email) =>
  (await api.post('/api/auth/register').send({ name: email.split('@')[0], email, password: 'password123', role: 'admin' })).body;

before(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
  api = request(app);
  await User.create({ name: 'Admin', email: 'admin@x.com', role: 'admin', password: await bcrypt.hash('password123', 4) });
  admin = (await api.post('/api/auth/login').send({ email: 'admin@x.com', password: 'password123' })).body.token;
  student = await register('asha@x.com');
  other = await register('ravi@x.com');
});

after(async () => {
  await mongoose.disconnect();
  await db.stop();
});

test('registration cannot create an admin', () => {
  assert.equal(student.user.role, 'student');
});

test('only an admin can upload', async () => {
  const send = (token) =>
    api.post('/api/certificates').set(bearer(token))
      .field('title', 'Python Course').field('studentEmail', 'asha@x.com')
      .attach('file', pdf, { filename: 'c.pdf', contentType: 'application/pdf' });
  assert.equal((await send(student.token)).status, 403);
  const res = await send(admin);
  assert.equal(res.status, 201);
  id = res.body.certificateId;
});

test('students see and download only their own', async () => {
  assert.equal((await api.get('/api/certificates').set(bearer(student.token))).body.length, 1);
  assert.equal((await api.get('/api/certificates').set(bearer(other.token))).body.length, 0);
  assert.equal((await api.get(`/api/certificates/${id}/download`).set(bearer(other.token))).status, 404);
  assert.equal((await api.get(`/api/certificates/${id}/download`).set(bearer(student.token))).status, 200);
});

test('search and QR work', async () => {
  assert.equal((await api.get('/api/certificates?q=python').set(bearer(admin))).body.length, 1);
  assert.equal((await api.get('/api/certificates?q=(').set(bearer(admin))).status, 200);
  const qr = await api.get(`/api/certificates/${id}/qr`).set(bearer(student.token));
  assert.match(qr.body.image, /^data:image\/png/);
});

test('verification detects altered files and revocation', async () => {
  const check = (buffer) =>
    api.post(`/api/certificates/verify/${id}`).attach('file', buffer, { filename: 'c.pdf', contentType: 'application/pdf' });
  assert.equal((await check(pdf)).body.fileMatches, true);
  assert.equal((await check(Buffer.from('%PDF-1.4 edited'))).body.fileMatches, false);
  await api.patch(`/api/certificates/${id}/revoke`).set(bearer(admin));
  assert.equal((await api.get(`/api/certificates/verify/${id}`)).body.status, 'revoked');
});
