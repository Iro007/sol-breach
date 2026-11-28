"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  CircleHelp,
  DoorOpen,
  Sparkles,
  Trophy,
  VolumeX,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { playSfx } from "@/lib/audio/sfx";
import {
  ACTION_HZ,
  choosePath,
  RELICS,
  rooms,
  startRun,
  tick,
  type Point,
  type RelicId,
} from "@/lib/game/action";
import { paint, VIEW_HEIGHT, VIEW_WIDTH } from "@/lib/game/actionView";

const controls = new Set([
  "w",
  "a",
  "s",
  "d",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
  " ",
  "shift",
]);

const button = "game-button";

type HudSnapshot = {
  hp: number;
  maxHp: number;
  shield: number;
  score: number;
  room: number;
  phase: "fight" | "choice" | "won" | "lost";
  remaining: number;
  relics: RelicId[];
  pedestalsLeft: number;
  whistleKind: "far" | "near" | null;
  warning: boolean;
};

function snapshotOf(run: ReturnType<typeof startRun>): HudSnapshot {
  return {
    hp: run.hp,
    maxHp: run.maxHp,
    shield: run.shield,
    score: run.score,
    room: run.room,
    phase: run.phase,
    remaining: run.enemies.length,
    relics: [...run.relics],
    pedestalsLeft: run.pedestals.length,
    whistleKind: run.whistleKind,
    warning: run.enemies.some((e) => e.windup > 0),
  };
}

