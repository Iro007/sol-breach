"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Eye,
  Gamepad2,
  Radio,
  ShieldCheck,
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
        <section className="game-cover flex items-end overflow-hidden rounded-xl border border-[#6a5343] p-6 sm:items-center sm:p-12">
          <div className="max-w-lg space-y-4">
            <p className="game-kicker">Caracas · 2099</p>
            <h1 className="game-title text-6xl sm:text-8xl">SOL BREACH</h1>
            <p className="max-w-sm text-sm leading-relaxed text-[#f5e7ce] sm:text-base">
              Entra por Chacaíto y combate hasta el llano de El Silbón. Extrae tu botín o arriesga todo por el siguiente multiplicador.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/play" className="game-cta"><Gamepad2 size={17} /> Jugar</Link>
              <Link href="#partidas-byte" className="game-button" onClick={() => setFilter("ai")}><Radio size={17} /> Ver a Byte</Link>
            </div>
          </div>
        </section>
        {/* Leaderboard & Live Feed */}
        <section id="partidas-byte" className="scroll-mt-24 rounded-xl border border-[#6a5343] bg-[#14131a] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">
                Partidas y clasificación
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
              <Link href="/tactical" className="text-emerald-400 underline">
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
