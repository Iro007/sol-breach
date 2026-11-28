export const WIDTH = 720;
export const HEIGHT = 440;
export const MAX_HP = 6;
export const ACTION_HZ = 60;
export const ACTION_RULES_VERSION = 1;

export const rooms = [
  { name: "Mercado de Chacaíto", region: "Caracas", enemy: "Moto-pirata", color: "#ffd280", floor: "#263130", multiplier: 1 },
  { name: "Camino de la Sayona", region: "Los Llanos", enemy: "La Sayona", color: "#f89bc2", floor: "#322739", multiplier: 1.5 },
  { name: "Santuario de Sorte", region: "Yaracuy", enemy: "Custodio de Sorte", color: "#8cf0ac", floor: "#233b31", multiplier: 2.5 },
  { name: "Relámpagos del Catatumbo", region: "Zulia", enemy: "Centinela del Relámpago", color: "#9cd5ff", floor: "#223247", multiplier: 5 },
  { name: "El llano del Silbón", region: "Los Llanos", enemy: "El Silbón", color: "#ff997e", floor: "#392d2a", multiplier: 10 },
] as const;

export type Point = { x: number; y: number };
export type Fighter = Point & {
  hp: number; maxHp: number; cooldown: number; windup: number; hitFlash: number; target: Point; charge: Point; charging: number;
};
type Shot = Point & { vx: number; vy: number; life: number };
export type Input = { move: Point; aim?: Point; fire: boolean; dodge: boolean };
export type Run = {
  room: number; score: number; phase: "fight" | "choice" | "won" | "lost";
  player: Point; facing: Point; hp: number; invulnerable: number; dodge: number; shot: number;
  enemies: Fighter[]; shots: Shot[]; time: number; blessing: boolean; whistle: number;
  seed: number; randomState: number; step: number; impact: number; lightning: number;
  hurtFlash: number; muzzleFlash: number; lastStrike: Point | null;
  dashTrail: Array<{ x: number; y: number; alpha: number }>;
};

export function attackRadius(room: number, enemy: Fighter) {
  return room === 4 ? (enemy.hp <= 13 ? 86 : 68) : room === 3 ? 54 : 44;
}

export function echoes(enemy: Fighter): Point[] {
  return [-72, 72].map(offset => ({
    x: Math.min(WIDTH - 40, Math.max(40, enemy.x + offset)), y: enemy.y - 18,
  }));
}

function random(run: Run) {
  run.randomState = (Math.imul(run.randomState, 1664525) + 1013904223) >>> 0;
  return run.randomState / 0x100000000;
}

function spawn(run: Run): Fighter[] {
  const count = [3, 1, 3, 3, 1][run.room];
  return Array.from({ length: count }, (_, index) => {
    const hp = [3, 11, 4, 5, 26][run.room];
    return {
      x: 140 + (index + 1) * (440 / (count + 1)) + (random(run) - 0.5) * 60,
      y: 99 + random(run) * 72,
      hp,
      maxHp: hp,
      cooldown: 1.3 + index * 0.26,
      windup: 0,
      hitFlash: 0,
      target: { x: 0, y: 0 },
      charge: { x: 0, y: 0 },
      charging: 0,
    };
  });
}

export function startRun(seed = Math.floor(Math.random() * 0x100000000)): Run {
  const run: Run = {
    room: 0, score: 0, phase: "fight", player: { x: WIDTH / 2, y: HEIGHT - 68 },
    facing: { x: 0, y: -1 }, hp: MAX_HP, invulnerable: 0, dodge: 0, shot: 0,
    enemies: [], shots: [], time: 0, blessing: false, whistle: 0,
    seed: seed >>> 0, randomState: seed >>> 0, step: 0, impact: 0, lightning: 0,
    hurtFlash: 0, muzzleFlash: 0, lastStrike: null, dashTrail: [],
  };
  run.enemies = spawn(run);
  return run;
}

export function choosePath(run: Run, deeper: boolean) {
  if (run.phase !== "choice") return;
  if (!deeper || run.room === rooms.length - 1) {
    run.phase = "won";
    return;
  }
  if (run.room === 2) {
    run.hp = Math.min(MAX_HP, run.hp + 2);
    run.blessing = true;
  }
  run.room++;
  run.enemies = spawn(run);
  run.player = { x: WIDTH / 2, y: HEIGHT - 68 };
  run.facing = { x: 0, y: -1 };
  run.dodge = 0;
  run.invulnerable = 0;
  run.shot = 0;
  run.impact = 0;
  run.lightning = 0;
  run.hurtFlash = 0;
  run.muzzleFlash = 0;
  run.lastStrike = null;
  run.dashTrail = [];
  run.phase = "fight";
}

