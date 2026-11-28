"use client";

import { useId, useState } from "react";
import { AlertTriangle, Box, Grid2x2 } from "lucide-react";
import type { BytePublicState } from "@/lib/game/types";
import { ARENA_ART } from "@/lib/game/actionView";

interface ArenaBoardProps {
  state: BytePublicState;
  compact?: boolean;
  defaultMode?: "3d" | "2d";
}

function AvilaSkylineBanner({
  floor,
  floorName,
  multiplier,
}: {
  floor: number;
  floorName: string;
  multiplier: number;
}) {
  const gradientId = useId();

  return (
    <div className="relative mb-3 overflow-hidden rounded-xl border border-slate-800/90 bg-gradient-to-r from-[#0a0f1f] via-[#130d24] to-[#081519] px-3.5 py-2.5">
      {/* Cerro El Avila + Torres Parque Central silhouette */}
      <svg
        viewBox="0 0 400 54"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#facc15" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#9945ff" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        {/* Mountain ridge (Cerro El Avila) */}
        <path
          d="M0,54 L0,36 L48,20 L105,30 L168,10 L232,26 L295,12 L352,24 L400,18 L400,54 Z"
          fill={`url(#${gradientId})`}
          fillOpacity="0.22"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.2"
        />
        {/* Twin Towers of Parque Central */}
        <rect x="172" y="18" width="9" height="36" fill="#0f172a" stroke="#38bdf8" strokeWidth="0.8" />
        <rect x="184" y="18" width="9" height="36" fill="#0f172a" stroke="#38bdf8" strokeWidth="0.8" />
        {/* Teleferico cable */}
        <line x1="250" y1="30" x2="352" y2="10" stroke="#a855f7" strokeWidth="0.9" strokeDasharray="3 2" />
      </svg>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300/90">
            CARACAS 2099 · SECTOR {floor}/{5}
          </div>
          <div className="text-sm font-black tracking-wide text-white sm:text-base">
            {floorName}
          </div>
        </div>
        <span className="rounded-lg border border-purple-400/50 bg-purple-500/20 px-2.5 py-1 font-mono text-xs font-black text-purple-200 shadow">
          {multiplier.toFixed(1)}x LOOT
        </span>
      </div>
    </div>
  );
}

function RunnerSprite({ overclocked }: { overclocked: boolean }) {
  return (
    <div className="relative flex flex-col items-center">
      <svg viewBox="0 0 36 36" className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true">
        <circle cx="18" cy="18" r="14" fill="#064e3b" stroke="#14f195" strokeWidth="2" />
        <path d="M10 15 L26 15 L24 21 L12 21 Z" fill="#00d4ff" />
        <path d="M12 25 C14 23, 22 23, 24 25" stroke="#facc15" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <span className="mt-0.5 text-[9px] font-black tracking-wider text-emerald-300">
        TÚ
      </span>
      {overclocked && (
        <span className="absolute -right-2 -top-1 rounded bg-amber-400 px-1 text-[8px] font-black text-slate-950">
          1.5x
        </span>
      )}
    </div>
  );
}

function SentinelSprite({
  type,
  hp,
  maxHp,
}: {
  type: string;
  hp: number;
  maxHp: number;
}) {
  const isBoss = type === "mev_whale_boss";
  const label = isBoss
    ? "EL SILBÓN"
    : type === "validator_turret"
      ? "CANTV-X"
      : type === "liquidation_drone"
        ? "ALCABALA"
        : "MOTO-BOT";

  return (
    <div className="flex flex-col items-center text-center">
      {isBoss ? (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          {/* Sombrero llanero cibernético */}
          <ellipse cx="18" cy="14" rx="14" ry="4" fill="#d946ef" opacity="0.9" />
          <path d="M11 13 L14 6 L22 6 L25 13 Z" fill="#a21caf" stroke="#f0abfc" strokeWidth="1.2" />
          <circle cx="15" cy="19" r="2" fill="#facc15" />
          <circle cx="21" cy="19" r="2" fill="#facc15" />
          <path d="M13 24 L23 24 L20 30 L16 30 Z" fill="#f43f5e" />
        </svg>
      ) : type === "validator_turret" ? (
        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
          <path d="M18 6 L28 28 L8 28 Z" fill="#7c2d12" stroke="#fb923c" strokeWidth="1.8" />
          <circle cx="18" cy="16" r="3" fill="#fde047" />
        </svg>
      ) : (
        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
          <rect x="8" y="10" width="20" height="15" rx="4" fill="#881337" stroke="#fb7185" strokeWidth="1.8" />
          <circle cx="14" cy="17" r="2" fill="#facc15" />
          <circle cx="22" cy="17" r="2" fill="#facc15" />
        </svg>
      )}
      <span className="mt-0.5 text-[8px] font-black leading-none text-rose-200">
        {label}
      </span>
      <span className="mt-0.5 rounded bg-black/65 px-1 font-mono text-[9px] text-rose-300">
        {hp}/{maxHp}
      </span>
    </div>
  );
}

