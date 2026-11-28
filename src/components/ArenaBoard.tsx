"use client";

import {
  AlertTriangle,
  BatteryCharging,
  Bot,
  Coins,
  Crown,
  Flame,
  Orbit,
  ShieldAlert,
  User,
} from "lucide-react";
import type { BytePublicState } from "@/lib/game/types";

interface ArenaBoardProps {
  state: BytePublicState;
  compact?: boolean;
}

export function ArenaBoard({ state, compact = false }: ArenaBoardProps) {
  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      cells.push({ x, y });
    }
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-3 sm:p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-emerald-400">
            CITADEL FLOOR {state.floor}/{state.maxFloor}
          </span>
          <span className="rounded bg-purple-500/20 px-2 py-0.5 font-mono text-purple-300">
            {state.multiplier.toFixed(1)}x LOOT
          </span>
        </div>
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
            RUG RADAR: {state.sensor.adjacentRugs} NEAR
          </span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
        {cells.map(({ x, y }) => {
          const isPlayer = state.player.x === x && state.player.y === y;
          const isPortal = state.portal.x === x && state.portal.y === y;
          const sentinel = state.sentinels.find((s) => s.x === x && s.y === y);
          const vault = state.vaults.find((v) => v.x === x && v.y === y);
          const node = state.computeNodes.find((c) => c.x === x && c.y === y);
          const rug = state.revealedRugs.find((r) => r.x === x && r.y === y);

          const isAdjacentToPlayer =
            !isPlayer &&
            Math.abs(x - state.player.x) <= 1 &&
            Math.abs(y - state.player.y) <= 1;

          let tileClasses =
            "border-slate-800/90 bg-slate-900/50 hover:border-slate-700";

          if (isPlayer) {
            tileClasses =
              "border-emerald-400 bg-emerald-500/20 glow-emerald";
          } else if (sentinel) {
            tileClasses =
              sentinel.type === "mev_whale_boss"
                ? "border-fuchsia-500 bg-fuchsia-500/20 shadow-[0_0_16px_rgba(217,70,239,0.35)]"
                : "border-rose-500/80 bg-rose-500/15";
          } else if (isPortal) {
            tileClasses =
              "border-purple-400/90 bg-purple-500/20 shadow-[0_0_14px_rgba(168,85,247,0.3)]";
          } else if (vault) {
            tileClasses = "border-amber-400/70 bg-amber-500/15";
          } else if (node) {
            tileClasses = "border-cyan-400/70 bg-cyan-500/15";
          } else if (rug) {
            tileClasses = rug.detonated
              ? "border-slate-700 bg-slate-950/70"
              : "border-red-500/80 bg-red-500/15";
          } else if (isAdjacentToPlayer && state.sensor.adjacentRugs > 0) {
            tileClasses = "border-amber-500/40 bg-amber-500/5";
          }

          return (
            <div
              key={`${x}-${y}`}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border transition-all ${tileClasses} ${
                compact ? "p-1" : "p-2"
              }`}
            >
              <span className="absolute left-1.5 top-1 font-mono text-[9px] text-slate-600">
                {x},{y}
              </span>

              {isPlayer && (
                <div className="flex flex-col items-center">
                  <User className="h-6 w-6 text-emerald-300 sm:h-7 sm:w-7" />
                  <span className="mt-0.5 text-[10px] font-bold tracking-wide text-emerald-300">
                    YOU
                  </span>
                  {state.player.overclocked && (
                    <span className="absolute right-1 top-1 rounded bg-amber-500/30 px-1 text-[8px] font-bold text-amber-300">
                      1.5x
                    </span>
                  )}
                </div>
              )}

              {!isPlayer && sentinel && (
                <div className="flex flex-col items-center text-center">
                  {sentinel.type === "mev_whale_boss" ? (
                    <Crown className="h-6 w-6 text-fuchsia-300 sm:h-7 sm:w-7" />
                  ) : sentinel.type === "validator_turret" ? (
                    <ShieldAlert className="h-5 w-5 text-orange-300 sm:h-6 sm:w-6" />
                  ) : (
                    <Bot className="h-5 w-5 text-rose-300 sm:h-6 sm:w-6" />
                  )}
                  <span className="mt-0.5 text-[9px] font-bold leading-tight text-rose-200">
                    {sentinel.type === "mev_whale_boss"
                      ? "WHALE"
                      : sentinel.type === "validator_turret"
                        ? "TURRET"
                        : sentinel.type === "liquidation_drone"
                          ? "DRONE"
                          : "BOT"}
                  </span>
                  <span className="mt-0.5 rounded bg-black/50 px-1 font-mono text-[9px] text-rose-300">
                    {sentinel.hp}/{sentinel.maxHp}
                  </span>
                </div>
              )}

              {!isPlayer && !sentinel && isPortal && (
                <div className="flex flex-col items-center">
                  <Orbit className="h-6 w-6 animate-spin text-purple-300 [animation-duration:7s] sm:h-7 sm:w-7" />
                  <span className="mt-0.5 text-[9px] font-bold tracking-wider text-purple-200">
                    PORTAL
                  </span>
                </div>
              )}

              {!isPlayer && !sentinel && !isPortal && vault && (
                <div className="flex flex-col items-center">
                  <Coins className="h-5 w-5 text-amber-300 sm:h-6 sm:w-6" />
                  <span className="mt-0.5 font-mono text-[9px] font-bold text-amber-200">
                    +{vault.points}
                  </span>
                </div>
              )}

              {!isPlayer && !sentinel && !isPortal && !vault && node && (
                <div className="flex flex-col items-center">
                  <BatteryCharging className="h-5 w-5 text-cyan-300 sm:h-6 sm:w-6" />
                  <span className="mt-0.5 font-mono text-[9px] font-bold text-cyan-200">
                    +CU/+HP
                  </span>
                </div>
              )}

              {!isPlayer &&
                !sentinel &&
                !isPortal &&
                !vault &&
                !node &&
                rug && (
                  <div className="flex flex-col items-center">
                    <Flame
                      className={`h-5 w-5 ${
                        rug.detonated ? "text-slate-600" : "text-red-400"
                      }`}
                    />
                    <span
                      className={`mt-0.5 font-mono text-[9px] font-bold ${
                        rug.detonated ? "text-slate-500" : "text-red-300"
                      }`}
                    >
                      {rug.detonated ? "USED" : "RUG!"}
                    </span>
                  </div>
                )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Runner
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" /> MEV Sentinel
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Vault
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" /> Compute
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-purple-400" /> Portal
          </span>
        </div>
        <span className="font-mono text-slate-500">
          Turn {state.turn}/{state.maxTurns}
        </span>
      </div>
    </div>
  );
}