function unit(x: number, y: number): Point {
  const size = Math.hypot(x, y) || 1;
  return { x: x / size, y: y / size };
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function move(point: Point, direction: Point, amount: number) {
  point.x = Math.min(WIDTH - 36, Math.max(36, point.x + direction.x * amount));
  point.y = Math.min(HEIGHT - 36, Math.max(36, point.y + direction.y * amount));
}

function hurt(run: Run) {
  if (run.invulnerable > 0) return;
  run.hp--;
  run.invulnerable = 0.9;
  run.hurtFlash = 0.22;
}

export function tick(run: Run, input: Input, elapsed: number) {
  if (run.phase !== "fight") return;
  const dt = Math.min(0.034, Math.max(0, elapsed));
  run.time += dt;
  run.step++;
  run.impact = Math.max(0, run.impact - dt);
  run.lightning = Math.max(0, run.lightning - dt);
  run.hurtFlash = Math.max(0, run.hurtFlash - dt);
  run.muzzleFlash = Math.max(0, run.muzzleFlash - dt);
  run.dodge = Math.max(0, run.dodge - dt);
  run.shot = Math.max(0, run.shot - dt);
  run.invulnerable = Math.max(0, run.invulnerable - dt);
  for (const trail of run.dashTrail) trail.alpha -= dt * 4;
  run.dashTrail = run.dashTrail.filter((trail) => trail.alpha > 0.04);

  const direction = unit(input.move.x, input.move.y);
  if (direction.x || direction.y) run.facing = direction;
  if (input.dodge && run.dodge === 0) {
    run.dodge = 0.85;
    run.invulnerable = Math.max(run.invulnerable, 0.23);
  }
  const dashing = run.dodge > 0.64;
  if (dashing && run.step % 2 === 0) {
    run.dashTrail.push({ x: run.player.x, y: run.player.y, alpha: 0.72 });
  }
  move(run.player, dashing ? run.facing : direction, dt * (dashing ? 610 : 238));

  if (input.fire && run.shot === 0) {
    const aim = input.aim ? unit(input.aim.x - run.player.x, input.aim.y - run.player.y) : run.facing;
    if (aim.x || aim.y) {
      run.shot = run.blessing ? 0.15 : 0.21;
      run.muzzleFlash = 0.08;
      run.shots.push({ ...run.player, vx: aim.x * 520, vy: aim.y * 520, life: 0.95 });
    }
  }

  for (const shot of run.shots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    if (shot.life <= 0) continue;
    if (run.room === 1 && run.enemies.some(enemy => enemy.windup > 0 &&
        echoes(enemy).some(echo => distance(shot, echo) < 14))) {
      shot.life = 0;
      continue;
    }
    const enemy = run.enemies.find((target) => target.hp > 0 && distance(shot, target) < (run.room === 4 ? 25 : 17));
    if (enemy) {
      enemy.hp--;
      enemy.hitFlash = 0.14;
      run.impact = 0.1;
      shot.life = 0;
      if (!enemy.hp) run.score += 100 * rooms[run.room].multiplier;
    }
  }
  run.shots = run.shots.filter((shot) => shot.life > 0);

  for (const enemy of run.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    if (enemy.charging > 0) {
      enemy.charging -= dt;
      move(enemy, enemy.charge, dt * 415);
      if (distance(enemy, run.player) < 28) hurt(run);
      continue;
    }
    if (enemy.windup > 0) {
      enemy.windup -= dt;
      if (enemy.windup <= 0) {
        if (run.room === 0) {
          enemy.charging = 0.36;
          enemy.charge = unit(enemy.target.x - enemy.x, enemy.target.y - enemy.y);
        } else {
          if (run.room === 3) {
            run.lightning = 0.17;
            run.lastStrike = { ...enemy.target };
          }
          if (distance(enemy.target, run.player) < attackRadius(run.room, enemy)) hurt(run);
        }
      }
      continue;
    }
    enemy.cooldown -= dt;
    const range = [138, 158, 112, 185, 245][run.room];
    if (distance(enemy, run.player) < range && enemy.cooldown <= 0) {
      const enraged = run.room === 4 && enemy.hp <= 13;
      enemy.windup = run.room === 4 && !enraged ? 0.85 : 0.65;
      enemy.cooldown = enraged ? 0.28 : run.room === 4 ? 0.74 : 1.22;
      enemy.target = { ...run.player };
      if (run.room === 4) run.whistle++;
    } else if (distance(enemy, run.player) > 48) {
      const approach = unit(run.player.x - enemy.x, run.player.y - enemy.y);
      move(enemy, approach, dt * [79, 113, 92, 95, 118][run.room]);
    }
  }

  run.enemies = run.enemies.filter((enemy) => enemy.hp > 0);
  if (run.hp <= 0) {
    run.score = 0;
    run.phase = "lost";
  } else if (!run.enemies.length) {
    run.score += 100 * rooms[run.room].multiplier;
    run.shots = [];
    run.phase = run.room === rooms.length - 1 ? "won" : "choice";
  }
}
