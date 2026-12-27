# FitMaster — Personalized Gym & Fitness Coaching Platform

A full-stack personalized gym and fitness coaching platform built with **React 19 + TypeScript + Tailwind CSS + PWA**, **Node.js + Express**, **Prisma ORM**, and **Supabase (PostgreSQL + Storage)**.

## Features Implemented (Phases 1–5)

1. **Landing Page & Brand System** — Editorial light-first FitMaster blue palette (`#E3F2FD`, `#90CAF9`, `#2196F3`, `#0D47A1`, `#AAC4F5`), custom FitMaster wordmark & app icon, and instant Guest Mode or full account sign-in.
2. **Authentication & Security** — JWT authentication, bcrypt password hashing, Zod input validation, `express-rate-limit` on `/api/auth`, strict CORS, and Row-Level Security (RLS) enabled on all Supabase tables.
3. **Fitness Assessment & Weekly Schedule** — Multi-step onboarding plus direct `2d`–`7d` weekly workout-day selector, Skip-to-Stretch schedule shifting, and automatic "Pick Up Where You Stopped" resume tracking.
4. **Rule-Based Personalized Workout Generator** — Selects optimal split (`Beginner Full-Body`, `Full Body`, `Upper / Lower`, `Push / Pull / Legs`, `Body-Part Split`, `Strength`), filters by equipment and injury limitations, supports inline edits, smart 1-click swaps, and 1-click deload week adjustment.
5. **Phase 5 Smart Coaching & Gym Tools** — Smart Progressive Overload auto-suggestions, Interactive Muscle Recovery & Weekly Volume Heatmap, Barbell Plate & Warm-Up Ramp-Up Calculator, Live Interactive Workout Mode with Rest Timer & Last-Time Overload Hints, and installable Mobile PWA with offline gym support.
6. **Exercise Library & WGER API Integration** — Centralized backend API service layer (`server/src/services/exerciseApiService.ts`) with in-memory TTL caching, PostgreSQL persistence, live WGER sync, and 48 curated seeded exercises.
7. **Nutrition & Food Guidance** — Mifflin-St Jeor BMR/TDEE estimates, goal-calibrated calories & macros, affordable everyday foods (Bulking & Cutting), dietary filtering, hydration tracker, pre/post-workout tips, and live USDA FoodData Central lookup.
8. **Level-Adaptive Gym Lifestyle & Education** — 11 coaching topics dynamically tailored for Beginner, Intermediate, and Advanced lifters.
9. **Progress Tracking & Cloud Photo Storage** — Weight history, strength & estimated 1RM progression, body measurements, PR detection, and progress photos uploaded to Supabase Storage (`progress-photos`).

## Production Deployment (Supabase + Render + Vercel)

1. **Database & Storage (Supabase)**
   - Schema, RLS policies, `progress-photos` Storage bucket, and 48 curated exercises are provisioned on Supabase.
   - Reference `server/.env.example` for the Supabase connection pooler (`DATABASE_URL`), direct URL (`DIRECT_URL`), and Storage settings (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`).
2. **Backend API (Render)**
   - Connect your GitHub repository to Render using `render.yaml` (Blueprint).
   - Set `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `CLIENT_URL` (your Vercel URL) in the Render dashboard.
   - Verify health at `https://<your-render-service>.onrender.com/api/health`.
3. **Frontend PWA (Vercel)**
   - Import the repository in Vercel with **Root Directory** set to `client` (SPA rewrites and PWA headers are pre-configured in `client/vercel.json`).
   - Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` (plus optional `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` from `client/.env.example`).

## Local Development Quick Start

### 1. Start PostgreSQL
Using Docker Compose:
```bash
docker compose up -d
```
Or point `server/.env` (`DATABASE_URL` and `DIRECT_URL`) to your local PostgreSQL or Supabase instance.

### 2. Install Dependencies & Setup Database
```bash
npm run install:all
npm run db:setup
```
> `db:setup` generates the Prisma client, pushes the schema to PostgreSQL, and seeds the curated exercise library plus a demo user (`alex@fitmaster.app` / `FitMaster123!`).

### 3. Run Development Servers
In two terminals:
```bash
npm run dev:server   # Express API on http://localhost:4000
npm run dev:client   # Vite React app on http://localhost:5173
```

## Project Structure
- `server/` — Express REST API, Prisma schema & seed, workout engine, Phase 5 smart coach, Supabase Storage helper, WGER/USDA API services
- `client/` — React 19 + Vite + TypeScript + Tailwind CSS PWA with hybrid live/offline API client and Recharts visualizations
- `render.yaml` — Render deployment blueprint for `server/`
- `client/vercel.json` — Vercel SPA rewrite & PWA header configuration
- `docker-compose.yml` — Local PostgreSQL 16 container
