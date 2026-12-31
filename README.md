# NandedSetu — Real-Time Local Expert & Problem-Solving Platform

**NandedSetu** (*"Your Bridge to Real Local Experts"*) connects businesses and startups in Nanded with real, verified local professionals.

## Core Architecture

- **Real Accounts & Once-Only Gmail OTP Verification**
  - Zero demo logins and zero synthetic/fake profiles or reviews.
  - Users and Experts verify their `@gmail.com` address **once** via a 6-digit OTP (`/api/auth/send-otp` + `/api/auth/register`). Once verified, their Gmail credentials are saved for all future logins (`/auth/login` or `/expert-desk/login`).
  - Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS` (Gmail App Password) in `.env` for live inbox email delivery; if omitted locally, registration displays an honest local OTP preview.
- **Single Admin-Managed Platform Connection Fee**
  - Experts do **not** charge listing or per-expert connection fees.
  - The single Admin sets one website-wide `platformConnectionFee` in `/admin` (`PATCH /api/admin/settings`).
  - Expert phone, WhatsApp, and email remain strictly locked on public pages until a User pays that single platform fee (`POST /api/unlocks`).
- **Real-Time Application (`EventSource` SSE)**
  - Updates from Admin fee changes, expert verification approvals, contact unlocks, new problems, proposals, and messages propagate instantaneously via `/api/realtime/stream`.
- **Optional On-Demand AI Solution**
  - On `/submit-problem` and `/problems/[id]`, AI guidance is hidden by default and only displayed if the user explicitly clicks **"Check AI Solution"** (`POST /api/assistant/ai-solution`). Configure `GEMINI_API_KEY` in `.env` for live Gemini responses or use the built-in structured troubleshooting guide.
- **Three Strictly Separated Desks**
  - **User Site & Desk**: `/`, `/experts`, `/experts/[id]`, `/categories`, `/submit-problem`, `/user-desk`, `/users/[id]`, `/auth/login`, `/auth/register` (no Admin or Expert Desk links shown).
  - **Expert Desk**: `/expert-desk`, `/expert-desk/login`, `/expert-desk/register`, `/become-expert`.
  - **Single Admin Desk**: `/admin`, `/admin/login` (seeded from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`).

## Quick Start

```bash
npm install
npm run db:setup   # Generates Prisma client, pushes schema, seeds 10 categories + PlatformSetting + Single Admin
npm run dev        # Starts NandedSetu at http://localhost:3000
```
