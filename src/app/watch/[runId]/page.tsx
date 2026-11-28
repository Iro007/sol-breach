"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertCircle, Radio, Skull, Sparkles, Trophy } from "lucide-react";
import { ArenaBoard } from "@/components/ArenaBoard";
import { RunHud } from "@/components/RunHud";
import type { BytePublicState } from "@/lib/game/types";

interface RunApiPayload {
  id: string;
  isAiAgent: boolean;
  startTxSig: string | null;
  settleTxSig: string | null;
  state: BytePublicState;
}

export default function WatchRunPage() {
  const params = useParams<{ runId: string }>();
  const runId = params?.runId;
  const [data, setData] = useState<RunApiPayload | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!runId) return;
    let active = true;

    const poll = async () => {
      try {
        const res = await fetch(`/api/runs/${runId}`, { cache: "no-store" });
        if (res.status === 404) {
          if (active) setNotFound(true);
          return;
        }
        if (!res.ok) return;
        const json = (await res.json()) as RunApiPayload;
        if (active) {
          setData(json);
          setNotFound(false);
        }
      } catch {
        // Keep polling unconditionally for Byte broadcast iframe
      }
    };

    poll();
    // Poll unconditionally (never gated on document.hidden per Byte Arena spec)
    const timer = setInterval(poll, 1200);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [runId]);

  if (notFound) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#06070c] p-6 text-slate-300">
        <div className="flex items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-6 py-4">
          <AlertCircle className="h-5 w-5 text-rose-400" />
          <span className="font-mono text-sm">
            Run <strong>{runId}</strong> not found.
          </span>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#06070c] p-6 text-slate-400">
        <div className="flex items-center gap-2 font-mono text-sm">
          <Radio className="h-4 w-4 animate-pulse text-emerald-400" />
          Connecting to SOL BREACH telemetry...
        </div>
      </div>
    );
  }

  const { state } = data;
  const isWin = state.status === "extracted" || state.status === "cleared";
  const isLoss =
    state.status === "eliminated" || state.status === "retreated";

  return (
    <div className="min-h-screen bg-[#06070c] cyber-grid-bg p-3 sm:p-5">
      <div className="mx-auto max-w-4xl space-y-3">
        {/* Compact Stream Header */}
        <div className="overflow-hidden rounded-xl border border-[#6a5343] bg-[#14131a]">
          <div className="venezuela-accent w-full opacity-80" />
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
              <span className="game-title text-lg">
                SOL BREACH · CARACAS 2099
              </span>
              <span className="rounded border border-purple-500/40 bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-purple-300">
                {state.phase === "finished" ? "RUN COMPLETE" : data.isAiAgent ? "BYTE LIVE" : "SPECTATOR"}
              </span>
            </div>
            <span className="font-mono text-xs text-slate-500">{data.id}</span>
          </div>
        </div>

        {/* Dramatic Decision / Outcome Banner */}
        {state.phase === "floor_clear" && (
          <div className="flex items-center justify-between rounded-xl border border-amber-400/60 bg-amber-500/15 px-4 py-3 text-amber-200 shadow-lg">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 animate-pulse text-amber-300" />
              <div>
                <div className="text-sm font-black uppercase tracking-wide">
                  FLOOR {state.floor} CLEARED — DECISION POINT
                </div>
                <div className="text-xs text-amber-100/80">
                  Will {state.callsign} EXTRACT {state.score} pts or BREACH
                  DEEPER to Floor {state.floor + 1}?
                </div>
              </div>
            </div>
          </div>
        )}

        {isWin && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-400/60 bg-emerald-500/15 px-4 py-3 text-emerald-200">
            <Trophy className="h-6 w-6 text-emerald-300" />
            <div>
              <div className="text-sm font-black uppercase tracking-wide">
                {state.status === "cleared"
                  ? "CITADEL CLEARED! ALL 5 FLOORS CONQUERED"
                  : `EXTRACTED SAFELY ON FLOOR ${state.floor}`}
              </div>
              <div className="text-xs text-emerald-100/80">
                Final Score: {state.score.toLocaleString()} pts in {state.turn}{" "}
                turns
              </div>
            </div>
          </div>
        )}

        {isLoss && (
          <div className="flex items-center gap-3 rounded-xl border border-rose-500/60 bg-rose-500/15 px-4 py-3 text-rose-200">
            <Skull className="h-6 w-6 text-rose-400" />
            <div>
              <div className="text-sm font-black uppercase tracking-wide">
                RUN {state.status.toUpperCase()} ON FLOOR {state.floor}
              </div>
              <div className="text-xs text-rose-100/80">{state.summary}</div>
            </div>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-[1.25fr_1fr]">
          <ArenaBoard state={state} compact defaultMode="2d" />
          <RunHud
            state={state}
            startTxSig={data.startTxSig}
            settleTxSig={data.settleTxSig}
          />
        </div>
      </div>
    </div>
  );
}
