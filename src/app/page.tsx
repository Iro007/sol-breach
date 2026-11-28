"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Cpu,
  Database,
  Eye,
  Gamepad2,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";

interface RunItem {
  id: string;
  callsign: string;
  isAiAgent: boolean;
  status: string;
  phase: string;
  floor: number;
  maxFloorReached: number;
  turn: number;
  score: number;
  startTxSig: string | null;
  settleTxSig: string | null;
  updatedAt: string;
}

export default function HomePage() {
  const [runs, setRuns] = useState<RunItem[]>([]);
  const [filter, setFilter] = useState<"all" | "ai" | "human">("all");
  const [sort, setSort] = useState<"score" | "recent">("score");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(
          `/api/runs?type=${filter}&sort=${sort}&limit=16`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as { runs?: RunItem[] };
        if (active && data.runs) {
          setRuns(data.runs);
        }
      } catch {
        // Ignore transient errors
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    const id = setInterval(load, 4000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [filter, sort]);

  return (
    <div className="min-h-screen cyber-grid-bg">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-10">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0e1320] via-[#090b13] to-[#110b1d] p-6 sm:p-10 shadow-2xl">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Dev3pack Solana Hackathon • Byte Arena + Anchor + Supabase
            </div>

            <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl">
              Breach the{" "}
              <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-purple-400 bg-clip-text text-transparent">
                MEV Citadel.
              </span>{" "}
              Extract or Risk It All.
            </h1>

            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              A 5-floor tactical roguelike built for{" "}
              <strong className="text-white">Byte AI streamer agents</strong>{" "}
              and <strong className="text-white">Solana Devnet players</strong>.
              Dodge hidden Rug Mines with your proximity radar, outsmart
              Sandwich Bots &amp; the Floor 5 MEV Whale Boss, and decide at
              every portal: <span className="text-emerald-300">EXTRACT</span>{" "}
              your loot safely or{" "}
              <span className="text-purple-300">BREACH DEEPER</span> up to
              7.0x.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/play"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
              >
                <Gamepad2 className="h-4 w-4" />
                Play Live in Browser
              </Link>
              <Link
                href="/byte"
                className="inline-flex items-center gap-2 rounded-xl border border-purple-400/50 bg-purple-500/15 px-5 py-3 text-sm font-bold text-purple-200 transition hover:bg-purple-500/25"
              >
                <Radio className="h-4 w-4" />
                Byte Arena Manifest &amp; Tester
              </Link>
            </div>
          </div>
        </section>

        {/* Architecture Pillars */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/90 p-5">
            <Cpu className="mb-2 h-6 w-6 text-emerald-400" />
            <h2 className="font-bold text-white">Anchor Rust Program</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Deterministic seeds, PDA Vault escrow, and verifiable{" "}
              <code className="text-emerald-300">settle_run</code> proofs on
              Solana Devnet.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/90 p-5">
            <Bot className="mb-2 h-6 w-6 text-purple-400" />
            <h2 className="font-bold text-white">Native Byte Arena HTTP API</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Complete JSON state + ASCII grid + live{" "}
              <code className="text-purple-300">/watch/[runId]</code>{" "}
              spectator screen with CSP iframe embedding &amp; bets.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/90 p-5">
            <Database className="mb-2 h-6 w-6 text-cyan-400" />
            <h2 className="font-bold text-white">Supabase Persistence</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Sticky run histories, optimistic turn concurrency control, and
              real-time AI vs. Human leaderboards.
            </p>
          </div>
        </section>

        {/* Leaderboard & Live Feed */}
        <section className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">
                Citadel Leaderboard &amp; Live Runs
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex rounded-lg border border-slate-800 bg-slate-900/80 p-0.5">
                {(["all", "ai", "human"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilter(t)}
                    className={`rounded-md px-2.5 py-1 font-medium capitalize transition ${
                      filter === t
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {t === "ai" ? "Byte AI" : t}
                  </button>
                ))}
              </div>
              <div className="flex rounded-lg border border-slate-800 bg-slate-900/80 p-0.5">
                {(["score", "recent"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSort(s)}
                    className={`rounded-md px-2.5 py-1 font-medium capitalize transition ${
                      sort === s
                        ? "bg-purple-500/20 text-purple-300"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {s === "score" ? "Top Score" : "Recent"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Loading Citadel telemetry...
            </div>
          ) : runs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center text-sm text-slate-400">
              No runs recorded yet.{" "}
              <Link href="/play" className="text-emerald-400 underline">
                Start the first breach
              </Link>{" "}
              or run the Byte Simulator!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-500">
                    <th className="py-2.5 pr-3">Operative</th>
                    <th className="py-2.5 pr-3">Mode</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Floor</th>
                    <th className="py-2.5 pr-3">Score</th>
                    <th className="py-2.5 pr-3">On-Chain</th>
                    <th className="py-2.5 text-right">Spectate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {runs.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-900/40">
                      <td className="py-3 pr-3 font-semibold text-white">
                        {r.callsign}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-mono ${
                            r.isAiAgent
                              ? "bg-purple-500/15 text-purple-300"
                              : "bg-cyan-500/15 text-cyan-300"
                          }`}
                        >
                          {r.isAiAgent ? (
                            <Bot className="h-3 w-3" />
                          ) : (
                            <User className="h-3 w-3" />
                          )}
                          {r.isAiAgent ? "BYTE AI" : "HUMAN"}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs uppercase">
                        <span
                          className={
                            r.status === "extracted" || r.status === "cleared"
                              ? "text-emerald-400"
                              : r.status === "active"
                                ? "text-cyan-300"
                                : "text-rose-400"
                          }
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-300">
                        F{r.maxFloorReached}/5
                      </td>
                      <td className="py-3 pr-3 font-mono font-bold text-amber-300">
                        {r.score.toLocaleString()}
                      </td>
                      <td className="py-3 pr-3">
                        {r.settleTxSig || r.startTxSig ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                            <ShieldCheck className="h-3.5 w-3.5" /> Devnet
                          </span>
                        ) : (
                          <span className="text-xs text-slate-600">—</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/watch/${r.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
                        >
                          <Eye className="h-3.5 w-3.5" /> Watch
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
