"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, AudioLines, CircleHelp, Heart, VolumeX } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { playSfx } from "@/lib/audio/sfx";
import { ACTION_HZ, choosePath, MAX_HP, rooms, startRun, tick, type Point } from "@/lib/game/action";
import { ARENA_ART, paint, unproject, VIEW_HEIGHT, VIEW_WIDTH } from "@/lib/game/actionView";

const controls = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "shift"]);
const button = "game-button";
const hints = [
  "Muévete con WASD o flechas. Mantén clic para apuntar y disparar, o usa Espacio. Esquiva con Shift.",
  "Las copias no tienen sombra. Dispara a la figura que sí la proyecta.",
  "María Lionza guarda una bendición para quienes decidan seguir.",
  "Sal de las marcas azules antes de que caiga el relámpago.",
  "Mira el suelo cuando suene el silbido. Herido, El Silbón ataca con más frecuencia.",
];
const statusOf = (run: ReturnType<typeof startRun>) => ({
  hp: run.hp, score: run.score, room: run.room, phase: run.phase,
  remaining: run.enemies.length, warning: run.enemies.some(enemy => enemy.windup > 0),
});

export default function PlayPage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<ReturnType<typeof startRun> | null>(null);
  const keys = useRef(new Set<string>());
  const pointer = useRef<{ aim?: Point; down: boolean }>({ down: false });
  const dodge = useRef(false);
  const [angled, setAngled] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [motionSetting, setMotionSetting] = useState<boolean | null>(null);
  const [systemReduced, setSystemReduced] = useState(false);
  const [help, setHelp] = useState(false);
  const [status, setStatus] = useState<ReturnType<typeof statusOf> | null>(null);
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
    const clear = () => { keys.current.clear(); pointer.current.down = false; dodge.current = false; accumulator = 0; };
    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!controls.has(key) || run.current?.phase !== "fight" || help) return;
      if (event.target instanceof HTMLButtonElement && key === " ") return;
      event.preventDefault();
      keys.current.add(key);
      if (key === "shift" && !event.repeat) dodge.current = true;
    };
    const keyUp = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    const render = (now: number) => {
      const active = run.current;
      if (active && !document.hidden && !help) {
        const whistle = active.whistle;
        const impact = active.impact;
        const hp = active.hp;
        const phase = active.phase;
        const pressed = keys.current;
        const has = (a: string, b: string) => Number(pressed.has(a) || pressed.has(b));
        accumulator += Math.min(0.1, Math.max(0, (now - previous) / 1000));
        while (accumulator >= dt) {
          tick(active, {
            move: { x: has("d", "arrowright") - has("a", "arrowleft"), y: has("s", "arrowdown") - has("w", "arrowup") },
            aim: pointer.current.down ? pointer.current.aim : undefined,
            fire: pointer.current.down || pressed.has(" "),
            dodge: dodge.current,
          }, dt);
          dodge.current = false;
          accumulator -= dt;
        }
        if (active.whistle !== whistle) playSfx("whistle", !muted, volume);
        if (active.hp < hp) playSfx(active.hp <= 0 ? "dead" : "hit", !muted, volume);
        if (active.impact > impact) playSfx("scan", !muted, volume);
        if (phase === "fight" && (active.phase === "choice" || active.phase === "won")) playSfx("clear", !muted, volume);
        const next = statusOf(active);
        const signature = JSON.stringify(next);
        if (signature !== published) {
          published = signature;
          setStatus(next);
        }
      }
      paint(context, active ?? preview, angled, reducedMotion);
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
  }, [angled, help, muted, reducedMotion, volume]);

  const start = () => {
    run.current = startRun();
    keys.current.clear();
    pointer.current.down = false;
    dodge.current = false;
    setStatus(statusOf(run.current));
    playSfx("shield", !muted, volume);
    canvas.current?.focus();
  };
  const choose = (deeper: boolean) => {
    if (!run.current) return;
    choosePath(run.current, deeper);
    setStatus(statusOf(run.current));
    playSfx(deeper ? "shield" : "extract", !muted, volume);
    if (deeper) canvas.current?.focus();
  };

  const roomIndex = status?.room ?? 0;
  const room = rooms[roomIndex];
  const nextRoom = rooms[roomIndex + 1];

  return (
    <>
      <Navbar />
      <main className="game-shell mx-auto max-w-5xl px-3 py-5 sm:px-4 sm:py-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="game-kicker">{room.region} · {roomIndex + 1}/{rooms.length}</p>
            <h1 className="game-title text-3xl sm:text-5xl">{room.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2" aria-label="Opciones de partida">
            <button className={button} aria-pressed={!angled} onClick={() => { setAngled(false); canvas.current?.focus(); }}>Cenital</button>
            <button className={button} aria-pressed={angled} onClick={() => { setAngled(true); canvas.current?.focus(); }}>Isométrica</button>
            <div className="flex items-center gap-1.5 rounded-[0.4rem] border border-[#f0d7a436] bg-[#191920] px-2">
              <button className="p-1 text-[#eee3cc]" aria-label={muted ? "Activar sonido" : "Silenciar"} aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? <VolumeX size={16} /> : <AudioLines size={16} />}</button>
              <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume}
                aria-label="Volumen"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0 && muted) setMuted(false);
                }}
                className="h-1.5 w-14 accent-[#ffca87] cursor-pointer"
              />
            </div>
            <button className={button} aria-label="Ayuda y accesibilidad" aria-expanded={help} onClick={() => setHelp(!help)}><CircleHelp size={16} /></button>
          </div>
        </div>

        <div className="game-hud">
          <div className="flex gap-1" aria-label={`Vida ${status?.hp ?? MAX_HP} de ${MAX_HP}`}>
            {Array.from({ length: MAX_HP }, (_, index) => <Heart key={index} size={15} aria-hidden="true" className={index < (status?.hp ?? MAX_HP) ? "fill-[#f87f78] text-[#f87f78]" : "text-[#9d7575]"} />)}
          </div>
          <span>{room.enemy}{status?.phase === "fight" && " · " + status.remaining}</span>
          <span className="font-mono text-amber-200">{status?.score ?? 0} pts · {room.multiplier}×</span>
        </div>

        <div className="game-stage relative overflow-hidden">
          <canvas ref={canvas} width={VIEW_WIDTH} height={VIEW_HEIGHT} tabIndex={0}
            aria-label="Arena de combate. Muévete con WASD o flechas, dispara con espacio y esquiva con Shift."
            className="block h-auto w-full touch-none focus-visible:outline-2 focus-visible:outline-emerald-300"
            onPointerDown={event => {
              if (run.current?.phase !== "fight") return;
              const bounds = event.currentTarget.getBoundingClientRect();
              pointer.current = {
                down: true,
                aim: unproject({ x: (event.clientX - bounds.left) * VIEW_WIDTH / bounds.width, y: (event.clientY - bounds.top) * VIEW_HEIGHT / bounds.height + 11 }, angled),
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event => {
              if (!pointer.current.down) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              pointer.current.aim = unproject({ x: (event.clientX - bounds.left) * VIEW_WIDTH / bounds.width, y: (event.clientY - bounds.top) * VIEW_HEIGHT / bounds.height + 11 }, angled);
            }}
            onLostPointerCapture={() => { pointer.current.down = false; }}
          />
          {status?.warning && status.phase === "fight" && (
            <p className="pointer-events-none absolute inset-x-0 top-2 text-center text-sm font-bold text-amber-200">
              {["¡Esquiva la carga!", "¡Busca la sombra!", "¡Sal del círculo!", "¡Va a caer un rayo!", "Un silbido lejano… ¡esquiva!"][roomIndex]}
            </p>
          )}
          {(status?.phase !== "fight" || help) && (
            <div className="game-scrim absolute inset-0 grid place-items-center overflow-auto p-3 text-center">
              <div className="max-w-lg space-y-2 sm:space-y-4">
                {!status && !help && <p className="game-kicker">Caracas · 2099</p>}
                <h2 className="game-title text-2xl sm:text-6xl">
                  {help ? "Controles" : status?.phase === "choice" ? "¿Extraes o sigues?" : status?.phase === "won" ? "Botín asegurado" : status?.phase === "lost" ? "Perdiste el botín" : "SOL BREACH"}
                </h2>
                {help ? (
                  <>
                    <p className="text-xs text-slate-100 sm:text-sm">{hints[0]}</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button className={button} aria-pressed={reducedMotion} onClick={() => setMotionSetting(!reducedMotion)}>Movimiento reducido</button>
                      <button className={button} onClick={() => { setHelp(false); canvas.current?.focus(); }}>Volver</button>
                    </div>
                  </>
                ) : status?.phase === "choice" ? (
                  <div className="space-y-3 rounded-xl border border-[#f0d7a444] bg-[#14131aeb] p-4 text-left shadow-2xl">
                    <div className="flex items-center gap-3">
                      <img
                        src={`/art/${ARENA_ART[roomIndex + 1]}.webp`}
                        alt={nextRoom.name}
                        className="h-16 w-20 shrink-0 rounded-lg border border-[#f0d7a455] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-amber-300">
                          Próximo destino · {nextRoom.region}
                        </p>
                        <p className="text-base font-bold text-[#fff2cf] sm:text-lg">
                          {nextRoom.name} ({nextRoom.multiplier}× pts)
                        </p>
                        <p className="text-xs text-slate-300">
                          Enemigo: <strong className="text-white">{nextRoom.enemy}</strong> · Vida {status.hp}/{MAX_HP}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                      Tienes <strong className="text-amber-300">{status.score} pts en riesgo</strong>. Al extraer los aseguras ahora; si pierdes en el siguiente sector, pierdes el botín.
                      {roomIndex === 2 && " María Lionza te ofrece su bendición al seguir desde Sorte: +2 de vida y disparo más rápido."}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 pt-1">
                      <button className={button} onClick={() => choose(false)}>Extraer ({status.score} pts)</button>
                      <button className="game-cta" onClick={() => choose(true)}>Seguir · {nextRoom.multiplier}× <ArrowRight size={15} /></button>
                    </div>
                  </div>
                ) : (
                  <>
                    {status?.phase === "won" && <p className="text-sm text-amber-200">{status.score} puntos extraídos</p>}
                    <button className="game-cta" onClick={start}>{status ? "Jugar otra vez" : "Entrar al mercado"} <ArrowRight size={16} /></button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-300">
          <span>{hints[roomIndex]}</span>
          <Link href="/tactical" className="text-emerald-300 underline">Modo táctico de Byte</Link>
        </div>
        <ol className="game-route" aria-label="Recorrido de la incursión">
          {rooms.map((stop, index) => (
            <li key={stop.name} aria-current={index === roomIndex ? "step" : undefined} style={{ backgroundImage: `linear-gradient(0deg,#0d1019 0%,#0d101940 100%),url(/art/${ARENA_ART[index]}.webp)` }}>
              <strong>{stop.multiplier}×</strong>
              <span>{stop.name}</span>
            </li>
          ))}
        </ol>
        <div className="mt-3 hidden flex-wrap justify-center gap-2 pointer-coarse:flex" aria-label="Controles táctiles">
          {[["←", "a"], ["↑", "w"], ["↓", "s"], ["→", "d"], ["Disparar", " "], ["Esquivar", "shift"]].map(([label, key]) => (
            <button key={key} className={button + " touch-none"}
              onPointerDown={event => {
                event.currentTarget.setPointerCapture(event.pointerId);
                keys.current.add(key);
                if (key === "shift") dodge.current = true;
              }}
              onLostPointerCapture={() => keys.current.delete(key)}
            >{label}</button>
          ))}
        </div>
      </main>
    </>
  );
}
