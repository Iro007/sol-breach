"use client";

import {
  Cpu,
  ExternalLink,
  Heart,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import type { BytePublicState } from "@/lib/game/types";
import { getExplorerTxUrl } from "@/lib/solana/program";

interface RunHudProps {
  state: BytePublicState;
  startTxSig?: string | null;
  settleTxSig?: string | null;
}

export function RunHud({ state, startTxSig, settleTxSig }: RunHudProps) {
  const hpPct = Math.round((state.player.hp / state.player.maxHp) * 100);
  const cuPct = Math.round((state.player.cu / state.player.maxCu) * 100);
  const shieldPct = Math.round(
    (state.player.shield / state.player.maxShield) * 100
  );

  const txToDisplay = settleTxSig || startTxSig || state.solanaTxSignature;

  return (
    <div className="flex flex-col gap-3">
      {/* Callsign & Score */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
              Operativo · Caracas 2099
            </div>
            <div className="text-lg font-bold text-white">{state.callsign}</div>
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1 text-[11px] font-mono uppercase tracking-widest text-amber-400">
              <Trophy className="h-3.5 w-3.5" /> Botín
            </div>
            <div className="font-mono text-2xl font-black text-amber-300">
              {state.score.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 border-t border-slate-800/80 pt-3 text-center">
          <div>
            <div className="text-[10px] uppercase text-slate-500">Piso</div>
            <div className="font-mono text-xs font-bold text-purple-300">
              {state.floor}/{state.maxFloor} · {state.multiplier}×
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500">Estado</div>
            <div
              className={`font-mono text-xs font-bold uppercase ${
                state.status === "extracted" || state.status === "cleared"
                  ? "text-emerald-400"
                  : state.status === "eliminated" ||
                      state.status === "retreated"
                    ? "text-rose-400"
                    : "text-cyan-300"
              }`}
            >
              {state.status}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500">Kills</div>
            <div className="font-mono text-xs font-bold text-slate-200">
              {state.kills}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500">Cofres</div>
            <div className="font-mono text-xs font-bold text-slate-200">
              {state.vaultsLooted}
            </div>
          </div>
        </div>
      </div>

      {/* Vitals */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-4 space-y-3">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-rose-300">
              <Heart className="h-3.5 w-3.5" /> HP
            </span>
            <span className="font-mono text-slate-200">
              {state.player.hp} / {state.player.maxHp}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-emerald-400 transition-all"
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-indigo-300">
              <Shield className="h-3.5 w-3.5" /> Escudo Blindado
            </span>
            <span className="font-mono text-slate-200">
              {state.player.shield} / {state.player.maxShield}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-400 transition-all"
              style={{ width: `${shieldPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-cyan-300">
              <Cpu className="h-3.5 w-3.5" /> Compute Units (CU)
            </span>
            <span className="font-mono text-slate-200">
              {state.player.cu} / {state.player.maxCu}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-cyan-400 transition-all"
              style={{ width: `${cuPct}%` }}
            />
          </div>
        </div>

        {state.player.overclocked && (
          <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300">
            <Zap className="h-3.5 w-3.5" /> MODO GUAYOYO: 1.5x Próximo Cofre/Kill
          </div>
        )}
      </div>

      {/* Event Feed */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b0e17]/95 p-4">
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" /> Bitácora Táctica
        </div>
        <p className="text-sm leading-relaxed text-slate-200">
          {state.lastEvent}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[11px] font-mono text-slate-400">
          <span>
            Teleférico: {state.sensor.portalDirection.toUpperCase()} (
            {state.sensor.distanceToPortal} pasos)
          </span>
          <span>Bajones ocultos: {state.sensor.hiddenRugsRemaining}</span>
        </div>

        {(startTxSig || settleTxSig || txToDisplay) && (
          <div className="mt-2.5 flex flex-col gap-1.5">
            {startTxSig && (
              <a
                href={getExplorerTxUrl(startTxSig)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[11px] text-cyan-200 hover:bg-cyan-500/20"
              >
                <span>Inicio en Solana Devnet ({startTxSig.slice(0, 6)}…)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {settleTxSig && (
              <a
                href={getExplorerTxUrl(settleTxSig)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/20"
              >
                <span>Liquidación en Devnet ({settleTxSig.slice(0, 6)}…)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {!startTxSig && !settleTxSig && txToDisplay && (
              <a
                href={getExplorerTxUrl(txToDisplay)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/20"
              >
                <span>Verificado en Solana Devnet</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
