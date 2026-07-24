# ⚡ NovaFlip — Virtual-Coin Gaming Platform

A complete, original, Roblox-inspired virtual-coin gaming platform (in the style of sites like BloxFlip — same category, entirely original branding, artwork, and code). Players wager virtual **Nova Coins** across eight multiplayer & solo games, open cases, build an inventory of virtual Roblox-style items, climb leaderboards, level up, complete missions, and chat in real time.

> **Disclaimer:** NovaFlip is a demo/portfolio project. It uses **virtual currency only** with no real-money value. Not affiliated with, endorsed by, or sponsored by Roblox Corporation. Intended for audiences 18+ (or the age of majority in your jurisdiction). Play responsibly.

---

## ✨ Feature Overview

### 🎮 Games (all provably fair)
| Game | Type | Highlights |
|---|---|---|
| **Crash** | Real-time multiplayer | Socket-driven 10 Hz multiplier loop, auto-cashout, live player list, seed-hash revealed each round |
| **Coinflip** | PvP duels | Create/join lobby duels over sockets, 1.96× payout, animated flip |
| **Jackpot** | Real-time multiplayer | 30 s pot, ticket-weighted draw, 95% payout, animated winner reel |
| **Cases** | Solo | 16 themed cases, reel-style opening animation, EV-priced odds, sell-back |
| **Mines** | Solo | 5×5 grid, configurable mine count, per-tile multiplier, cash out anytime |
| **Towers** | Solo | 8 floors × 3 difficulties, ascending risk/reward |
| **Wheel** | Solo | Segment-weighted spinner with physics-feel animation |
| **Dice** | Solo | Roll-under with adjustable win chance, 0.97 house edge |

### 💰 Economy
- Virtual **Nova Coins** wallet with transactional, atomic balance updates (guarded decrements — no double-spend races)
- **Daily rewards** with streak bonuses, **promo codes** (`WELCOME100`, `NOVA250`, `FIRSTFLIP`, `HIGHROLLER` after seeding)
- **Deposit & withdraw request** workflows with admin approval and automatic item refund on rejection
- **Cases → Inventory → Upgrade machine**: sell items back or risk them in the upgrade game
- **Affiliates/referrals** with commission tracking

### 👥 Social & Progression
- Global **live chat** (persisted), online presence, friends system, notifications
- **XP & levels**, 16 achievements, 8 rotating missions, leaderboards (richest / most wagered / biggest wins)
- Profiles with wager history and a **fairness inspector**

### 🛡️ Admin Panel (`/admin`, role-gated)
- KPI overview with charts, user management (ban / coins / roles), game toggles, promo CRUD, deposit/withdraw processing, audit logs

### 🔐 Provably Fair
Every result derives from `HMAC-SHA256(serverSeed, clientSeed:nonce:cursor)`:
1. Before you bet you see `SHA256(serverSeed)` (commitment).
2. Your client seed + nonce feed the result — the house cannot tailor outcomes.
3. Rotate your seed pair to reveal the previous server seed and **verify any past bet** at `/api/fair/verify`.

---

## 🧱 Tech Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS** theme (neon blue `#38e1ff` / violet `#8b5cf6` on `night-950`), glassmorphism, Framer Motion, particles
- **Prisma** + **PostgreSQL** (27 models)
- **Auth.js v5 (NextAuth)** — Credentials + optional GitHub/Google OAuth, JWT sessions
- **Socket.io** via a custom Node server (`server.ts`) for Crash, Jackpot, Coinflip duels, chat & presence
- **Zustand** (settings/toasts/balance/live stores), **TanStack Query**, **Zod** validation, **bcryptjs**, **jose**

---

## 🚀 Quickstart

### 1. Prerequisites
- Node.js ≥ 18.18 (tested on Node 22)
- Docker (for the bundled Postgres) **or** your own PostgreSQL 14+ instance

### 2. Clone & install
```bash
git clone <repo-url> && cd flip2
npm install
```

### 3. Environment
```bash
cp .env.example .env
```
Fill in at minimum:
| Var | Notes |
|---|---|
| `DATABASE_URL` | `postgresql://nova:nova@localhost:5432/novaflip` matches the compose file |
| `AUTH_SECRET` | `openssl rand -base64 32` (also signs socket tokens) |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | optional OAuth |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | optional OAuth |
| `SEED_ADMIN_PASSWORD` | overrides the default seeded admin password |

### 4. Database
```bash
docker compose up -d          # starts postgres:16-alpine
npx prisma migrate dev --name init
npm run db:seed               # cases, items, promos, achievements, missions, demo data
```

### 5. Run
```bash
npm run dev                   # custom server: Next.js + Socket.io with HMR
# production
npm run build && npm start
```
Open **http://localhost:3000**.

> ⚠️ **Use `npm run dev`, not `next dev`.** Plain `next dev` skips the custom server, so Socket.io is unavailable and multiplayer lobbies fall back to a built-in demo lobby.

### 👤 Seeded accounts
| Role | Email / User | Password |
|---|---|---|
| Admin | `admin@novaflip.gg` | `NovaAdmin!2026` (or `$SEED_ADMIN_PASSWORD`) |
| Demo users (×10) | e.g. `nova_king@demo.gg` … | `DemoPlayer!2026` |

---

## 📁 Project Structure

```
server.ts                 # Custom Next.js + Socket.io server (crash/jackpot/duels/chat/presence)
prisma/
  schema.prisma           # 27 models
  seed.ts                 # Items, cases, promos, achievements, missions, demo users & bets
src/
  auth.ts, auth.config.ts # Auth.js v5 setup (credentials + optional OAuth)
  middleware.ts           # Protects /dashboard & /admin
  lib/                    # fair.ts (HMAC engine), bets.ts (atomic wager engine), progression,
                          # validations (zod), rate-limit, sockets bridge, roblox helpers…
  stores/ hooks/          # Zustand stores, React hooks (socket, sfx, count-up…)
  components/             # UI kit, layout, chat widget, game components
  app/
    page.tsx              # Landing
    games/<8 games>/      # Game UIs
    cases/ dashboard/ admin/ (auth)/
    api/                  # ~40 route handlers (games, economy, social, admin, fairness)
```

---

## 🔒 Security Notes
- All wagers validated with **Zod**; balances mutated only inside Prisma transactions with **atomic guarded decrements** (`balance >= amount` in the `WHERE` clause).
- Passwords hashed with **bcrypt (12 rounds)**; sessions are stateless JWTs with role claims.
- Per-IP/user **rate limiting** on sensitive endpoints; security headers set in `next.config.mjs`.
- Admin routes re-check `role` server-side; every admin action is written to the **audit log**.
- Roblox trade URLs are validated to `roblox.com` domains before saving.

## 🌐 Deployment
Because the app relies on a stateful Socket.io server, deploy to a **Node host** (Railway, Render, Fly.io, a VPS…) with `npm run build && npm start` — not to serverless/edge platforms. Sockets are same-origin, so no extra CORS setup is needed. Provide `DATABASE_URL`, `AUTH_SECRET`, and `AUTH_URL` in the host's env.

---

*Built with 💙 by the NovaFlip team. Virtual coins only — no real-money gambling.*
