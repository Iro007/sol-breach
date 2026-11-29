"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Transaction, PublicKey } from "@solana/web3.js";
import {
  CheckCircle2,
  Coins,
  Compass,
  ExternalLink,
  Heart,
  RotateCcw,
  Shield,
  Sparkles,
  Store,
  Trophy,
  Volume2,
  VolumeX,
  Wallet,
} from "lucide-react";
import {
  ACTION_HZ,
  ActionRun,
  RELICS,
  REGIONS,
  RelicId,
  choosePath,
  currentRoom,
  regionInfo,
  startRun,
  step,
} from "@/lib/game/action";
import { VIEW_HEIGHT, VIEW_WIDTH, paint } from "@/lib/game/actionView";
import { playSfx } from "@/lib/audio/sfx";
import { useSolanaWallet } from "@/components/SolanaProvider";
import {
  buildSettleRunInstruction,
  buildStartRunInstruction,
  getExplorerTxUrl,
  isCustomProgramConfigured,
} from "@/lib/solana/program";
import { isCocoWebView, loadCocoSession } from "@/lib/coco/client";
import type { MoveLogEntry, RunStatus } from "@/lib/game/types";

interface UiSnapshot {
  runId: string;
  seed: number;
  callsign: string;
  region: number;
  maxFloorReached: number;
  phase: "play" | "won" | "lost";
  outcome: "extracted" | "cleared" | "eliminated" | null;
  score: number;
  baseScore: number;
  kills: number;
  hp: number;
  maxHp: number;
  shield: number;
  coins: number;
  relics: RelicId[];
  roomKind: string;
  roomLabel: string;
  roomHint: string;
  roomCleared: boolean;
  moveLog: MoveLogEntry[];
}

function makeFreshSeed(): number {
  return Math.floor(100000 + Math.random() * 899999);
}

