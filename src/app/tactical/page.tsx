"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PublicKey, Transaction } from "@solana/web3.js";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Cpu,
  Eye,
  Flame,
  LogOut,
  Play,
  Radar,
  RefreshCw,
  Shield,
  ShieldCheck,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { ArenaBoard } from "@/components/ArenaBoard";
import { Navbar } from "@/components/Navbar";
import { RunHud } from "@/components/RunHud";
import { useSolanaWallet } from "@/components/SolanaProvider";
import { playSfx } from "@/lib/audio/sfx";
import type {
  AbilityKind,
  BytePublicState,
  Direction,
  FloorChoice,
  MoveLogEntry,
} from "@/lib/game/types";
import {
  buildSettleRunInstruction,
  buildStartRunInstruction,
  isCustomProgramConfigured,
} from "@/lib/solana/program";

export default function PlayPage() {
  const { publicKey, connected, sendTransaction } = useSolanaWallet();

  const [callsign, setCallsign] = useState("CaracasRunner");
  const [onChainMode, setOnChainMode] = useState(false);
  const [runId, setRunId] = useState<string | null>(null);
  const [state, setState] = useState<BytePublicState | null>(null);
  const [moveLog, setMoveLog] = useState<MoveLogEntry[]>([]);
  const [startTxSig, setStartTxSig] = useState<string | null>(null);
  const [settleTxSig, setSettleTxSig] = useState<string | null>(null);
  const [pendingSettleTxSig, setPendingSettleTxSig] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [settling, setSettling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(true);

  const customProgramReady = isCustomProgramConfigured();

  useEffect(() => {
    if (connected && customProgramReady) {
      setOnChainMode(true);
    }
  }, [connected, customProgramReady]);

  const handleStartRun = async () => {
    setError(null);
    setBusy(true);
    setSettleTxSig(null);
    setPendingSettleTxSig(null);
    setStartTxSig(null);

    try {
      let preRunId: string | undefined;
      let preSeed: number | undefined;
      let txSig: string | undefined;

      if (onChainMode && connected && publicKey && customProgramReady) {
        const randHex = Array.from(crypto.getRandomValues(new Uint8Array(6)))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        preRunId = `run_${randHex}`;
        preSeed = Math.floor(100_000 + Math.random() * 900_000_000);
        const ix = await buildStartRunInstruction({
          player: new PublicKey(publicKey),
          runId: preRunId,
          seed: preSeed,
          callsign: callsign.trim() || "Runner",
          isAiAgent: false,
          stakeWager: false,
        });
        txSig = await sendTransaction(new Transaction().add(ix));
        setStartTxSig(txSig);
      }

      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callsign: callsign.trim() || "Runner",
          playerWallet: connected ? publicKey : null,
          startTxSig: txSig,
          runId: preRunId,
          seed: preSeed,
        }),
      });
      const json = (await res.json()) as {
        runId: string;
        state: BytePublicState;
        moveLog: MoveLogEntry[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Failed to start run");

      setRunId(json.runId);
      setState(json.state);
      setMoveLog(json.moveLog || []);
      playSfx("clear", soundOn);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start run");
    } finally {
      setBusy(false);
    }
  };

  const dispatchAction = useCallback(
    async (payload: {
      action: "move" | "ability" | "choose" | "retreat";
      dir?: Direction;
      kind?: AbilityKind;
      choice?: FloorChoice;
    }) => {
      if (!runId || busy) return;
      setError(null);
      setBusy(true);
      try {
        const res = await fetch(`/api/runs/${runId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = (await res.json()) as {
          state?: BytePublicState;
          moveLog?: MoveLogEntry[];
          settleTxSig?: string | null;
          error?: string;
        };
        if (json.state) {
          setState(json.state);
          if (json.moveLog) setMoveLog(json.moveLog);
          if (json.settleTxSig) setSettleTxSig(json.settleTxSig);
        }
        if (!res.ok) {
          setError(json.error || "Invalid move");
          return;
        }

        const next = json.state!;
        if (next.status === "eliminated" || next.status === "retreated") {
          playSfx("dead", soundOn);
        } else if (next.status === "extracted" || next.status === "cleared") {
          playSfx("extract", soundOn);
        } else if (next.phase === "floor_clear") {
          playSfx("clear", soundOn);
        } else if (next.lastEvent.includes("RUG MINE")) {
          playSfx("rug", soundOn);
        } else if (next.lastEvent.includes("Looted Vault")) {
          playSfx("vault", soundOn);
        } else if (payload.kind === "scan_rugs") {
          playSfx("scan", soundOn);
        } else if (payload.kind === "hedge_shield") {
          playSfx("shield", soundOn);
        } else if (
          payload.kind === "mev_strike" ||
          next.lastEvent.includes("Slashed") ||
          next.lastEvent.includes("Struck")
        ) {
          playSfx("hit", soundOn);
        } else {
          playSfx("move", soundOn);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Action failed");
      } finally {
        setBusy(false);
      }
    },
    [busy, runId, soundOn]
  );

  const handleSettleOnChain = async () => {
    if (!runId || !state || !connected || !publicKey) return;
    setError(null);
    setSettling(true);
    try {
      let sig = pendingSettleTxSig;
      if (!sig) {
        const playerPk = new PublicKey(publicKey);
        const ix = await buildSettleRunInstruction({
          player: playerPk,
          signer: playerPk,
          runId,
          status: state.status,
          floorReached: state.maxFloorReached,
          finalScore: state.score,
          turnsTaken: state.turn,
          moveLog,
        });
        sig = await sendTransaction(new Transaction().add(ix));
        setPendingSettleTxSig(sig);
      }

      const response = await fetch(`/api/runs/${runId}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settleTxSig: sig }),
      });
      const receipt = await response.json() as { error?: string; settleTxSig?: string };
      if (!response.ok || !receipt.settleTxSig) {
        throw new Error(receipt.error || "No se pudo confirmar la liquidación. Reintenta.");
      }
      setSettleTxSig(receipt.settleTxSig);
      setPendingSettleTxSig(null);
      playSfx("extract", soundOn);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "On-chain settlement failed"
      );
    } finally {
      setSettling(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!state || state.phase === "finished") return;
      if (
        document.activeElement &&
        ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)
      ) {
        return;
      }

      if (state.phase === "active") {
        if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          e.preventDefault();
          dispatchAction({ action: "move", dir: "up" });
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          e.preventDefault();
          dispatchAction({ action: "move", dir: "down" });
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          dispatchAction({ action: "move", dir: "left" });
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          dispatchAction({ action: "move", dir: "right" });
        } else if (e.key === "1") {
          dispatchAction({ action: "ability", kind: "scan_rugs" });
        } else if (e.key === "2") {
          dispatchAction({ action: "ability", kind: "hedge_shield" });
        } else if (e.key === "3") {
          dispatchAction({ action: "ability", kind: "mev_strike" });
        } else if (e.key === "4") {
          dispatchAction({ action: "ability", kind: "overclock" });
        }
      } else if (state.phase === "floor_clear") {
        if (e.key === "e" || e.key === "E") {
          dispatchAction({ action: "choose", choice: "extract" });
        } else if (e.key === "b" || e.key === "B") {
          dispatchAction({ action: "choose", choice: "breach_deeper" });
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatchAction, state]);

  return (
    <div className="min-h-screen cyber-grid-bg">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        {/* Top Setup Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              maxLength={24}
              value={callsign}
              onChange={(e) => setCallsign(e.target.value)}
              placeholder="Callsign"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-mono text-white outline-none focus:border-emerald-400"
            />
            <button
              onClick={handleStartRun}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"
            >
              {runId ? (
                <RefreshCw className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {runId ? "New Breach" : "Start Breach"}
            </button>

            {connected && customProgramReady && (
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={onChainMode}
                  onChange={(e) => setOnChainMode(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 accent-emerald-400"
                />
                Sign Devnet <code className="text-emerald-300">start_run</code> (entrada gratuita)
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            {runId && (
              <Link
                href={`/watch/${runId}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/40 bg-purple-500/15 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
              >
                <Eye className="h-3.5 w-3.5" /> Open Spectator Screen
              </Link>
            )}
            <button
              onClick={() => setSoundOn((s) => !s)}
              className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white"
              title={soundOn ? "Mute SFX" : "Enable SFX"}
            >
              {soundOn ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        {!state ? (
          <div className="rounded-3xl border border-slate-800 bg-[#0b0e17]/90 p-8 text-center space-y-4">
            <h1 className="text-2xl font-black text-white">
              Caracas 2099: ¿Listo para entrar a la Bóveda?
            </h1>
            <p className="mx-auto max-w-xl text-sm text-slate-400">
              Inicias en <code className="text-emerald-300">(0,4)</code> y debes
              llegar al Teleférico en{" "}
              <code className="text-purple-300">(4,0)</code>. Usa{" "}
              <strong>WASD / Flechas</strong> para moverte,{" "}
              <strong>1–4</strong> para tus habilidades, alterna entre vista{" "}
              <strong>3D ISO / 2D</strong> y vigila tu{" "}
              <span className="text-amber-300">Radar de Bajones Eléctricos</span>.
            </p>
            <button
              onClick={handleStartRun}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-300"
            >
              <Play className="h-4 w-4" /> Iniciar Piso 1 · Mercado de Chacaíto
            </button>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-4">
              <ArenaBoard state={state} />

              {/* Controls */}
              {state.phase === "floor_clear" ? (
                <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 p-5 space-y-3">
                  <div className="text-sm font-black uppercase tracking-wide text-amber-300">
                    Floor {state.floor} Cleared! Make Your Call:
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      onClick={() =>
                        dispatchAction({ action: "choose", choice: "extract" })
                      }
                      disabled={busy}
                      className="rounded-xl bg-emerald-400 px-4 py-3 text-sm font-black text-slate-950 hover:bg-emerald-300"
                    >
                      EXTRACT NOW (+{100 * state.floor} Bonus) [E]
                    </button>
                    <button
                      onClick={() =>
                        dispatchAction({
                          action: "choose",
                          choice: "breach_deeper",
                        })
                      }
                      disabled={busy}
                      className="rounded-xl border border-purple-400 bg-purple-600/30 px-4 py-3 text-sm font-black text-purple-100 hover:bg-purple-600/50"
                    >
                      BREACH FLOOR {state.floor + 1} [B]
                    </button>
                  </div>
                </div>
              ) : state.phase === "finished" ? (
                <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">
                      Run Complete — {state.status.toUpperCase()}
                    </div>
                    <div className="text-xs text-slate-400">{state.summary}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {connected &&
                      customProgramReady &&
                      startTxSig &&
                      !settleTxSig && (
                        <button
                          onClick={handleSettleOnChain}
                          disabled={settling}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          {settling
                            ? "Confirmando..."
                            : pendingSettleTxSig
                              ? "Reintentar confirmación (sin duplicar TX)"
                              : "Liquidar prueba en Devnet"}
                        </button>
                      )}
                    <button
                      onClick={handleStartRun}
                      className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300"
                    >
                      Play Again
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* D-Pad */}
                  <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-4">
                    <div className="mb-2 text-[11px] font-mono uppercase text-slate-400">
                      Move / Melee Strike (WASD or Arrows)
                    </div>
                    <div className="mx-auto grid w-40 grid-cols-3 gap-1.5">
                      <div />
                      <button
                        onClick={() =>
                          dispatchAction({ action: "move", dir: "up" })
                        }
                        disabled={busy}
                        className="flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
                      >
                        <ArrowUp className="h-5 w-5" />
                      </button>
                      <div />
                      <button
                        onClick={() =>
                          dispatchAction({ action: "move", dir: "left" })
                        }
                        disabled={busy}
                        className="flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
                      >
                        <ArrowLeft className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() =>
                          dispatchAction({ action: "move", dir: "down" })
                        }
                        disabled={busy}
                        className="flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
                      >
                        <ArrowDown className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() =>
                          dispatchAction({ action: "move", dir: "right" })
                        }
                        disabled={busy}
                        className="flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
                      >
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Abilities */}
                  <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-4 space-y-2">
                    <div className="text-[11px] font-mono uppercase text-slate-400">
                      Abilities (Keys 1–4)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() =>
                          dispatchAction({
                            action: "ability",
                            kind: "scan_rugs",
                          })
                        }
                        disabled={busy || !state.canUseAbilities.scan_rugs}
                        className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-left text-xs font-semibold text-amber-200 disabled:opacity-35"
                      >
                        <Radar className="h-4 w-4 shrink-0" />
                        <span>[1] Radar Bajón</span>
                      </button>
                      <button
                        onClick={() =>
                          dispatchAction({
                            action: "ability",
                            kind: "hedge_shield",
                          })
                        }
                        disabled={busy || !state.canUseAbilities.hedge_shield}
                        className="flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-2 text-left text-xs font-semibold text-indigo-200 disabled:opacity-35"
                      >
                        <Shield className="h-4 w-4 shrink-0" />
                        <span>[2] Escudo (2 CU)</span>
                      </button>
                      <button
                        onClick={() =>
                          dispatchAction({
                            action: "ability",
                            kind: "mev_strike",
                          })
                        }
                        disabled={busy || !state.canUseAbilities.mev_strike}
                        className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 text-left text-xs font-semibold text-rose-200 disabled:opacity-35"
                      >
                        <Flame className="h-4 w-4 shrink-0" />
                        <span>[3] Catatumbo</span>
                      </button>
                      <button
                        onClick={() =>
                          dispatchAction({
                            action: "ability",
                            kind: "overclock",
                          })
                        }
                        disabled={busy || !state.canUseAbilities.overclock}
                        className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-2 text-left text-xs font-semibold text-cyan-200 disabled:opacity-35"
                      >
                        <Zap className="h-4 w-4 shrink-0" />
                        <span>[4] Guayoyo 1.5x</span>
                      </button>
                    </div>
                    <button
                      onClick={() => dispatchAction({ action: "retreat" })}
                      disabled={busy}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 py-1.5 text-xs text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Emergency Retreat
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <RunHud
                state={state}
                startTxSig={startTxSig}
                settleTxSig={settleTxSig}
              />

              {/* Quick Guide */}
              <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-4 text-xs text-slate-400 space-y-1.5">
                <div className="flex items-center gap-1.5 font-mono uppercase text-slate-300">
                  <Cpu className="h-3.5 w-3.5 text-purple-400" /> Guía Caracas 2099
                </div>
                <p>
                  • <strong className="text-slate-200">Radar Bajón (1 CU)</strong>
                  : ¡Turno gratis! Revela los Bajones Eléctricos del piso sin despertar enemigos.
                </p>
                <p>
                  • <strong className="text-slate-200">Rayo del Catatumbo (2 CU)</strong>
                  : Golpe de 4 dmg al enemigo más cercano (rango 2).
                </p>
                <p>
                  • <strong className="text-slate-200">Modo Guayoyo (2 CU)</strong>
                  : +3 HP y 1.5× multiplicador de puntos en tu próximo cofre o kill (hasta 10× en el Piso 5).
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
