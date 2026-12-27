# CertiVault

Digital certificate management with QR code verification, built with MongoDB, Express, React and Node.js.

## Screenshots

### Login
![Login page](screenshots/login.png)

### AdminLogin 
![Dashboard](screenshots/Adminlogin.png)

### StudentLogin
![QR code](screenshots/Studentlogin.png)

## Features
- JWT authentication with bcrypt password hashing
- Role-based access: admins issue and revoke, students view and download their own
- Certificate upload (PDF, PNG, JPG up to 5 MB)
- QR code verification page that needs no login
- SHA-256 file check to detect altered copies
- Search by title, certificate ID, student name or email

## Setup
Needs Node.js 20+ and MongoDB (local or MongoDB Atlas).

```bash
# Terminal 1: API
cd server
npm install
cp .env.example .env     # then edit the values
npm run seed:admin
npm run dev

# Terminal 2: web app
cd client
npm install
npm run dev              # http://localhost:5173
```

Register a student, then log in as the admin and issue a certificate to that email.

## Tests
```bash
cd server && npm test
```
The first run downloads a temporary MongoDB binary.

## REST API
| Method | Route | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/certificates/verify/:id | Public |
| POST | /api/certificates/verify/:id | Public |
| GET | /api/certificates?q= | Logged in |
| POST | /api/certificates | Admin |
| GET | /api/certificates/:id/download | Owner or admin |
| GET | /api/certificates/:id/qr | Owner or admin |
| PATCH | /api/certificates/:id/revoke | Admin |

## Limitations
- Files are stored on the server's disk. Use cloud storage before deploying to a host with temporary disks.
- The login token is kept in localStorage.
- The list returns the latest 100 certificates.
- Upload type is checked by the declared MIME type, not the file contents.
