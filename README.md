# SOL BREACH: Caracas 2099

> **A Venezuelan folklore action roguelike with a tactical arena for Byte and Solana Devnet.**
> Built solo at the Caracas Build Station for the **Dev3pack Global Hackathon**.  
> **Live App:** https://sol-breach.vercel.app  
> **Byte Hub & Simulator:** https://sol-breach.vercel.app/byte

## Game modes

- **Action (`/play`)** offers real-time combat in five illustrated arenas. Dodge the riders in Chacaíto, pick out La Sayona among her echoes, collect María Lionza's blessing in Sorte, escape Catatumbo lightning and take on El Silbón. Extract after a clear or risk your points for multipliers up to 10×. Move with WASD or arrows, fire with held click or Space, and dodge with Shift. On touch devices, use the controls below the arena.
- **Tactical (`/tactical`)** uses a turn-based board, Byte's HTTP API, an embeddable spectator and a Solana Devnet receipt. Browser action runs are local. Both action camera modes currently render in Canvas.

The hackathon update added original generated illustrations and sprites, distinct enemy attack patterns, a route with extraction decisions, a seeded fixed-step action loop, and confirmed transaction receipt validation for the tactical mode. Art ships with the project in `public/art`.

## Targeted Hackathon Tracks
- **Solana — Best App Overall** (`Anchor` Rust program + Devnet settlement)
- **Dev3pack Local Track — Venezuela**
- **Byte — Best Solana Game** (HTTP JSON agent API + live `watchUrl` iframe spectator + `bets` + `result`)
- **Supabase** (Persistent run state, optimistic turn locking, and real-time leaderboards)

---

## Solana Program (Devnet)
- **Source:** [`programs/sol_breach/src/lib.rs`](programs/sol_breach/src/lib.rs)
- **IDL:** [`idl/sol_breach.json`](idl/sol_breach.json)
- **Program ID (Devnet):** `D8SxqMCjXCdeQ7qZNqPZjeQNLk1XQEKSi7j1DDEJHS1A` ([Explorer](https://explorer.solana.com/address/D8SxqMCjXCdeQ7qZNqPZjeQNLk1XQEKSi7j1DDEJHS1A?cluster=devnet))
- **Deploy TX:** `3pTrU4z46LDmQXf7rN2sh8BDDtu53ipdxMPf2TRqqEWzRrEUq8cXAUHmxDizxjdt96FF3psuQwoA5Ri6qMtVN8vg` ([Explorer](https://explorer.solana.com/tx/3pTrU4z46LDmQXf7rN2sh8BDDtu53ipdxMPf2TRqqEWzRrEUq8cXAUHmxDizxjdt96FF3psuQwoA5Ri6qMtVN8vg?cluster=devnet))
- **Initialize Arena TX (`arenaConfig`: `B4NnzZMLbn6gwbxmVAkwgp8BXwyawRwVyne3NANuUdC1`):** `63csgr36bV9s9Pj35G2U4SPUT2hx86fVXwPw4ZASxTiyk9LumVCWPvM35W1CnGiCn2ToxzThA3117pETEaUqsiNR` ([Explorer](https://explorer.solana.com/tx/63csgr36bV9s9Pj35G2U4SPUT2hx86fVXwPw4ZASxTiyk9LumVCWPvM35W1CnGiCn2ToxzThA3117pETEaUqsiNR?cluster=devnet))

---

## Architecture

```text
+--------------------+      HTTP JSON       +------------------------------+
|  Byte Arena Agent  | <------------------> |  Next.js App Router API      |
|  (AI Streamer)     |                      |  /api/byte/* & /api/runs/*   |
+--------------------+                      +--------------+---------------+
          |                                                |
          | iframe (CSP frame-ancestors)                   +---> Supabase Postgres (`runs`)
          v                                                |
+--------------------+                                     v
| /watch/[runId]     |                      +------------------------------+
| Live Spectator UI  |                      | Solana Devnet Program (Rust) |
+--------------------+                      | PDA: arena_config, vault,    |
                                            |      run_record              |
+--------------------+   Phantom / Solflare +------------------------------+
  | /tactical (Human)  | ------------------------------------^
+--------------------+
```

---

## 5-Minute Deployment Guide

### 1. Deploy the Rust Program on Solana Devnet (Solana Playground)
1. Open [https://beta.solpg.io/](https://beta.solpg.io/) and create a new **Anchor (Rust)** project.
2. Copy [`programs/sol_breach/src/lib.rs`](programs/sol_breach/src/lib.rs) into `src/lib.rs`.
3. Click **Build**, then **Deploy** on **Devnet** (airdrop Devnet SOL in Playground terminal with `solana airdrop 2`).
4. Copy your deployed **Program ID** and update `NEXT_PUBLIC_SOLANA_PROGRAM_ID`.
5. In Playground's **Test / Client** panel, run `initialize_arena(0)` once to initialize the `ArenaConfig` PDA.

### 2. Create the Supabase Table
1. Open your Supabase project → **SQL Editor**.
2. Paste and run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

### 3. Deploy to Vercel
1. Push this repository to a **public GitHub repo**.
2. Import the repo in **Vercel**, add the environment variables from `.env.example`, and deploy.
3. Visit `https://your-app.vercel.app/byte` and click **Run Byte Loop** to verify all live endpoints.

### 4. Register & Test on Byte Arena
1. Copy the auto-generated manifest from `https://your-app.vercel.app/byte` (or [`byte/sol-breach.md`](byte/sol-breach.md) with your Vercel domain).
2. Open [Byte Arena Games](https://app.bytearena.fun/games), choose **Upload a game**, and paste the manifest. Check the parsed actions and spectator iframe in the preview before saving.
3. Use **Play** to test a full match, including the extraction decision. Publish from **My games** once the run passes.

---

## Local Development & Verification

```bash
npm install
npm test        # Unit tests for deterministic game engine
npx tsc --noEmit
npm run build
npm run start
npm run test:byte
```