function makeFreshRunId(): string {
  return `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function toSnapshot(r: ActionRun): UiSnapshot {
  const room = currentRoom(r);
  return {
    runId: r.runId,
    seed: r.seed,
    callsign: r.callsign,
    region: r.region,
    maxFloorReached: r.maxFloorReached,
    phase: r.phase,
    outcome: r.outcome,
    score: r.score,
    baseScore: r.baseScore,
    kills: r.kills,
    hp: r.player.hp,
    maxHp: r.player.maxHp,
    shield: r.player.shield,
    coins: r.player.coins,
    relics: [...r.relics],
    roomKind: room.kind,
    roomLabel: room.label,
    roomHint: room.hint,
    roomCleared: room.cleared,
    moveLog: [...r.moveLog],
  };
}

export default function PlayPage() {
  const { publicKey, connected, connect, sendTransaction } = useSolanaWallet();
  const customProgramReady = isCustomProgramConfigured();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runRef = useRef<ActionRun>(startRun(104729, "ChamoRunner", makeFreshRunId()));
  const keysRef = useRef<Set<string>>(new Set());
  const mouseAimRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const dashQueuedRef = useRef(false);
  const joyRef = useRef<{ mx: number; my: number }>({ mx: 0, my: 0 });
  const touchShootRef = useRef<{ ax: number; ay: number }>({ ax: 0, ay: 0 });

  const [ui, setUi] = useState<UiSnapshot>(() => toSnapshot(runRef.current));
  const [callsign, setCallsign] = useState("ChamoRunner");
  const [soundOn, setSoundOn] = useState(true);
  const [volume, setVolume] = useState(0.55);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Solana Devnet & Leaderboard persistence state for active run
  const [startTxSig, setStartTxSig] = useState<string | null>(null);
  const [settleTxSig, setSettleTxSig] = useState<string | null>(null);
  const [pendingSettleTx, setPendingSettleTx] = useState<string | null>(null);
  const [savedToLeaderboard, setSavedToLeaderboard] = useState(false);
  const [txBusy, setTxBusy] = useState(false);
  const [txNotice, setTxNotice] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);
  const [cocoMode, setCocoMode] = useState(false);
  const [cocoAddress, setCocoAddress] = useState<string | null>(null);

  useEffect(() => {
    const hasParam =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("coco") === "1";
    const inBridge = isCocoWebView();
    if (!hasParam && !inBridge) return;
    setCocoMode(true);
    if (!inBridge) return;

    loadCocoSession()
      .then((coco) => {
        if (coco.address) setCocoAddress(coco.address);
        const cocoName =
          coco.user?.identity?.verifiedName ||
          coco.user?.firstName ||
          coco.user?.name;
        if (cocoName) {
          const clean = cocoName.trim().slice(0, 20);
          if (clean.length >= 2) {
            setCallsign(clean);
            runRef.current.callsign = clean;
          }
        }
      })
      .catch(() => {});
  }, []);

  const resetLocalRun = useCallback(
    (seed = makeFreshSeed(), customRunId = makeFreshRunId(), name = callsign) => {
      const fresh = startRun(seed, name.trim() || "ChamoRunner", customRunId);
      runRef.current = fresh;
      setUi(toSnapshot(fresh));
      setStartTxSig(null);
      setSettleTxSig(null);
      setPendingSettleTx(null);
      setSavedToLeaderboard(false);
      setTxNotice(null);
      setTxError(null);
    },
    [callsign]
  );

  // Sealed on-chain run start (optional 0 SOL entry fee, records Seed + PDA)
  const handleStartOnChain = useCallback(async () => {
    setTxError(null);
    setTxNotice(null);
    if (!connected || !publicKey) {
      await connect();
      return;
    }
    setTxBusy(true);
    try {
      const seed = makeFreshSeed();
      const runId = makeFreshRunId();
      const safeName = callsign.trim().slice(0, 20) || "ChamoRunner";
      const pk = new PublicKey(publicKey);
      const ix = await buildStartRunInstruction({
        player: pk,
        runId,
        seed,
        callsign: safeName,
        isAiAgent: false,
        stakeWager: false,
      });
      const sig = await sendTransaction(new Transaction().add(ix));

      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callsign: safeName,
          playerWallet: publicKey,
          startTxSig: sig,
          runId,
          seed,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo registrar el inicio en el servidor.");
      }

      resetLocalRun(seed, runId, safeName);
      setStartTxSig(sig);
      setTxNotice("Semilla sellada en Solana Devnet. ¡A brechar!");
    } catch (err) {
      setTxError(
        err instanceof Error ? err.message : "No se pudo sellar el inicio en Devnet."
      );
    } finally {
      setTxBusy(false);
    }
  }, [callsign, connect, connected, publicKey, resetLocalRun, sendTransaction]);

  // Finish on server (Supabase leaderboard) + settle on Solana Devnet (with retry-safe pendingSettleTx)
  const persistFinishedActionRun = useCallback(
    async (snap: UiSnapshot): Promise<void> => {
      const status: RunStatus =
        snap.outcome === "cleared"
          ? "cleared"
          : snap.outcome === "extracted"
            ? "extracted"
            : "eliminated";
      const reg = regionInfo(snap.region);
      const summary = `${status === "eliminated" ? "Caído" : "Asegurado"} en ${reg.name} (${reg.mult}×) · ${snap.score} pts · ${snap.relics.length} reliquias`;

      const res = await fetch(`/api/runs/${snap.runId}/finish-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callsign: snap.callsign,
          seed: snap.seed,
          playerWallet: publicKey ?? cocoAddress,
          status,
          floor: snap.region,
          maxFloorReached: snap.maxFloorReached,
          score: snap.score,
          kills: snap.kills,
          moveLog: snap.moveLog,
          summary,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar la partida en el servidor.");
      }
      setSavedToLeaderboard(true);
    },
    [cocoAddress, publicKey]
  );

  const handlePublishOrSettle = useCallback(async () => {
    setTxError(null);
    setTxNotice(null);
    const snap = toSnapshot(runRef.current);
    if (snap.phase === "play") return;

    setTxBusy(true);
    try {
      await persistFinishedActionRun(snap);

      // If run was NOT started on-chain, saving to Supabase Leaderboard completes the action cleanly.
      if (!startTxSig || !publicKey) {
        setTxNotice("Partida guardada en el Leaderboard global.");
        return;
      }

      // If run WAS started on-chain, settle_run on Devnet (or confirm existing pendingSettleTx without duplicate signing)
      let sig = pendingSettleTx;
      if (!sig) {
        const pk = new PublicKey(publicKey);
        const status: RunStatus =
          snap.outcome === "cleared"
            ? "cleared"
            : snap.outcome === "extracted"
              ? "extracted"
              : "eliminated";
        const ix = await buildSettleRunInstruction({
          player: pk,
          signer: pk,
          runId: snap.runId,
          status,
          floorReached: snap.maxFloorReached,
          finalScore: snap.score,
          turnsTaken: snap.moveLog.length,
          moveLog: snap.moveLog,
        });
        sig = await sendTransaction(new Transaction().add(ix));
        setPendingSettleTx(sig);
      }

      const confirmRes = await fetch(`/api/runs/${snap.runId}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature: sig }),
      });
      const confirmData = (await confirmRes.json()) as { error?: string };
      if (!confirmRes.ok) {
        throw new Error(
          confirmData.error ||
            "Transacción enviada a Devnet pero aún confirmando. Reintenta sin firmar de nuevo."
        );
      }

      setSettleTxSig(sig);
      setPendingSettleTx(null);
      setTxNotice("Récord liquidado y verificado en Solana Devnet.");
    } catch (err) {
      setTxError(err instanceof Error ? err.message : "Error al guardar o liquidar.");
    } finally {
      setTxBusy(false);
    }
  }, [pendingSettleTx, persistFinishedActionRun, publicKey, sendTransaction, startTxSig]);

  // Keyboard listeners
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k) &&
        document.activeElement?.tagName !== "INPUT"
      ) {
        e.preventDefault();
      }
      if ((k === "shift" || k === " ") && document.activeElement?.tagName !== "INPUT") {
        dashQueuedRef.current = true;
      }
      if (k === "enter" && runRef.current.phase !== "play") {
        resetLocalRun();
        return;
      }
      keysRef.current.add(k);
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [resetLocalRun]);

  // Fixed-timestep simulation + canvas render loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const DT = 1 / ACTION_HZ;
    let uiTimer = 0;
    let lastPhase = runRef.current.phase;

    const frame = (now: number) => {
      const elapsed = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += elapsed;

      const keys = keysRef.current;
      const typing = document.activeElement?.tagName === "INPUT";
      let mx = joyRef.current.mx;
      let my = joyRef.current.my;
      if (!typing) {
        if (keys.has("a")) mx -= 1;
        if (keys.has("d")) mx += 1;
        if (keys.has("w")) my -= 1;
        if (keys.has("s")) my += 1;
      }

      let ax = touchShootRef.current.ax;
      let ay = touchShootRef.current.ay;
      if (!typing) {
        if (keys.has("arrowleft")) ax -= 1;
        if (keys.has("arrowright")) ax += 1;
        if (keys.has("arrowup")) ay -= 1;
        if (keys.has("arrowdown")) ay += 1;
      }

      if (ax === 0 && ay === 0 && mouseAimRef.current.active) {
        const p = runRef.current.player;
        ax = mouseAimRef.current.x - p.x;
        ay = mouseAimRef.current.y - p.y;
      }

      const dash = dashQueuedRef.current;
      dashQueuedRef.current = false;

      while (acc >= DT) {
        step(runRef.current, { mx, my, ax, ay, dash }, DT);
        acc -= DT;
      }

      if (runRef.current.events.length > 0) {
        for (const ev of runRef.current.events) {
          playSfx(ev as Parameters<typeof playSfx>[0], soundOn, volume);
        }
        runRef.current.events = [];
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          paint(ctx, runRef.current, reducedMotion);
        }
      }

      uiTimer += elapsed;
      if (uiTimer >= 0.1 || runRef.current.phase !== lastPhase) {
        uiTimer = 0;
        lastPhase = runRef.current.phase;
        setUi(toSnapshot(runRef.current));
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion, soundOn, volume]);

  const reg = regionInfo(ui.region);
  const nextReg = ui.region < 5 ? regionInfo(ui.region + 1) : null;
  const inClearedBossRoom =
    ui.phase === "play" && ui.roomKind === "boss" && ui.roomCleared;

  const updateMouseAim = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseAimRef.current.x = ((e.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    mouseAimRef.current.y = ((e.clientY - rect.top) / rect.height) * VIEW_HEIGHT;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Top Bar: Identity, Quick Controls & Solana Devnet Entry */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-500/50 hover:text-white"
          >
            ← Arena
          </Link>
          {cocoMode && (
            <Link
              href="/coco"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              ← Coco App
            </Link>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                PISO {ui.region}/5 · {reg.mult}×
              </span>
              <h1 className="text-base font-black text-white sm:text-lg">
                {reg.name}
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              {ui.roomLabel} · {ui.roomHint}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {connected && publicKey ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {publicKey.slice(0, 4)}...{publicKey.slice(-4)}
            </span>
          ) : (
            <button
              onClick={connect}
              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-500/15 px-2.5 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
            >
              <Wallet className="h-3.5 w-3.5" />
              Billetera
            </button>
          )}
          {/* Audio controls */}
          <button
            onClick={() => setSoundOn((v) => !v)}
            className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300"
            title={soundOn ? "Silenciar sonido" : "Activar sonido"}
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volumen"
            className="w-16 accent-cyan-400"
          />
          <button
            onClick={() => setReducedMotion((v) => !v)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              reducedMotion
                ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200"
                : "border-slate-700 bg-slate-950 text-slate-400"
            }`}
          >
            Mov. reducido
          </button>
          <button
            onClick={() => resetLocalRun()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Nueva partida
          </button>
        </div>
      </div>

      {/* Main Arena + Dungeon Sidebar */}
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        {/* Interactive Canvas Column */}
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl">
            <canvas
              ref={canvasRef}
              tabIndex={0}
              width={VIEW_WIDTH}
              height={VIEW_HEIGHT}
              onMouseDown={(e) => {
                e.currentTarget.focus();
                if (e.button === 2) {
                  dashQueuedRef.current = true;
                  return;
                }
                mouseAimRef.current.active = true;
                updateMouseAim(e);
              }}
              onMouseMove={updateMouseAim}
              onMouseUp={() => {
                mouseAimRef.current.active = false;
              }}
              onMouseLeave={() => {
                mouseAimRef.current.active = false;
              }}
              onContextMenu={(e) => e.preventDefault()}
              className="aspect-[860/520] w-full cursor-crosshair select-none touch-none outline-none"
            />

            {/* Direct Quick-Choice Buttons when Boss is cleared (in addition to walking through North Doors!) */}
            {inClearedBossRoom && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/95 px-4 py-2.5">
                <div className="text-xs text-slate-200">
                  <span className="font-bold text-amber-300">¡Jefe vencido!</span>{" "}
                  Camina hacia el Teleférico/Portal arriba o elige directo:
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => choosePath(runRef.current, "extract")}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    EXTRAER ({reg.mult}× · {ui.score} pts)
                  </button>
                  {nextReg && (
                    <button
                      onClick={() => choosePath(runRef.current, "next")}
                      className="rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30"
                    >
                      BAJAR AL PISO {ui.region + 1} ({nextReg.mult}×)
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Game Over / Victory Overlay */}
            {ui.phase !== "play" && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm">
                <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center shadow-2xl">
                  <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-amber-300">
                    {ui.phase === "won" ? (
                      <>
                        <Trophy className="h-3.5 w-3.5 text-amber-400" />
                        {ui.outcome === "cleared"
                          ? "¡BRECHA COMPLETADA · 10×!"
                          : `EXTRACCIÓN SEGURA · ${reg.mult}×`}
                      </>
                    ) : (
                      <>CAÍDO EN {reg.name.toUpperCase()}</>
                    )}
                  </div>

                  <div className="text-4xl font-black text-white">
                    {ui.score.toLocaleString()} pts
                  </div>
                  <p className="text-xs text-slate-400">
                    Piso máximo: {ui.maxFloorReached}/5 · Bajas: {ui.kills} ·
                    Chavitos: {ui.coins} · Reliquias: {ui.relics.length}
                  </p>

                  {/* On-chain Settlement / Leaderboard Action */}
                  <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-left">
                    {startTxSig && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-emerald-300">Inicio en Devnet:</span>
                        <a
                          href={getExplorerTxUrl(startTxSig)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-cyan-300 underline"
                        >
                          {startTxSig.slice(0, 8)}...
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}

                    {settleTxSig ? (
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Liquidado en Explorer:
                        </span>
                        <a
                          href={getExplorerTxUrl(settleTxSig)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-emerald-300 underline"
                        >
                          {settleTxSig.slice(0, 8)}...
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ) : (
                      <button
                        onClick={handlePublishOrSettle}
                        disabled={txBusy || (!startTxSig && savedToLeaderboard)}
                        className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
                      >
                        {txBusy
                          ? "Procesando..."
                          : pendingSettleTx
                            ? "Reintentar confirmación en Devnet (sin duplicar TX)"
                            : startTxSig
                              ? "Liquidar récord en Solana Devnet"
                              : savedToLeaderboard
                                ? "Guardado en Leaderboard ✓"
                                : "Publicar récord en Leaderboard"}
                      </button>
                    )}

                    {txNotice && (
                      <p className="text-[11px] text-emerald-300">{txNotice}</p>
                    )}
                    {txError && (
                      <p className="text-[11px] text-rose-300">{txError}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <button
                      onClick={() => resetLocalRun()}
                      className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      Jugar otra (Enter)
                    </button>
                    <Link
                      href="/#partidas-byte"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/50"
                    >
                      Ver Leaderboard
                    </Link>
                    <Link
                      href="/coco"
                      className="rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      Retar en Coco
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Touch Controls */}
          <div className="grid grid-cols-3 gap-2 sm:hidden">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-2">
              <div />
              <button
                onTouchStart={() => (joyRef.current.my = -1)}
                onTouchEnd={() => (joyRef.current.my = 0)}
                className="rounded bg-slate-800 py-2 text-xs font-bold text-white"
              >
                ↑
              </button>
              <div />
              <button
                onTouchStart={() => (joyRef.current.mx = -1)}
                onTouchEnd={() => (joyRef.current.mx = 0)}
                className="rounded bg-slate-800 py-2 text-xs font-bold text-white"
              >
                ←
              </button>
              <button
                onTouchStart={() => (joyRef.current.my = 1)}
                onTouchEnd={() => (joyRef.current.my = 0)}
                className="rounded bg-slate-800 py-2 text-xs font-bold text-white"
              >
                ↓
              </button>
              <button
                onTouchStart={() => (joyRef.current.mx = 1)}
                onTouchEnd={() => (joyRef.current.mx = 0)}
                className="rounded bg-slate-800 py-2 text-xs font-bold text-white"
              >
                →
              </button>
            </div>
            <button
              onTouchStart={() => {
                dashQueuedRef.current = true;
              }}
              className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 font-bold text-cyan-200"
            >
              ESQUIVA
            </button>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-2">
              <div />
              <button
                onTouchStart={() => (touchShootRef.current.ay = -1)}
                onTouchEnd={() => (touchShootRef.current.ay = 0)}
                className="rounded bg-rose-900/60 py-2 text-xs font-bold text-white"
              >
                ▲
              </button>
              <div />
              <button
                onTouchStart={() => (touchShootRef.current.ax = -1)}
                onTouchEnd={() => (touchShootRef.current.ax = 0)}
                className="rounded bg-rose-900/60 py-2 text-xs font-bold text-white"
              >
                ◀
              </button>
              <button
                onTouchStart={() => (touchShootRef.current.ay = 1)}
                onTouchEnd={() => (touchShootRef.current.ay = 0)}
                className="rounded bg-rose-900/60 py-2 text-xs font-bold text-white"
              >
                ▼
              </button>
              <button
                onTouchStart={() => (touchShootRef.current.ax = 1)}
                onTouchEnd={() => (touchShootRef.current.ax = 0)}
                className="rounded bg-rose-900/60 py-2 text-xs font-bold text-white"
              >
                ▶
              </button>
            </div>
          </div>

          {/* 5-Region Push-Your-Luck Route Bar */}
          <div className="grid grid-cols-5 gap-2">
            {REGIONS.map((r) => {
              const active = r.n === ui.region;
              const passed = r.n < ui.region;
              return (
                <div
                  key={r.n}
                  className={`rounded-xl border px-2.5 py-2 text-xs transition ${
                    active
                      ? "border-amber-400/70 bg-amber-500/15 text-amber-100"
                      : passed
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                        : "border-slate-800 bg-slate-900/60 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                    <span>P{r.n}</span>
                    <span>{r.mult}×</span>
                  </div>
                  <div className="truncate font-semibold">{r.tag.split("·")[0]}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Sidebar: Solana Devnet Verification, Live Stats, Relics & Venezuelan Guide */}
        <aside className="space-y-3">
          {/* Solana Devnet On-Chain Verification Box */}
          <div className="space-y-2.5 rounded-2xl border border-purple-500/30 bg-slate-900/80 p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-300">
                <Wallet className="h-3.5 w-3.5" />
                Solana Devnet (Opcional)
              </span>
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                {customProgramReady ? "Anchor Live" : "Local"}
              </span>
            </div>

            <input
              value={callsign}
              onChange={(e) => {
                const next = e.target.value;
                setCallsign(next);
                runRef.current.callsign = next.trim().slice(0, 20) || "ChamoRunner";
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.currentTarget.blur();
                  canvasRef.current?.focus();
                }
              }}
              maxLength={20}
              placeholder="Tu alias (ej: CatireSOL)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
            />

            {startTxSig ? (
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-2 text-[11px] text-emerald-200">
                <div className="font-semibold">Run sellada on-chain</div>
                <a
                  href={getExplorerTxUrl(startTxSig)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-cyan-300 underline"
                >
                  TX {startTxSig.slice(0, 10)}...
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ) : (
              <button
                onClick={handleStartOnChain}
                disabled={txBusy}
                className="w-full rounded-xl bg-purple-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-purple-500 disabled:opacity-50"
              >
                {txBusy
                  ? "Firmando en Devnet..."
                  : connected
                    ? "Sellar nueva run en Devnet (0 SOL)"
                    : "Conectar billetera para sellar en Devnet"}
              </button>
            )}

            <p className="text-[11px] leading-relaxed text-slate-400">
              Juega directo sin cartera cuando quieras. Con Phantom/Solflare sellas la
              semilla al empezar y registras el récord verificable en Solana Explorer al extraer.
            </p>
            {txError && ui.phase === "play" && (
              <p className="text-[11px] text-rose-300">{txError}</p>
            )}
          </div>

          {/* Runner Live Stats */}
          <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 text-xs">
            <div className="flex items-center justify-between font-semibold text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-cyan-400" />
                Estado de la Mazmorra
              </span>
              <span className="font-mono text-amber-300">{ui.score} pts</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-lg bg-slate-950 p-2">
                <div className="inline-flex items-center gap-1 text-rose-300">
                  <Heart className="h-3 w-3" />
                  {ui.hp}/{ui.maxHp}
                </div>
                <div className="text-[10px] text-slate-500">Vida</div>
              </div>
              <div className="rounded-lg bg-slate-950 p-2">
                <div className="inline-flex items-center gap-1 text-amber-300">
                  <Coins className="h-3 w-3" />
                  {ui.coins}
                </div>
                <div className="text-[10px] text-slate-500">Chavitos</div>
              </div>
              <div className="rounded-lg bg-slate-950 p-2">
                <div className="inline-flex items-center gap-1 text-yellow-300">
                  <Shield className="h-3 w-3" />
                  {ui.shield}
                </div>
                <div className="text-[10px] text-slate-500">Escudo</div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-300">
              <Store className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                En el mapa arriba a la derecha, <strong>$</strong> marca{" "}
                <strong>La Bodega del Pana</strong> (Arepa + Reliquia) y{" "}
                <strong>☠</strong> al jefe.
              </span>
            </div>
          </div>

          {/* Equipped Venezuelan Cultural Relics */}
          <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Reliquias Criollas ({ui.relics.length})
              </span>
              <Link href="/tactical" className="text-[10px] text-slate-400 hover:text-cyan-300">
                Modo Táctico 5×5 →
              </Link>
            </div>
            {ui.relics.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                Despeja el callejón norte y entra a <strong>La Bodega del Pana</strong>{" "}
                para recoger tu primera reliquia gratis en el Piso 1.
              </p>
            ) : (
              <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {ui.relics.map((id) => {
                  const def = RELICS[id];
                  return (
                    <div
                      key={id}
                      className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-100">
                        <span style={{ color: def.badgeColor }}>{def.name}</span>
                        <span className="text-[9px] font-normal text-slate-500">
                          {def.regionTag}
                        </span>
                      </div>
                      <p className="text-slate-400">{def.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
