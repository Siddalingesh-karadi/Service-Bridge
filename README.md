# ServiceBridge

ServiceBridge is a full-stack local home-services marketplace that connects customers with nearby verified service professionals. Customers post categorized requests and compare quotations; approved professionals discover nearby jobs within 25 km and submit quotes; and administrators oversee verification, categories, payments, refunds, payouts, complaints, and platform analytics.

- **Live Frontend (Vercel):** https://service-bridge-eight.vercel.app
- **Live API (Render):** https://service-bridge.onrender.com/api/health

---

## Key Features

### Customer
- Register with a valid email, 10-digit Indian mobile number (`6–9`), and mandatory Terms & Conditions acceptance.
- Unified **Email or Mobile** login:
  - **Email:** Password + 6-digit Email OTP.
  - **Mobile:** 6-digit SMS / Email OTP.
- Browse services (`/services/:slug`), search nearby approved professionals, and create service requests with location, preferred slot, and urgency.
- Compare quotations and accept one to create a confirmed booking (protected against double-booking).
- Confirm arrival and job completion with 6-digit OTPs, pay in INR via Razorpay, request refunds, submit reviews, file complaints, and track customer referrals.

### Service Professional
- Apply with profile details, skills, service categories, location, Aadhaar checksum + last-4 verification, live camera photo, and live WebRTC video verification.
- View personalized work & earnings summary on the home page, browse eligible requests within 25 km, and submit quotations.
- Confirm arrival and completion via customer OTPs, and track earnings, payouts, and customer reviews.

### Administrator
- Review professional applications, Aadhaar checks, and conduct live WebRTC video verification calls.
- Manage service categories and per-category commission rates (`0%–50%`, default `15%`).
- View service-level & platform-wide analytics, manage payments/refunds/payouts, and resolve complaints with audit logging.

### Mobile PWA
- Installable on Android and iOS (`manifest.webmanifest`, `192×192` / `512×512` PNG icons, `apple-touch-icon.png`, and `service-worker.js`), with the **Add to phone** button shown on mobile devices.

---

## Tech Stack

- **Frontend:** React 18, React Router 6, Vite, Axios, Socket.IO Client
- **Backend:** Node.js (ESM), Express 4, MongoDB + Mongoose, Socket.IO, Zod, Helmet, Rate Limiting, `nodemailer`, Razorpay SDK, `web-push`
- **Hosting:** Vercel (Client), Render (API), MongoDB Atlas (Database)

---

## Repository Structure

```text
SERVICE-BRIDGE/
  client/          # React + Vite SPA & PWA assets
  server/          # Express + Socket.IO REST API & Mongoose models
```

---

## Local Development Setup

### 1. Server (`SERVICE-BRIDGE/server`)
```sh
cd SERVICE-BRIDGE/server
npm install
cp .env.example .env
```
Fill in `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL=http://localhost:5173` in `server/.env`, then:
```sh
npm run seed:admin
npm run dev
```
The API runs on `http://localhost:5000` (`GET /api/health`).

### 2. Client (`SERVICE-BRIDGE/client`)
```sh
cd SERVICE-BRIDGE/client
npm install
cp .env.example .env
npm run dev
```
The client runs on `http://localhost:5173`.

---

## Environment Variables (`server/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | No | `development` or `production` |
| `PORT` | No | HTTP port (default `5000`) |
| `MONGO_URI` | Yes | MongoDB connection string |
| `CLIENT_URL` | Yes | Exact frontend origin allowed by CORS & cookies |
| `JWT_SECRET` | Yes | Signs session JWTs (`32+` bytes in production) |
| `AADHAAR_FINGERPRINT_SECRET` | Production | Separate `32+` byte secret for one-way Aadhaar fingerprints |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional | Free SMTP email OTP delivery (e.g., Gmail App Password) |
| `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, `MSG91_COUNTRY_CODE` | Optional | Real SMS OTP delivery via MSG91 |
| `DEMO_OTP_ECHO` | No | Set `true` to echo OTPs in-app when SMS/SMTP are not configured |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Optional | Razorpay checkout & webhook verification |
| `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PHONE`, `SEED_ADMIN_PASSWORD` | Production seed | Credentials for `npm run seed:admin` |

---

## Deployment

- **Backend (Render):** Root Directory `SERVICE-BRIDGE/server`, Build `npm install`, Start `npm run seed:admin && npm start`.
- **Frontend (Vercel):** Root Directory `SERVICE-BRIDGE/client`, Framework `Vite`, `VITE_API_URL=https://<render-url>/api`.
