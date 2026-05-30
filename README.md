# BulkMail Sender — MERN Stack

Full-stack Bulk Email Sender app built with MongoDB, Express, React, and Node.js.

## Project Structure

```
mern-bulk-email/
├── backend/          # Node.js + Express API
│   ├── src/
│   │   ├── server.js
│   │   ├── models/   # User, SmtpConfig, EmailLog, ScheduledJob
│   │   ├── routes/   # auth, config, send, dashboard, report, schedule
│   │   ├── middleware/  # JWT auth
│   │   └── services/ # emailService, batchService, schedulerService
│   └── .env
└── frontend/         # React + Vite
    ├── src/
    │   ├── api/      # Axios client
    │   ├── components/ # UI + Layout
    │   ├── hooks/    # useAuth
    │   ├── pages/    # All 5 pages
    │   └── types/    # TypeScript interfaces
    └── .env
```

## Prerequisites

- Node.js 18+
- MongoDB running locally (`mongod`)

## Setup & Run

### 1. Start MongoDB
```bash
mongod
```

### 2. Backend
```bash
cd backend
npm install
# Edit .env — change JWT_SECRET at minimum
npm run dev      # runs on http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev      # runs on http://localhost:5173
```

Open http://localhost:5173 — Register a new account and start using the app.

## Environment Variables

### Backend (.env)
| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 5000 | Server port |
| MONGODB_URI | mongodb://localhost:27017/bulk-email-sender | MongoDB connection |
| JWT_SECRET | change_this | Secret for JWT tokens |
| JWT_EXPIRE | 7d | Token expiry |

### Frontend (.env)
| Variable | Default | Description |
|----------|---------|-------------|
| VITE_API_URL | http://localhost:5000 | Backend URL |

## Features

- 🔐 JWT Auth (register/login/logout)
- 📧 Send emails immediately, in batches, or scheduled
- ⚙️ Multiple SMTP accounts with test connection
- 📊 Live batch monitor with pause/resume/cancel
- 📈 Reports with CSV/JSON export
- 🗓️ Scheduled job management