export default function PlayPage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<ReturnType<typeof startRun> | null>(null);
  const keys = useRef(new Set<string>());
  const pointer = useRef<{ aim?: Point; down: boolean }>({ down: false });
  const dodge = useRef(false);

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [motionSetting, setMotionSetting] = useState<boolean | null>(null);
  const [systemReduced, setSystemReduced] = useState(false);
  const [help, setHelp] = useState(false);
  const [status, setStatus] = useState<HudSnapshot | null>(null);

  const reducedMotion = motionSetting ?? systemReduced;

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setSystemReduced(preference.matches);
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const preview = startRun(2099);
    let frame = 0;
    let previous = performance.now();
    let accumulator = 0;
    const dt = 1 / ACTION_HZ;
    let published = "";

    const clear = () => {
      keys.current.clear();
      pointer.current.down = false;
      dodge.current = false;
      accumulator = 0;
    };

    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!controls.has(key) || help) return;
      const activePhase = run.current?.phase;
      if (activePhase !== "fight" && activePhase !== "choice") return;
      if (event.target instanceof HTMLButtonElement && key === " ") return;
      event.preventDefault();
      keys.current.add(key);
      if (key === "shift" && !event.repeat) dodge.current = true;
    };

    const keyUp = (event: KeyboardEvent) => {
      keys.current.delete(event.key.toLowerCase());
    };

    const render = (now: number) => {
      const active = run.current;
      if (active && !document.hidden && !help) {
        const prevShot = active.events.shotCount;
        const prevDash = active.events.dashCount;
        const prevPickup = active.events.pickupCount;
        const prevDoor = active.events.doorCount;
        const prevWhistleFar = active.events.whistleFarCount;
        const prevWhistleNear = active.events.whistleNearCount;
        const prevKill = active.events.killCount;
        const prevHp = active.hp;
        const prevPhase = active.phase;

        const pressed = keys.current;
        const moveX = Number(pressed.has("d")) - Number(pressed.has("a"));
        const moveY = Number(pressed.has("s")) - Number(pressed.has("w"));
        const shootX =
          Number(pressed.has("arrowright")) - Number(pressed.has("arrowleft"));
        const shootY =
          Number(pressed.has("arrowdown")) - Number(pressed.has("arrowup"));

        accumulator += Math.min(0.1, Math.max(0, (now - previous) / 1000));
        while (accumulator >= dt) {
          tick(
            active,
            {
              move: { x: moveX, y: moveY },
              shootDir: shootX || shootY ? { x: shootX, y: shootY } : undefined,
              aim: pointer.current.down ? pointer.current.aim : undefined,
              fire: pointer.current.down || pressed.has(" ") || Boolean(shootX || shootY),
              dodge: dodge.current,
            },
            dt
          );
          dodge.current = false;
          accumulator -= dt;
        }

        if (active.events.shotCount > prevShot) playSfx("shoot", !muted, volume);
        if (active.events.dashCount > prevDash) playSfx("dash", !muted, volume);
        if (active.events.pickupCount > prevPickup) playSfx("pickup", !muted, volume);
        if (active.events.doorCount > prevDoor) playSfx("door", !muted, volume);
        if (active.events.whistleFarCount > prevWhistleFar) playSfx("whistle", !muted, volume);
        if (active.events.whistleNearCount > prevWhistleNear) playSfx("whistle_near", !muted, volume);
        if (active.events.killCount > prevKill) playSfx("scan", !muted, volume);
        if (active.hp < prevHp) playSfx(active.hp <= 0 ? "dead" : "hit", !muted, volume);
        if (prevPhase !== "won" && active.phase === "won") playSfx("extract", !muted, volume);

        const next = snapshotOf(active);
        const signature = JSON.stringify(next);
        if (signature !== published) {
          published = signature;
          setStatus(next);
        }
      }

      paint(context, active ?? preview, false, reducedMotion);
      previous = now;
      frame = requestAnimationFrame(render);
    };

    frame = requestAnimationFrame(render);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
      clear();
    };
  }, [help, muted, reducedMotion, volume]);

  const start = () => {
    run.current = startRun();
    keys.current.clear();
    pointer.current.down = false;
    dodge.current = false;
    setStatus(snapshotOf(run.current));
    playSfx("door", !muted, volume);
    canvas.current?.focus();
  };

  const choose = (deeper: boolean) => {
    if (!run.current) return;
    choosePath(run.current, deeper);
    setStatus(snapshotOf(run.current));
    playSfx(deeper ? "door" : "extract", !muted, volume);
    if (deeper) canvas.current?.focus();
  };

  const roomIndex = status?.room ?? 0;
  const room = rooms[roomIndex];
  const nextRoom = rooms[roomIndex + 1];

  const getSilbonWarning = () => {
    if (!status?.warning) return null;
    if (roomIndex === 0) return "¡Esquiva la embestida del Moto-pirata!";
    if (roomIndex === 1) return "¡La Sayona real es la única con sombra en el suelo!";
    if (roomIndex === 2) return "¡Esquiva las cruces espirituales de Sorte!";
    if (roomIndex === 3) return "¡Sal de los círculos azules antes del rayo!";
    if (status.whistleKind === "far") {
      return "Silbido lejano... ¡EL SILBÓN ESTÁ ENCIMA DE TI! ¡Esquiva!";
    }
    return "Silbido fuerte · ¡Ráfaga de huesos a distancia!";
  };

  const warningText = getSilbonWarning();

  return (
    <div className="min-h-screen cyber-grid-bg">
      <Navbar />
      <main className="mx-auto max-w-5xl px-3 py-5 sm:px-4 sm:py-7">
        {/* Header Bar */}
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="game-kicker">
              {room.region} · SALA {roomIndex + 1}/{rooms.length} · {room.multiplier}× PTS
            </p>
            <h1 className="game-title text-2xl sm:text-4xl">{room.name}</h1>
            <p className="mt-0.5 text-xs text-slate-400">{room.lore}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2" aria-label="Opciones de partida">
            <div className="flex items-center gap-1.5 rounded-[0.4rem] border border-[#f0d7a436] bg-[#191920] px-2">
              <button
                className="p-1.5 text-[#eee3cc]"
                aria-label={muted ? "Activar sonido" : "Silenciar"}
                aria-pressed={muted}
                onClick={() => setMuted(!muted)}
              >
                {muted ? <VolumeX size={16} /> : <AudioLines size={16} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label="Volumen"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0 && muted) setMuted(false);
                }}
                className="h-1.5 w-16 cursor-pointer accent-[#ffca87]"
              />
            </div>

            <button
              className={button}
              aria-pressed={reducedMotion}
              onClick={() => setMotionSetting(!reducedMotion)}
            >
              {reducedMotion ? "Mov. reducido: ON" : "Mov. reducido"}
            </button>

            <button
              className={button}
              aria-label="Controles y ayuda"
              aria-expanded={help}
              onClick={() => setHelp(!help)}
            >
              <CircleHelp size={16} />
            </button>
          </div>
        </div>

        {/* Main Isaac Canvas Stage */}
        <div className="game-stage relative overflow-hidden rounded-xl border border-[#f0d7a436]">
          <canvas
            ref={canvas}
            width={VIEW_WIDTH}
            height={VIEW_HEIGHT}
            tabIndex={0}
            aria-label="Arena estilo Binding of Isaac. WASD para moverte, Flechas o clic para disparar, Shift para esquivar."
            className="block h-auto w-full touch-none focus-visible:outline-2 focus-visible:outline-emerald-300"
            onContextMenu={(e) => {
              e.preventDefault();
              if (run.current?.phase === "fight" || run.current?.phase === "choice") {
                dodge.current = true;
              }
            }}
            onPointerDown={(event) => {
              if (event.button === 2) return;
              const phase = run.current?.phase;
              if (phase !== "fight" && phase !== "choice") return;
              const bounds = event.currentTarget.getBoundingClientRect();
              pointer.current = {
                down: true,
                aim: {
                  x: ((event.clientX - bounds.left) * VIEW_WIDTH) / bounds.width,
                  y: ((event.clientY - bounds.top) * VIEW_HEIGHT) / bounds.height,
                },
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!pointer.current.down) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              pointer.current.aim = {
                x: ((event.clientX - bounds.left) * VIEW_WIDTH) / bounds.width,
                y: ((event.clientY - bounds.top) * VIEW_HEIGHT) / bounds.height,
              };
            }}
            onLostPointerCapture={() => {
              pointer.current.down = false;
            }}
          />

          {/* Live Combat Telegraph Alert */}
          {warningText && status?.phase === "fight" && (
            <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs font-bold tracking-wide text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] sm:text-sm">
              {warningText}
            </p>
          )}

          {/* Non-blocking bottom choice strip when doors are open so you can STILL walk to pedestals & doors! */}
          {status?.phase === "choice" && !help && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-500/35 bg-[#0e1418]/95 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-emerald-200">
                <DoorOpen className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  {status.pedestalsLeft > 0
                    ? "Camina a 1 pedestal para recoger tu Reliquia venezolana, luego cruza una puerta arriba."
                    : `Reliquia equipada. Cruza la puerta dorada (Extraer ${status.score} pts) o la puerta derecha (${nextRoom?.name} · ${nextRoom?.multiplier}×).`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button className={button} onClick={() => choose(false)}>
                  Extraer ({status.score} pts)
                </button>
                {nextRoom && (
                  <button className="game-cta" onClick={() => choose(true)}>
                    {nextRoom.region} · {nextRoom.multiplier}× <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Start / Victory / Loss / Help Overlay */}
          {(!status || status.phase === "won" || status.phase === "lost" || help) && (
            <div className="game-scrim absolute inset-0 grid place-items-center overflow-auto p-4 text-center">
              <div className="max-w-lg space-y-3 rounded-2xl border border-[#f0d7a436] bg-[#12101af0] p-6 shadow-2xl">
                <p className="game-kicker">
                  {help
                    ? "Controles estilo The Binding of Isaac"
                    : status?.phase === "won"
                      ? "Incursión completada"
                      : status?.phase === "lost"
                        ? "Caíste en combate"
                        : "Toda Venezuela · Roguelike de Acción"}
                </p>

                <h2 className="game-title text-3xl sm:text-5xl">
                  {help
                    ? "Cómo jugar"
                    : status?.phase === "won"
                      ? "Botín Asegurado"
                      : status?.phase === "lost"
                        ? "Perdiste el Botín"
                        : "SOL BREACH"}
                </h2>

                {help ? (
                  <div className="space-y-2 text-left text-xs leading-relaxed text-slate-200 sm:text-sm">
                    <p>
                      • <strong>WASD</strong>: Moverte con inercia real (esquiva balas y usa cajas/piedras de cobertura).
                    </p>
                    <p>
                      • <strong>Flechas</strong> o <strong>Clic sostenido</strong> (o Espacio): Disparar con herencia de movimiento estilo Isaac.
                    </p>
                    <p>
                      • <strong>Shift</strong> o <strong>Clic derecho</strong>: Dash invulnerable para cruzar ataques.
                    </p>
                    <p>
                      • <strong>Reliquias y Puertas</strong>: Al limpiar una sala aparecen 2 reliquias de Venezuela en pedestales; elige 1 y camina por la puerta <strong>Extraer</strong> o <strong>Seguir</strong> (1× → 10× pts).
                    </p>
                    <div className="pt-2 text-center">
                      <button
                        className="game-cta"
                        onClick={() => {
                          setHelp(false);
                          canvas.current?.focus();
                        }}
                      >
                        Volver a la sala
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {status?.phase === "won" ? (
                      <div className="space-y-1">
                        <p className="inline-flex items-center gap-1.5 font-mono text-lg font-black text-amber-300">
                          <Trophy size={18} /> {status.score.toLocaleString()} puntos asegurados
                        </p>
                        <p className="text-xs text-slate-300">
                          Reliquias recolectadas: {status.relics.length} · Regiones superadas: {roomIndex + 1}/5
                        </p>
                      </div>
                    ) : status?.phase === "lost" ? (
                      <p className="text-xs text-rose-200 sm:text-sm">
                        Caíste en <strong>{room.name}</strong> ({room.region}) y perdiste el botín no extraído.
                      </p>
                    ) : (
                      <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                        Recorre 5 regiones de Venezuela desde <strong>Chacaíto</strong> hasta{" "}
                        <strong>El Llano del Silbón</strong>. Recoge reliquias de todo el país en pedestales y decide tras cada puerta: <strong>Extraer</strong> o arriesgar por <strong>10× puntos</strong>.
                      </p>
                    )}

                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      <button className="game-cta" onClick={start}>
                        {status ? "Nueva incursión" : "Entrar a Chacaíto"} <ArrowRight size={16} />
                      </button>
                      <Link href="/tactical" className={button}>
                        Modo Táctico (Byte &amp; Devnet)
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Mobile Touch Controls */}
        <div
          className="mt-3 hidden flex-wrap justify-center gap-2 pointer-coarse:flex"
          aria-label="Controles táctiles"
        >
          {[
            ["←", "a"],
            ["↑", "w"],
            ["↓", "s"],
            ["→", "d"],
            ["Disparar", " "],
            ["Esquivar", "shift"],
          ].map(([label, key]) => (
            <button
              key={key}
              className={button + " touch-none"}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                keys.current.add(key);
                if (key === "shift") dodge.current = true;
              }}
              onLostPointerCapture={() => keys.current.delete(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Códice de Reliquias de Toda Venezuela */}
        <section className="mt-5 rounded-xl border border-[#6a5343]/60 bg-[#121119]/95 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#fff2cf]">
                Códice de Reliquias de Venezuela ({status?.relics.length ?? 0}/{RELICS.length})
              </h2>
            </div>
            <Link href="/tactical" className="text-xs text-emerald-300 underline">
              Modo Táctico de Byte Arena &amp; Solana Devnet →
            </Link>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {RELICS.map((relic) => {
              const owned = status?.relics.includes(relic.id) ?? false;
              return (
                <div
                  key={relic.id}
                  className={`rounded-lg border p-2.5 transition ${
                    owned
                      ? "border-amber-400/60 bg-amber-500/10"
                      : "border-slate-800/90 bg-slate-950/60 opacity-65"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-xs font-bold"
                      style={{ color: owned ? relic.color : "#cbd5e1" }}
                    >
                      {relic.name}
                    </span>
                    <span className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                      {relic.region}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-300">
                    {relic.effect}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5-Region Venezuelan Expedition Route */}
        <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="Ruta por Venezuela">
          {rooms.map((stop, idx) => {
            const active = idx === roomIndex;
            const passed = idx < roomIndex;
            return (
              <li
                key={stop.id}
                className={`rounded-lg border p-2.5 transition ${
                  active
                    ? "border-amber-300 bg-amber-500/10"
                    : passed
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-slate-800 bg-[#121119]"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span style={{ color: stop.color }}>{stop.region}</span>
                  <strong className="text-amber-300">{stop.multiplier}×</strong>
                </div>
                <div className="mt-1 text-xs font-bold text-slate-100">{stop.name}</div>
              </li>
            );
          })}
        </ol>
      </main>
    </div>
  );
}
