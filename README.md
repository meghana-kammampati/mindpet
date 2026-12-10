# MindPet — AI Mental Wellness & Self-Care Companion

MindPet is a full-stack mental wellness, encrypted journaling, habit & sleep tracking, and virtual pet companion app built for college students and Gen Z.

## Tech Stack
- **Frontend (`/client`):** React (Vite + TypeScript), Tailwind CSS, Lucide Icons, Framer Motion, Recharts
- **Backend (`/server`):** Node.js + Express REST API, JWT + `bcryptjs` auth, AES-256-GCM encryption (`crypto`)
- **Database:** SQLite via Prisma ORM (user-isolated records)
- **AI Integration:** Server-side Google Gemini (`@google/genai`) 3-step wellness pipeline (Mood Analyser → Safety Guard → AI Coach) + AI Companion chat

## Quick Start
1. Copy `.env.example` to `.env` and set `JWT_SECRET`, `ENCRYPTION_KEY`, and `GEMINI_API_KEY`.
2. Install dependencies:
   ```bash
   npm run install:all
   ```
3. Initialize the SQLite database schema:
   ```bash
   npm run db:generate
   npm run db:push
   ```
4. Start both frontend and backend concurrently:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
