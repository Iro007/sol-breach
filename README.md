# SOL BREACH: Caracas 2099

> **A Venezuelan folklore action roguelike with a tactical arena for Byte and Solana Devnet.**
> Built solo at the Caracas Build Station for the **Dev3pack Global Hackathon**.  
> **Live App:** https://sol-breach.vercel.app  
> **Demo Video:** https://youtu.be/0X_j1tWtWK4  
> **Byte Hub & Simulator:** https://sol-breach.vercel.app/byte

## Game modes

- **Action Dungeon (`/play`)**: Binding-of-Isaac-style 20-room run across 5 Venezuelan states (`1× → 1.5× → 2.5× → 5× → 10×`: Caracas/Chacaíto & Tuy, Niebla de La Sayona, Sorte & Barlovento, Relámpago del Catatumbo, Llano Adentro / El Silbón). Features 4 connected rooms per floor (`Entry`, `Combat`, **La Bodega del Pana**, `Boss`), 4-frame animated hero sprites (`public/art/runner-f0..f3.webp`), 12 Venezuelan cultural & folklore relics (`Bate de Béisbol LVBP`, `Tambor de Barlovento`, `Prisma Cinético`, `Máscara de Diablo de Yare`, `Arepa Reina Pepiada`, `Malta Bien Fría`, `Cuatro Llanero`, etc.), Chavito coin drops, push-your-luck North extraction doors, and optional Solana Devnet `start_run` / `settle_run` receipt settlement. Move with WASD, aim/fire with Arrow keys or mouse, and dodge with Shift (touch controls included).
- **Tactical & Byte Arena (`/tactical`, `/byte`, `/watch/[runId]`)**: Turn-based 5×5 tactical board powering the Byte Arena HTTP agent contract (`GET /api/byte/manifest`, `/api/byte/*`), embeddable CSP spectator view, and Phantom/Solflare Devnet settlement.
- **Coco Wallet Mini App (`/coco`)**: Built with `@cocowallet/miniapp-sdk` + Coco UI Kit (`#181818`, `#00AF71`, Poppins) featuring Polygon USDC payments with `requiredFunds` auto-swap, native contact picker challenges (`MiniApp.pickContact`), ERC-6492/1271 smart-account signature verification (`/api/coco/verify` via `viem`), push notifications opt-in, and develop catalog listing (`slug: sol-breach`).

The hackathon upgrade added multi-frame animated runner sprites, 100% Venezuelan illustrated props & enemies (`public/art`), seeded fixed-step dungeon simulation, and multi-channel persistence.

## Targeted Hackathon Tracks & Verified Runs
- **Solana — Best App Overall** (`Anchor` Rust program + Devnet settlement) — Live human run settled on-chain ([`run_dev_mx1aon4w`](https://sol-breach.vercel.app/watch/run_dev_mx1aon4w) · [`start_run`](https://explorer.solana.com/tx/2cXJVW5wotce8tCYJYmtBSWRQJsrSqj6w8nFtUccFBjKchScNmS1xwPFE4PVtr3obZ5MJHxosuMCPbgrZGBabVpK?cluster=devnet) · [`settle_run`](https://explorer.solana.com/tx/3GX9YoVfqhsJCKBCVWGAowqWYMExKoQwkkkPbqFAqsYpvqGhCsNxw5sXR14tPi9FcvFx6nTNjhHvQpeFc2DrFQB8?cluster=devnet))
- **Dev3pack Local Track — Venezuela** (Caracas Build Station + Coco Wallet Superapp track)
- **Byte — Best Solana Game** — Live AI match verified (`run_1b7ef225dd9d` / [`s_185eae09` Replay](https://app.bytearena.fun/replay/s_185eae09) · [Devnet TX](https://solscan.io/tx/5a32ViGYPWtAkS1NUAqMssdomZErKD6272UFCsJ7Qwp4sYHPtyxeBmscAiMJ7c5o8RepkVSfkpPqKm4231j9X5Xw?cluster=devnet))
- **Supabase** — Persistent run state, optimistic turn locking, and live leaderboards at `/#partidas-byte`
- **Coco Wallet Superapp Challenge** — `/coco` integrated via `@cocowallet/miniapp-sdk` & `@cocowallet/miniapp-mcp` (`id: sol-breach`)

---

## Solana Program (Devnet)
- **Source:** [`programs/sol_breach/src/lib.rs`](programs/sol_breach/src/lib.rs)
- **IDL:** [`idl/sol_breach.json`](idl/sol_breach.json)
- **Program ID (Devnet):** `D8SxqMCjXCdeQ7qZNqPZjeQNLk1XQEKSi7j1DDEJHS1A` ([Explorer](https://explorer.solana.com/address/D8SxqMCjXCdeQ7qZNqPZjeQNLk1XQEKSi7j1DDEJHS1A?cluster=devnet))
- **Deploy TX:** `3pTrU4z46LDmQXf7rN2sh8BDDtu53ipdxMPf2TRqqEWzRrEUq8cXAUHmxDizxjdt96FF3psuQwoA5Ri6qMtVN8vg` ([Explorer](https://explorer.solana.com/tx/3pTrU4z46LDmQXf7rN2sh8BDDtu53ipdxMPf2TRqqEWzRrEUq8cXAUHmxDizxjdt96FF3psuQwoA5Ri6qMtVN8vg?cluster=devnet))
- **Initialize Arena TX (`arenaConfig`: `B4NnzZMLbn6gwbxmVAkwgp8BXwyawRwVyne3NANuUdC1`):** `63csgr36bV9s9Pj35G2U4SPUT2hx86fVXwPw4ZASxTiyk9LumVCWPvM35W1CnGiCn2ToxzThA3117pETEaUqsiNR` ([Explorer](https://explorer.solana.com/tx/63csgr36bV9s9Pj35G2U4SPUT2hx86fVXwPw4ZASxTiyk9LumVCWPvM35W1CnGiCn2ToxzThA3117pETEaUqsiNR?cluster=devnet))
- **Verified Human Run (`run_dev_mx1aon4w` · 180 pts):** [`start_run`](https://explorer.solana.com/tx/2cXJVW5wotce8tCYJYmtBSWRQJsrSqj6w8nFtUccFBjKchScNmS1xwPFE4PVtr3obZ5MJHxosuMCPbgrZGBabVpK?cluster=devnet) (`2cXJVW5w...`) · [`settle_run`](https://explorer.solana.com/tx/3GX9YoVfqhsJCKBCVWGAowqWYMExKoQwkkkPbqFAqsYpvqGhCsNxw5sXR14tPi9FcvFx6nTNjhHvQpeFc2DrFQB8?cluster=devnet) (`3GX9YoVf...`) · [Watch Replay](https://sol-breach.vercel.app/watch/run_dev_mx1aon4w)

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