function ArepaSprite() {
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
        <circle cx="18" cy="18" r="11" fill="#ca8a04" stroke="#fde047" strokeWidth="2" />
        <line x1="13" y1="14" x2="15" y2="14" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="21" y1="16" x2="23" y2="16" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="15" y1="21" x2="18" y2="21" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="25" cy="10" r="3" fill="#00d4ff" />
      </svg>
      <span className="font-mono text-[8px] font-bold text-cyan-200">
        AREPA+CU
      </span>
    </div>
  );
}

function VaultSprite({ points }: { points: number }) {
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
        <polygon points="18,6 30,14 25,29 11,29 6,14" fill="#78350f" stroke="#facc15" strokeWidth="1.8" />
        <text x="18" y="22" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="bold">
          ◎
        </text>
      </svg>
      <span className="font-mono text-[9px] font-bold text-amber-200">
        +{points}
      </span>
    </div>
  );
}

function PortalSprite() {
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 36 36"
        className="h-7 w-7 animate-spin [animation-duration:7s]"
        aria-hidden="true"
      >
        <circle cx="18" cy="18" r="12" fill="none" stroke="#c084fc" strokeWidth="2.4" strokeDasharray="6 3" />
        <circle cx="18" cy="18" r="6" fill="#14f195" fillOpacity="0.35" stroke="#14f195" strokeWidth="1.5" />
      </svg>
      <span className="mt-0.5 text-[8px] font-black tracking-wider text-purple-200">
        TELEFÉRICO
      </span>
    </div>
  );
}

function RugMineSprite({ detonated }: { detonated: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 36 36" className="h-6 w-6" aria-hidden="true">
        <path
          d="M20 5 L10 20 L18 20 L15 31 L26 16 L18 16 Z"
          fill={detonated ? "#475569" : "#ef4444"}
          stroke={detonated ? "#64748b" : "#fde047"}
          strokeWidth="1.2"
        />
      </svg>
      <span
        className={`font-mono text-[8px] font-bold ${
          detonated ? "text-slate-500" : "text-red-300"
        }`}
      >
        {detonated ? "APAGÓN" : "BAJÓN!"}
      </span>
    </div>
  );
}

