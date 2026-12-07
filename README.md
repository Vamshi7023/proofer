# SignalReach — Cold-Outreach Tool for Indian Startups

Separated **frontend** and **backend** workspaces ready for independent hosting.

## Project Structure

- `frontend/` — React + Vite + Tailwind CSS web app (`VITE_API_URL` points to hosted backend in production; uses Vite `/api` proxy locally).
- `backend/` — Express API server + Gmail SMTP dispatcher (`EMAIL_USER`, `EMAIL_PASS`, `PORT`, `CORS_ORIGIN` via `backend/.env`).

## Local Development

```bash
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:5000` (configured in `backend/.env`)

## Hosting Separately

### Backend (`backend/`)
- **Root Directory:** `backend`
- **Install:** `npm install`
- **Build:** `npm run build` (`tsc` -> `dist/`)
- **Start:** `npm start` (`node dist/server/index.js`)
- **Env Vars:** `EMAIL_USER`, `EMAIL_PASS`, `PORT` (e.g. `5000`), and optional `CORS_ORIGIN` (your hosted frontend URL)

### Frontend (`frontend/`)
- **Root Directory:** `frontend`
- **Install:** `npm install`
- **Build:** `npm run build` (`dist/`)
- **Env Vars:** `VITE_API_URL` set to your hosted backend URL (e.g. `https://your-backend.onrender.com`)

## Tests & Typecheck

```bash
npm run typecheck
npm test
npm run build
```
