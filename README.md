# SMARTCAMPUS AI

Complete AI-Powered University ERP, Attendance, Leave, QR Permission & Security Management System.

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, ShadCN-style UI, TanStack Query, Zustand
- **Backend:** Node.js, Express, TypeScript, MongoDB, Mongoose, Socket.io
- **AI:** Google Gemini API
- **Email:** Resend
- **Storage:** Cloudinary

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB Atlas connection

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your credentials
npm install
npm run seed    # Seed departments, programs, admin user
npm run dev     # http://localhost:5000
```

**Default Admin:** `admin@saveetha.ac.in` / `Admin@123`

**API Docs:** http://localhost:5000/api/docs

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev     # http://localhost:5173
```

## User Roles

| Role | Login Path |
|------|-----------|
| Student | `/login/student` |
| Faculty | `/login/faculty` |
| Mentor | `/login/mentor` |
| HOD | `/login/hod` |
| Principal | `/login/principal` |
| Security | `/login/security` |
| Admin | `/login/admin` |

## Features

- JWT Authentication with refresh tokens
- Student registration with email + parent OTP verification
- Role-based dashboards (7 roles)
- Course & slot management
- Attendance tracking with percentage calculations
- AI-powered leave review (Gemini)
- Multi-level leave approval workflow
- QR permission passes with security scanning
- Parent email notifications
- Real-time notifications (Socket.io)
- Announcements module
- Analytics & reports
- Audit logging
- Swagger API documentation

## Deployment

| Service | Platform |
|---------|----------|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| Storage | Cloudinary |

### Vercel (Frontend)

Set environment variables:
- `VITE_API_URL=https://your-backend.onrender.com/api/v1`
- `VITE_SOCKET_URL=https://your-backend.onrender.com`

### Render (Backend)

Set all variables from `backend/.env.example`

## Project Structure

```
website-1/
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── models/
│       ├── routes/
│       ├── services/
│       ├── middlewares/
│       └── sockets/
└── frontend/
    └── src/
        ├── components/
        ├── pages/
        ├── routes/
        ├── services/
        └── store/
```

## Security

- Helmet, CORS, rate limiting
- bcrypt password hashing
- JWT + refresh token rotation
- Encrypted QR tokens
- Input validation (express-validator + Zod)
- RBAC on all protected routes
- Audit logging for admin actions

## License

Proprietary — Saveetha University ERP