export function ArenaBoard({
  state,
  compact = false,
  defaultMode = "3d",
}: ArenaBoardProps) {
  const [viewMode, setViewMode] = useState<"3d" | "2d">(defaultMode);

  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      cells.push({ x, y });
    }
  }

  const is3d = viewMode === "3d";

  return (
    <div
      className="rounded-xl border border-[#6a5343] bg-[#131219] bg-cover bg-center p-3 shadow-2xl sm:p-4"
      style={{ backgroundImage: `linear-gradient(#100d17d9, #100d17e8), url(/art/${ARENA_ART[state.floor - 1] ?? "chacaito"}.webp)` }}
    >
      <AvilaSkylineBanner
        floor={state.floor}
        floorName={state.floorName || `Sector ${state.floor}`}
        multiplier={state.multiplier}
      />

      {/* Radar + 2D/3D Toggle Bar */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-mono">
          <AlertTriangle
            className={`h-3.5 w-3.5 ${
              state.sensor.adjacentRugs > 0
                ? "animate-pulse text-amber-400"
                : "text-slate-500"
            }`}
          />
          <span
            className={
              state.sensor.adjacentRugs > 0
                ? "font-bold text-amber-300"
                : "text-slate-400"
            }
          >
            RADAR BAJONES: {state.sensor.adjacentRugs} CERCA
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/90 p-0.5 text-[11px] font-mono">
          <button
            type="button"
            aria-pressed={is3d}
            onClick={() => setViewMode("3d")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
              is3d
                ? "bg-purple-500/25 text-purple-200 font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Box className="h-3 w-3" /> 3D ISO
          </button>
          <button
            type="button"
            aria-pressed={!is3d}
            onClick={() => setViewMode("2d")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
              !is3d
                ? "bg-emerald-500/25 text-emerald-200 font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Grid2x2 className="h-3 w-3" /> 2D
          </button>
        </div>
      </div>

      {/* Tactical Grid (3D Isometric or 2D Top-Down) */}
      <div className={is3d ? "board-scene-3d px-2 sm:px-4" : ""}>
        <div
          className={`grid grid-cols-5 gap-2 sm:gap-2.5 ${
            is3d ? "board-plane-3d" : ""
          }`}
        >
          {cells.map(({ x, y }) => {
            const isPlayer = state.player.x === x && state.player.y === y;
            const isPortal = state.portal.x === x && state.portal.y === y;
            const sentinel = state.sentinels.find(
              (s) => s.x === x && s.y === y
            );
            const vault = state.vaults.find((v) => v.x === x && v.y === y);
            const node = state.computeNodes.find((c) => c.x === x && c.y === y);
            const rug = state.revealedRugs.find((r) => r.x === x && r.y === y);

            const isAdjacentToPlayer =
              !isPlayer &&
              Math.abs(x - state.player.x) <= 1 &&
              Math.abs(y - state.player.y) <= 1;

            let tileClasses =
              "border-[#a0876a50] bg-[#15131ac9] hover:border-[#b3936c]";

            if (isPlayer) {
              tileClasses = `border-emerald-400 bg-emerald-500/20 glow-emerald ${
                is3d ? "tile-3d-active" : ""
              }`;
            } else if (sentinel) {
              tileClasses =
                sentinel.type === "mev_whale_boss"
                  ? "border-fuchsia-500 bg-fuchsia-500/20 shadow-[0_0_16px_rgba(217,70,239,0.4)]"
                  : "border-rose-500/80 bg-rose-500/15";
            } else if (isPortal) {
              tileClasses =
                "border-purple-400/90 bg-purple-500/20 shadow-[0_0_14px_rgba(168,85,247,0.35)]";
            } else if (vault) {
              tileClasses = "border-amber-400/70 bg-amber-500/15";
            } else if (node) {
              tileClasses = "border-cyan-400/70 bg-cyan-500/15";
            } else if (rug) {
              tileClasses = rug.detonated
                ? "border-slate-700 bg-slate-950/75"
                : "border-red-500/80 bg-red-500/15";
            } else if (isAdjacentToPlayer && state.sensor.adjacentRugs > 0) {
              tileClasses = "border-amber-500/45 bg-amber-500/10";
            }

            const hasEntity = Boolean(
              isPlayer || sentinel || isPortal || vault || node || rug
            );

            return (
              <div
                key={`${x}-${y}`}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border transition-all ${
                  is3d ? "tile-3d" : ""
                } ${tileClasses} ${compact ? "p-1" : "p-1.5"}`}
              >
                <span className="absolute left-1.5 top-1 font-mono text-[9px] text-slate-600">
                  {x},{y}
                </span>

                <div
                  className={
                    is3d && hasEntity
                      ? isPlayer || sentinel
                        ? "sprite-float-3d"
                        : "sprite-upright"
                      : ""
                  }
                >
                  {isPlayer && (
                    <RunnerSprite overclocked={state.player.overclocked} />
                  )}

                  {!isPlayer && sentinel && (
                    <SentinelSprite
                      type={sentinel.type}
                      hp={sentinel.hp}
                      maxHp={sentinel.maxHp}
                    />
                  )}

                  {!isPlayer && !sentinel && isPortal && <PortalSprite />}

                  {!isPlayer && !sentinel && !isPortal && vault && (
                    <VaultSprite points={vault.points} />
                  )}

                  {!isPlayer && !sentinel && !isPortal && !vault && node && (
                    <ArepaSprite />
                  )}

                  {!isPlayer &&
                    !sentinel &&
                    !isPortal &&
                    !vault &&
                    !node &&
                    rug && <RugMineSprite detonated={rug.detonated} />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Runner
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" /> MEV / El Silbón
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Cofre SOL
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" /> Arepa+CU
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-purple-400" /> Teleférico
          </span>
        </div>
        <span className="font-mono text-slate-500">
          Turn {state.turn}/{state.maxTurns}
        </span>
      </div>
    </div>
  );
}
