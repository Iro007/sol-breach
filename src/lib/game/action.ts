export const WIDTH = 860;
export const HEIGHT = 520;
export const WALL = 76;
export const FLOOR_LEFT = WALL;
export const FLOOR_RIGHT = WIDTH - WALL;
export const FLOOR_TOP = WALL;
export const FLOOR_BOTTOM = HEIGHT - WALL;
export const PLAYER_RADIUS = 16;

export const MAX_HP = 6;
export const ACTION_HZ = 60;
export const ACTION_RULES_VERSION = 2;

export const EXTRACT_DOOR = { x: 260, y: FLOOR_TOP, w: 84 } as const;
export const NEXT_DOOR = { x: 600, y: FLOOR_TOP, w: 84 } as const;

export type RelicId =
  | "arepa"
  | "catara"
  | "guayoyo"
  | "catatumbo"
  | "marialionza"
  | "roraima"
  | "perla"
  | "cuatro";

export interface RelicDef {
  id: RelicId;
  name: string;
  region: string;
  tagline: string;
  effect: string;
  color: string;
}

export const RELICS: readonly RelicDef[] = [
  {
    id: "arepa",
    name: "Arepa Reina Pepiada",
    region: "Caracas",
    tagline: "Relleno que levanta muertos",
    effect: "+2 corazones máx. y cura +3 HP",
    color: "#facc15",
  },
  {
    id: "catara",
    name: "Catara Picante",
    region: "Amazonas",
    tagline: "Pica dos veces",
    effect: "+1 daño base y veneno ardiente",
    color: "#fb923c",
  },
  {
    id: "guayoyo",
    name: "Café Guayoyo Andino",
    region: "Mérida · Táchira",
    tagline: "Sin dormir hasta el llano",
    effect: "+28% velocidad y +35% cadencia",
    color: "#d97706",
  },
  {
    id: "catatumbo",
    name: "Relámpago del Catatumbo",
    region: "Zulia",
    tagline: "Tormenta eterna",
    effect: "Triple disparo eléctrico en abanico",
    color: "#38bdf8",
  },
  {
    id: "marialionza",
    name: "Amuleto de María Lionza",
    region: "Yaracuy · Sorte",
    tagline: "La reina guía tu pulso",
    effect: "Proyectiles violetas teledirigidos",
    color: "#c084fc",
  },
  {
    id: "roraima",
    name: "Cristal del Roraima",
    region: "Bolívar · Gran Sabana",
    tagline: "Escudo milenario de los tepuyes",
    effect: "Orbital que bloquea balas y daña enemigos",
    color: "#34d399",
  },
  {
    id: "perla",
    name: "Perla de Margarita",
    region: "Nueva Esparta",
    tagline: "Brillo del Caribe",
    effect: "Disparos perforantes + 1 escudo por sala",
    color: "#67e8f9",
  },
  {
    id: "cuatro",
    name: "Cuatro Llanero",
    region: "Apure · Guárico",
    tagline: "Rebota en toda la sabana",
    effect: "Tiros que rebotan y doble knockback",
    color: "#f59e0b",
  },
] as const;

export function getRelicDef(id: RelicId): RelicDef {
  return RELICS.find((r) => r.id === id) ?? RELICS[0];
}

export type ObstacleKind = "crate" | "rock" | "candle" | "pylon";

export interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: ObstacleKind;
}

export interface RoomTheme {
  id: string;
  name: string;
  region: string;
  enemy: string;
  lore: string;
  color: string;
  floor: string;
  floorAlt: string;
  wall: string;
  wallTrim: string;
  multiplier: number;
  obstacles: Obstacle[];
}

export const rooms: readonly RoomTheme[] = [
  {
    id: "chacaito",
    name: "Mercado de Chacaíto",
    region: "Caracas",
    enemy: "Moto-piratas & Alcabala",
    lore: "Tarantines nocturnos bajo el viaducto y humo de arepas recién hechas.",
    color: "#fbbf24",
    floor: "#24232c",
    floorAlt: "#1d1c24",
    wall: "#3a2e2b",
    wallTrim: "#f59e0b",
    multiplier: 1,
    obstacles: [
      { x: 205, y: 175, w: 62, h: 48, kind: "crate" },
      { x: 593, y: 175, w: 62, h: 48, kind: "crate" },
      { x: 205, y: 315, w: 62, h: 48, kind: "crate" },
      { x: 593, y: 315, w: 62, h: 48, kind: "crate" },
    ],
  },
  {
    id: "sayona",
    name: "Camino de la Sayona",
    region: "Los Llanos",
    enemy: "La Sayona",
    lore: "Niebla violeta sobre cercas viejas; solo la figura real proyecta sombra.",
    color: "#e879f9",
    floor: "#271f31",
    floorAlt: "#201929",
    wall: "#36253c",
    wallTrim: "#c084fc",
    multiplier: 1.5,
    obstacles: [
      { x: 185, y: 235, w: 54, h: 54, kind: "rock" },
      { x: 621, y: 235, w: 54, h: 54, kind: "rock" },
      { x: 403, y: 165, w: 54, h: 44, kind: "rock" },
    ],
  },
  {
    id: "sorte",
    name: "Santuario de Sorte",
    region: "Yaracuy",
    enemy: "Custodios & Ánimas",
    lore: "Altar encendido entre raíces de la montaña; María Lionza protege a los valientes.",
    color: "#4ade80",
    floor: "#1c2c24",
    floorAlt: "#16241d",
    wall: "#25382c",
    wallTrim: "#34d399",
    multiplier: 2.5,
    obstacles: [
      { x: 225, y: 185, w: 52, h: 52, kind: "candle" },
      { x: 583, y: 185, w: 52, h: 52, kind: "candle" },
      { x: 225, y: 300, w: 52, h: 52, kind: "candle" },
      { x: 583, y: 300, w: 52, h: 52, kind: "candle" },
    ],
  },
  {
    id: "catatumbo",
    name: "Palafitos del Catatumbo",
    region: "Zulia",
    enemy: "Centinelas del Relámpago",
    lore: "Tablones húmedos sobre el Lago de Maracaibo bajo descargas perpetuas.",
    color: "#38bdf8",
    floor: "#1a2538",
    floorAlt: "#141d2d",
    wall: "#24314a",
    wallTrim: "#38bdf8",
    multiplier: 5,
    obstacles: [
      { x: 240, y: 232, w: 48, h: 56, kind: "pylon" },
      { x: 572, y: 232, w: 48, h: 56, kind: "pylon" },
      { x: 406, y: 238, w: 48, h: 44, kind: "pylon" },
    ],
  },
  {
    id: "silbon",
    name: "El Llano del Silbón",
    region: "Bolívar · Los Llanos",
    enemy: "El Silbón (Jefe Final)",
    lore: "Si el silbido suena lejos, está encima de ti; si suena cerca, dispara a distancia.",
    color: "#fb7185",
    floor: "#2f211d",
    floorAlt: "#261a17",
    wall: "#452820",
    wallTrim: "#fb923c",
    multiplier: 10,
    obstacles: [
      { x: 170, y: 235, w: 54, h: 56, kind: "rock" },
      { x: 636, y: 235, w: 54, h: 56, kind: "rock" },
    ],
  },
] as const;

export type Point = { x: number; y: number };

export type EnemyKind =
  | "rider"
  | "buhonero"
  | "sayona"
  | "guardian"
  | "wisp"
  | "sentry"
  | "silbon";

export type Fighter = Point & {
  id: number;
  kind: EnemyKind;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  cooldown: number;
  windup: number;
  hitFlash: number;
  poison: number;
  poisonTick: number;
  target: Point;
  charge: Point;
  charging: number;
  attackMode: number; // e.g. Silbon: 0 = distant whistle (ambush), 1 = close whistle (bone spiral)
  stride: number;
};

export type PlayerShot = Point & {
  vx: number;
  vy: number;
  life: number;
  damage: number;
  bounces: number;
  piercing: boolean;
  homing: boolean;
  poison: boolean;
  color: string;
  hitIds: number[];
};

export type EnemyShot = Point & {
  vx: number;
  vy: number;
  life: number;
  radius: number;
  color: string;
  bone?: boolean;
};

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
};

export type Decal = {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
};

export type Pedestal = {
  x: number;
  y: number;
  relicId: RelicId;
};

export type StrikeZone = {
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  color: string;
};

export type Input = {
  move: Point;
  shootDir?: Point;
  aim?: Point;
  fire: boolean;
  dodge: boolean;
};

export type RunEventFlags = {
  shotCount: number;
  dashCount: number;
  pickupCount: number;
  doorCount: number;
  whistleFarCount: number;
  whistleNearCount: number;
  killCount: number;
  clearCount: number;
};

export type Run = {
  room: number;
  score: number;
  phase: "fight" | "choice" | "won" | "lost";
  player: Point;
  playerVel: Point;
  facing: Point;
  aimDir: Point;
  stride: number;
  recoil: number;
  hp: number;
  maxHp: number;
  shield: number;
  invulnerable: number;
  dodge: number;
  shot: number;
  relics: RelicId[];
  pedestals: Pedestal[];
  orbitalAngle: number;
  enemies: Fighter[];
  shots: PlayerShot[];
  enemyShots: EnemyShot[];
  strikes: StrikeZone[];
  particles: Particle[];
  decals: Decal[];
  time: number;
  blessing: boolean;
  whistle: number;
  whistleKind: "far" | "near" | null;
  seed: number;
  randomState: number;
  step: number;
  hitstop: number;
  impact: number;
  lightning: number;
  hurtFlash: number;
  muzzleFlash: number;
  lastStrike: Point | null;
  dashTrail: Array<{ x: number; y: number; alpha: number }>;
  banner: { title: string; subtitle: string; color: string; timer: number } | null;
  doorPulse: number;
  events: RunEventFlags;
  nextEnemyId: number;
};

export function hasRelic(run: Run, id: RelicId): boolean {
  return run.relics.includes(id);
}

export function attackRadius(room: number, enemy: Fighter): number {
  if (enemy.kind === "silbon" || room === 4) {
    return enemy.hp <= enemy.maxHp / 2 ? 90 : 72;
  }
  return room === 3 ? 58 : 48;
}

export function echoes(enemy: Fighter): Point[] {
  return [-84, 84].map((offset) => ({
    x: Math.min(FLOOR_RIGHT - 36, Math.max(FLOOR_LEFT + 36, enemy.x + offset)),
    y: Math.min(FLOOR_BOTTOM - 36, Math.max(FLOOR_TOP + 36, enemy.y - 20)),
  }));
}

function random(run: Run): number {
  run.randomState = (Math.imul(run.randomState, 1664525) + 1013904223) >>> 0;
  return run.randomState / 0x100000000;
}

function unit(x: number, y: number): Point {
  const size = Math.hypot(x, y);
  return size > 0.0001 ? { x: x / size, y: y / size } : { x: 0, y: 0 };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function resolveCircleRect(pos: Point, radius: number, rect: Obstacle): boolean {
  const closestX = Math.max(rect.x, Math.min(pos.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(pos.y, rect.y + rect.h));
  const dx = pos.x - closestX;
  const dy = pos.y - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= radius * radius) return false;

  const dist = Math.sqrt(distSq);
  if (dist > 0.001) {
    const push = radius - dist;
    pos.x += (dx / dist) * push;
    pos.y += (dy / dist) * push;
  } else {
    // Center inside obstacle: push out nearest edge
    const leftPen = pos.x - rect.x;
    const rightPen = rect.x + rect.w - pos.x;
    const topPen = pos.y - rect.y;
    const bottomPen = rect.y + rect.h - pos.y;
    const m = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (m === leftPen) pos.x = rect.x - radius;
    else if (m === rightPen) pos.x = rect.x + rect.w + radius;
    else if (m === topPen) pos.y = rect.y - radius;
    else pos.y = rect.y + rect.h + radius;
  }
  return true;
}

function clampToRoom(pos: Point, radius: number, obstacles: Obstacle[]) {
  pos.x = Math.min(FLOOR_RIGHT - radius, Math.max(FLOOR_LEFT + radius, pos.x));
  pos.y = Math.min(FLOOR_BOTTOM - radius, Math.max(FLOOR_TOP + radius, pos.y));
  for (const obs of obstacles) {
    resolveCircleRect(pos, radius, obs);
  }
  pos.x = Math.min(FLOOR_RIGHT - radius, Math.max(FLOOR_LEFT + radius, pos.x));
  pos.y = Math.min(FLOOR_BOTTOM - radius, Math.max(FLOOR_TOP + radius, pos.y));
}

function pointHitsObstacle(p: Point, radius: number, obstacles: Obstacle[]): Obstacle | null {
  for (const obs of obstacles) {
    if (
      p.x + radius > obs.x &&
      p.x - radius < obs.x + obs.w &&
      p.y + radius > obs.y &&
      p.y - radius < obs.y + obs.h
    ) {
      return obs;
    }
  }
  return null;
}

function addParticles(
  run: Run,
  x: number,
  y: number,
  color: string,
  count: number,
  speed = 140,
  size = 3.5
) {
  for (let i = 0; i < count; i++) {
    const angle = random(run) * Math.PI * 2;
    const mag = (0.35 + random(run) * 0.75) * speed;
    const maxLife = 0.22 + random(run) * 0.25;
    run.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag,
      life: maxLife,
      maxLife,
      size: size * (0.7 + random(run) * 0.6),
      color,
    });
  }
  if (run.particles.length > 140) {
    run.particles.splice(0, run.particles.length - 140);
  }
}

function addDecal(run: Run, x: number, y: number, radius: number, color: string, alpha = 0.35) {
  run.decals.push({ x, y, radius, color, alpha });
  if (run.decals.length > 40) run.decals.shift();
}

function makeEnemy(
  run: Run,
  kind: EnemyKind,
  x: number,
  y: number,
  cooldownOffset: number
): Fighter {
  const specs: Record<EnemyKind, { hp: number; radius: number }> = {
    rider: { hp: 5, radius: 17 },
    buhonero: { hp: 5, radius: 16 },
    sayona: { hp: 20, radius: 22 },
    guardian: { hp: 7, radius: 18 },
    wisp: { hp: 4, radius: 13 },
    sentry: { hp: 8, radius: 18 },
    silbon: { hp: 38, radius: 24 },
  };
  const spec = specs[kind];
  return {
    id: run.nextEnemyId++,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: spec.hp,
    maxHp: spec.hp,
    radius: spec.radius,
    cooldown: 1.0 + cooldownOffset,
    windup: 0,
    hitFlash: 0,
    poison: 0,
    poisonTick: 0,
    target: { x, y },
    charge: { x: 0, y: 0 },
    charging: 0,
    attackMode: 0,
    stride: random(run) * Math.PI * 2,
  };
}

function spawnRoomEnemies(run: Run): Fighter[] {
  const layouts: EnemyKind[][] = [
    ["rider", "buhonero", "rider"],
    ["sayona"],
    ["guardian", "wisp", "guardian", "wisp"],
    ["sentry", "rider", "sentry"],
    ["silbon"],
  ];
  const roster = layouts[run.room] ?? ["rider"];
  const obs = rooms[run.room].obstacles;
  return roster.map((kind, i) => {
    const spread = (i + 1) / (roster.length + 1);
    const pos: Point = {
      x: FLOOR_LEFT + 90 + spread * (FLOOR_RIGHT - FLOOR_LEFT - 180) + (random(run) - 0.5) * 32,
      y: FLOOR_TOP + 62 + random(run) * 56,
    };
    clampToRoom(pos, 24, obs);
    return makeEnemy(run, kind, pos.x, pos.y, i * 0.35);
  });
}

function spawnPedestals(run: Run): Pedestal[] {
  const pool = RELICS.map((r) => r.id).filter((id) => !run.relics.includes(id));
  if (pool.length === 0) return [];
  const picked: RelicId[] = [];
  const copy = [...pool];
  for (let i = 0; i < 2 && copy.length > 0; i++) {
    const idx = Math.floor(random(run) * copy.length);
    picked.push(copy.splice(idx, 1)[0]);
  }
  if (picked.length === 1) {
    return [{ x: WIDTH / 2, y: 268, relicId: picked[0] }];
  }
  return [
    { x: WIDTH / 2 - 110, y: 268, relicId: picked[0] },
    { x: WIDTH / 2 + 110, y: 268, relicId: picked[1] },
  ];
}

export function applyRelic(run: Run, relicId: RelicId) {
  if (run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  const def = getRelicDef(relicId);

  if (relicId === "arepa") {
    run.maxHp += 2;
    run.hp = Math.min(run.maxHp, run.hp + 3);
  } else if (relicId === "perla") {
    run.shield = Math.max(run.shield, 1);
  }

  run.banner = {
    title: def.name.toUpperCase(),
    subtitle: `${def.region} · "${def.tagline}"`,
    color: def.color,
    timer: 3.1,
  };
  run.events.pickupCount += 1;
  addParticles(run, run.player.x, run.player.y, def.color, 20, 175, 4.5);
}

export function startRun(seed = Math.floor(Math.random() * 0x100000000)): Run {
  const run: Run = {
    room: 0,
    score: 0,
    phase: "fight",
    player: { x: WIDTH / 2, y: FLOOR_BOTTOM - 52 },
    playerVel: { x: 0, y: 0 },
    facing: { x: 0, y: -1 },
    aimDir: { x: 0, y: -1 },
    stride: 0,
    recoil: 0,
    hp: MAX_HP,
    maxHp: MAX_HP,
    shield: 0,
    invulnerable: 0,
    dodge: 0,
    shot: 0,
    relics: [],
    pedestals: [],
    orbitalAngle: 0,
    enemies: [],
    shots: [],
    enemyShots: [],
    strikes: [],
    particles: [],
    decals: [],
    time: 0,
    blessing: false,
    whistle: 0,
    whistleKind: null,
    seed: seed >>> 0,
    randomState: seed >>> 0,
    step: 0,
    hitstop: 0,
    impact: 0,
    lightning: 0,
    hurtFlash: 0,
    muzzleFlash: 0,
    lastStrike: null,
    dashTrail: [],
    banner: {
      title: rooms[0].name.toUpperCase(),
      subtitle: `${rooms[0].region} · 1× multiplicador de puntos`,
      color: rooms[0].color,
      timer: 2.3,
    },
    doorPulse: 0,
    events: {
      shotCount: 0,
      dashCount: 0,
      pickupCount: 0,
      doorCount: 0,
      whistleFarCount: 0,
      whistleNearCount: 0,
      killCount: 0,
      clearCount: 0,
    },
    nextEnemyId: 1,
  };
  run.enemies = spawnRoomEnemies(run);
  return run;
}

export function choosePath(run: Run, deeper: boolean) {
  if (run.phase !== "choice") return;
  if (!deeper || run.room === rooms.length - 1) {
    run.phase = "won";
    run.banner = {
      title: "BOTÍN EXTRAÍDO",
      subtitle: `${run.score} pts asegurados en el Teleférico`,
      color: "#4ade80",
      timer: 4,
    };
    return;
  }

  // Sorte (room 2) grants María Lionza's Sanctuary Blessing when pushing deeper!
  if (run.room === 2) {
    run.hp = Math.min(run.maxHp, run.hp + 2);
    run.blessing = true;
  }

  run.room++;
  if (hasRelic(run, "perla")) {
    run.shield = Math.max(run.shield, 1);
  }
  run.enemies = spawnRoomEnemies(run);
  run.pedestals = [];
  run.shots = [];
  run.enemyShots = [];
  run.strikes = [];
  run.decals = [];
  run.particles = [];
  run.player = { x: WIDTH / 2, y: FLOOR_BOTTOM - 52 };
  run.playerVel = { x: 0, y: 0 };
  run.facing = { x: 0, y: -1 };
  run.aimDir = { x: 0, y: -1 };
  run.dodge = 0;
  run.invulnerable = 0.45;
  run.shot = 0;
  run.impact = 0;
  run.lightning = 0;
  run.hurtFlash = 0;
  run.muzzleFlash = 0;
  run.lastStrike = null;
  run.dashTrail = [];
  run.whistleKind = null;
  run.phase = "fight";
  const next = rooms[run.room];
  run.banner = {
    title: next.name.toUpperCase(),
    subtitle: `${next.region} · ${next.multiplier}× multiplicador de puntos`,
    color: next.color,
    timer: 2.6,
  };
}

function hurtPlayer(run: Run) {
  if (run.invulnerable > 0) return;
  if (run.shield > 0) {
    run.shield -= 1;
    run.invulnerable = 0.85;
    run.hurtFlash = 0.14;
    addParticles(run, run.player.x, run.player.y, "#67e8f9", 14, 160, 4);
    return;
  }
  run.hp -= 1;
  run.invulnerable = 0.95;
  run.hurtFlash = 0.25;
  run.hitstop = 0.035;
  addParticles(run, run.player.x, run.player.y, "#fb7185", 14, 165, 4);
}

function damageEnemy(
  run: Run,
  enemy: Fighter,
  damage: number,
  knockX: number,
  knockY: number,
  applyPoison: boolean
) {
  if (enemy.hp <= 0) return;
  enemy.hp -= damage;
  enemy.hitFlash = 0.14;
  run.impact = Math.max(run.impact, 0.09);

  const kbScale = (hasRelic(run, "cuatro") ? 1.85 : 1.0) * (enemy.kind === "silbon" || enemy.kind === "sayona" ? 0.32 : 1.0);
  enemy.vx += knockX * kbScale;
  enemy.vy += knockY * kbScale;

  if (applyPoison) {
    enemy.poison = Math.max(enemy.poison, 3.0);
    enemy.poisonTick = 0.75;
  }

  addParticles(run, enemy.x, enemy.y, rooms[run.room].color, 5, 115, 3);

  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.score += Math.round(100 * rooms[run.room].multiplier);
    run.hitstop = 0.032;
    run.events.killCount += 1;
    addParticles(run, enemy.x, enemy.y, rooms[run.room].color, 18, 190, 4.5);
    addDecal(
      run,
      enemy.x,
      enemy.y,
      enemy.radius * 1.15,
      enemy.kind === "sayona" ? "#9333ea" : enemy.kind === "sentry" ? "#0284c7" : "#451a03",
      0.32
    );
  }
}

export function getOrbitalPos(run: Run): Point {
  return {
    x: run.player.x + Math.cos(run.orbitalAngle) * 44,
    y: run.player.y + Math.sin(run.orbitalAngle) * 44,
  };
}

function firePlayerShots(run: Run, aim: Point) {
  const speedBoost = hasRelic(run, "guayoyo") ? 1.12 : 1.0;
  const fireCooldown =
    (run.blessing ? 0.16 : 0.22) * (hasRelic(run, "guayoyo") ? 0.68 : 1.0);
  run.shot = fireCooldown;
  run.muzzleFlash = 0.08;
  run.recoil = 0.11;
  run.aimDir = aim;
  run.events.shotCount += 1;

  const baseDamage = 1 + (hasRelic(run, "catara") ? 1 : 0);
  const angles = hasRelic(run, "catatumbo") ? [-0.24, 0, 0.24] : [0];
  const baseAngle = Math.atan2(aim.y, aim.x);
  const shotSpeed = 490 * speedBoost;
  const color = hasRelic(run, "marialionza")
    ? "#d8b4fe"
    : hasRelic(run, "catatumbo")
      ? "#7dd3fc"
      : hasRelic(run, "catara")
        ? "#fdba74"
        : "#6ee7b7";

  for (const offset of angles) {
    const a = baseAngle + offset;
    // Signature Binding of Isaac tear momentum inheritance!
    const vx = Math.cos(a) * shotSpeed + run.playerVel.x * 0.32;
    const vy = Math.sin(a) * shotSpeed + run.playerVel.y * 0.32;
    run.shots.push({
      x: run.player.x + Math.cos(a) * 14,
      y: run.player.y + Math.sin(a) * 14,
      vx,
      vy,
      life: 0.92,
      damage: baseDamage,
      bounces: hasRelic(run, "cuatro") ? 2 : 0,
      piercing: hasRelic(run, "perla"),
      homing: hasRelic(run, "marialionza"),
      poison: hasRelic(run, "catara"),
      color,
      hitIds: [],
    });
  }
}

export function tick(run: Run, input: Input, elapsed: number) {
  if (run.phase !== "fight" && run.phase !== "choice") return;
  const dt = Math.min(0.034, Math.max(0, elapsed));
  run.time += dt;
  run.step += 1;

  if (run.banner) {
    run.banner.timer -= dt;
    if (run.banner.timer <= 0) run.banner = null;
  }

  // Hitstop micro-freeze for crunchy impact feel
  if (run.hitstop > 0) {
    run.hitstop = Math.max(0, run.hitstop - dt);
    return;
  }

  run.impact = Math.max(0, run.impact - dt);
  run.lightning = Math.max(0, run.lightning - dt);
  run.hurtFlash = Math.max(0, run.hurtFlash - dt);
  run.muzzleFlash = Math.max(0, run.muzzleFlash - dt);
  run.recoil = Math.max(0, run.recoil - dt);
  run.dodge = Math.max(0, run.dodge - dt);
  run.shot = Math.max(0, run.shot - dt);
  run.invulnerable = Math.max(0, run.invulnerable - dt);
  run.doorPulse = Math.max(0, run.doorPulse - dt);
  run.orbitalAngle += dt * 3.8;

  for (const trail of run.dashTrail) trail.alpha -= dt * 4.2;
  run.dashTrail = run.dashTrail.filter((t) => t.alpha > 0.04);

  for (const p of run.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-5 * dt);
    p.vy *= Math.exp(-5 * dt);
    p.life -= dt;
  }
  run.particles = run.particles.filter((p) => p.life > 0);

  // Player Isaac physics (acceleration + friction + dash)
  const moveDir = unit(input.move.x, input.move.y);
  if (moveDir.x || moveDir.y) run.facing = moveDir;

  if (input.dodge && run.dodge === 0) {
    run.dodge = 0.78;
    run.invulnerable = Math.max(run.invulnerable, 0.22);
    run.events.dashCount += 1;
    const dashDir = moveDir.x || moveDir.y ? moveDir : run.facing;
    run.playerVel.x = dashDir.x * 580;
    run.playerVel.y = dashDir.y * 580;
    addParticles(run, run.player.x, run.player.y + 8, "#cbd5e1", 7, 90, 3);
  }

  const dashing = run.dodge > 0.56;
  const maxSpeed = 258 * (hasRelic(run, "guayoyo") ? 1.28 : 1.0);
  if (dashing) {
    if (run.step % 2 === 0) {
      run.dashTrail.push({ x: run.player.x, y: run.player.y, alpha: 0.75 });
    }
  } else {
    const accel = 1950;
    run.playerVel.x += moveDir.x * accel * dt;
    run.playerVel.y += moveDir.y * accel * dt;
    const friction = Math.exp(-10.5 * dt);
    run.playerVel.x *= friction;
    run.playerVel.y *= friction;
    const spd = Math.hypot(run.playerVel.x, run.playerVel.y);
    if (spd > maxSpeed) {
      run.playerVel.x = (run.playerVel.x / spd) * maxSpeed;
      run.playerVel.y = (run.playerVel.y / spd) * maxSpeed;
    }
  }

  const obstacles = rooms[run.room].obstacles;
  run.player.x += run.playerVel.x * dt;
  run.player.y += run.playerVel.y * dt;
  clampToRoom(run.player, PLAYER_RADIUS, obstacles);

  const curSpeed = Math.hypot(run.playerVel.x, run.playerVel.y);
  if (curSpeed > 25) {
    run.stride += dt * (curSpeed * 0.065);
    if (run.step % 11 === 0 && !dashing) {
      addParticles(run, run.player.x, run.player.y + 12, "#94a3b866", 1, 25, 2.5);
    }
  }

  // Player shooting (Isaac Arrow keys OR mouse aim OR Space)
  let aim: Point | null = null;
  if (input.shootDir && (input.shootDir.x || input.shootDir.y)) {
    aim = unit(input.shootDir.x, input.shootDir.y);
  } else if (input.aim && input.fire) {
    aim = unit(input.aim.x - run.player.x, input.aim.y - run.player.y);
  } else if (input.fire) {
    aim = run.facing;
  }

  if (aim && (aim.x || aim.y)) {
    run.aimDir = aim;
    if (run.shot === 0) {
      firePlayerShots(run, aim);
    }
  }

  // Update player shots (homing, bouncing, obstacle collision, enemy collision)
  for (const shot of run.shots) {
    if (shot.homing && run.enemies.length > 0) {
      let nearest: Fighter | null = null;
      let bestDist = 260;
      for (const e of run.enemies) {
        if (e.hp <= 0) continue;
        const d = distance(shot, e);
        if (d < bestDist) {
          bestDist = d;
          nearest = e;
        }
      }
      if (nearest) {
        const desired = unit(nearest.x - shot.x, nearest.y - shot.y);
        const speed = Math.hypot(shot.vx, shot.vy) || 460;
        shot.vx += desired.x * speed * 5.2 * dt;
        shot.vy += desired.y * speed * 5.2 * dt;
        const norm = unit(shot.vx, shot.vy);
        shot.vx = norm.x * speed;
        shot.vy = norm.y * speed;
      }
    }

    const prevX = shot.x;
    const prevY = shot.y;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    if (shot.life <= 0) continue;

    // Wall collision / Cuatro bounce
    let hitWall = false;
    if (shot.x < FLOOR_LEFT + 6 || shot.x > FLOOR_RIGHT - 6) {
      if (shot.bounces > 0) {
        shot.vx *= -1;
        shot.bounces -= 1;
        shot.x = Math.min(FLOOR_RIGHT - 6, Math.max(FLOOR_LEFT + 6, shot.x));
        addParticles(run, shot.x, shot.y, shot.color, 3, 70, 2);
      } else {
        hitWall = true;
      }
    }
    if (shot.y < FLOOR_TOP + 6 || shot.y > FLOOR_BOTTOM - 6) {
      if (shot.bounces > 0) {
        shot.vy *= -1;
        shot.bounces -= 1;
        shot.y = Math.min(FLOOR_BOTTOM - 6, Math.max(FLOOR_TOP + 6, shot.y));
        addParticles(run, shot.x, shot.y, shot.color, 3, 70, 2);
      } else {
        hitWall = true;
      }
    }
    if (hitWall) {
      addParticles(run, shot.x, shot.y, shot.color, 4, 80, 2.5);
      shot.life = 0;
      continue;
    }

    // Obstacle collision
    const obsHit = pointHitsObstacle(shot, 5, obstacles);
    if (obsHit) {
      if (shot.bounces > 0) {
        if (prevX <= obsHit.x || prevX >= obsHit.x + obsHit.w) shot.vx *= -1;
        else shot.vy *= -1;
        shot.x = prevX;
        shot.y = prevY;
        shot.bounces -= 1;
      } else {
        addParticles(run, shot.x, shot.y, shot.color, 4, 75, 2.5);
        shot.life = 0;
        continue;
      }
    }

    // Sayona decoys absorb non-piercing shots
    if (
      run.room === 1 &&
      !shot.piercing &&
      run.enemies.some(
        (e) =>
          e.kind === "sayona" &&
          e.windup > 0 &&
          echoes(e).some((echo) => distance(shot, echo) < 18)
      )
    ) {
      addParticles(run, shot.x, shot.y, "#e879f9", 6, 95, 2.5);
      shot.life = 0;
      continue;
    }

    // Enemy hit check
    for (const enemy of run.enemies) {
      if (enemy.hp <= 0 || shot.hitIds.includes(enemy.id)) continue;
      if (distance(shot, enemy) < enemy.radius + 7) {
        const dir = unit(shot.vx, shot.vy);
        damageEnemy(run, enemy, shot.damage, dir.x * 165, dir.y * 165, shot.poison);
        shot.hitIds.push(enemy.id);
        if (!shot.piercing) {
          shot.life = 0;
          break;
        }
      }
    }
  }
  run.shots = run.shots.filter((s) => s.life > 0);

  // If room is cleared ("choice"), let player pick up Venezuelan relic pedestal & walk through physical doors!
  if (run.phase === "choice") {
    for (const ped of run.pedestals) {
      if (distance(run.player, ped) < 34) {
        applyRelic(run, ped.relicId);
        run.pedestals = [];
        break;
      }
    }
    // Check walking into the physical top doors!
    if (run.player.y <= FLOOR_TOP + PLAYER_RADIUS + 8) {
      if (Math.abs(run.player.x - EXTRACT_DOOR.x) < EXTRACT_DOOR.w * 0.48) {
        choosePath(run, false);
        return;
      }
      if (Math.abs(run.player.x - NEXT_DOOR.x) < NEXT_DOOR.w * 0.48) {
        choosePath(run, true);
        return;
      }
    }
    return;
  }

  // Cristal del Roraima orbital: blocks enemy shots & damages enemies on contact
  const orbital = hasRelic(run, "roraima") ? getOrbitalPos(run) : null;
  if (orbital) {
    for (const enemy of run.enemies) {
      if (enemy.hp > 0 && enemy.hitFlash === 0 && distance(orbital, enemy) < enemy.radius + 11) {
        const dir = unit(enemy.x - orbital.x, enemy.y - orbital.y);
        damageEnemy(run, enemy, 1, dir.x * 190, dir.y * 190, false);
      }
    }
  }

  // Update timed sky lightning strikes (Catatumbo)
  for (const strike of run.strikes) {
    strike.timer -= dt;
    if (strike.timer <= 0) {
      run.lightning = 0.2;
      run.lastStrike = { x: strike.x, y: strike.y };
      addParticles(run, strike.x, strike.y, "#7dd3fc", 16, 190, 4);
      addDecal(run, strike.x, strike.y, strike.radius * 0.42, "#0c4a6e", 0.42);
      if (distance(strike, run.player) < strike.radius) {
        hurtPlayer(run);
      }
    }
  }
  run.strikes = run.strikes.filter((s) => s.timer > 0);

  // Update enemy projectiles
  for (const eshot of run.enemyShots) {
    eshot.x += eshot.vx * dt;
    eshot.y += eshot.vy * dt;
    eshot.life -= dt;
    if (eshot.life <= 0) continue;

    if (
      eshot.x < FLOOR_LEFT + 4 ||
      eshot.x > FLOOR_RIGHT - 4 ||
      eshot.y < FLOOR_TOP + 4 ||
      eshot.y > FLOOR_BOTTOM - 4 ||
      pointHitsObstacle(eshot, eshot.radius * 0.7, obstacles)
    ) {
      addParticles(run, eshot.x, eshot.y, eshot.color, 3, 65, 2.2);
      eshot.life = 0;
      continue;
    }

    if (orbital && distance(eshot, orbital) < eshot.radius + 12) {
      addParticles(run, eshot.x, eshot.y, "#34d399", 6, 110, 3);
      eshot.life = 0;
      continue;
    }

    if (distance(eshot, run.player) < eshot.radius + PLAYER_RADIUS - 3) {
      hurtPlayer(run);
      eshot.life = 0;
    }
  }
  run.enemyShots = run.enemyShots.filter((s) => s.life > 0);

  // Enemy AI & movement
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

    // Poison DoT from Catara Picante
    if (enemy.poison > 0) {
      enemy.poison -= dt;
      enemy.poisonTick -= dt;
      if (enemy.poisonTick <= 0) {
        enemy.poisonTick = 0.75;
        damageEnemy(run, enemy, 1, 0, 0, false);
        if (enemy.hp <= 0) continue;
      }
    }

    // Apply knockback velocity with friction
    if (Math.hypot(enemy.vx, enemy.vy) > 4) {
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
      enemy.vx *= Math.exp(-9 * dt);
      enemy.vy *= Math.exp(-9 * dt);
      clampToRoom(enemy, enemy.radius, obstacles);
    }

    // Rider / Silbon charge state
    if (enemy.charging > 0) {
      enemy.charging -= dt;
      const chargeSpeed = enemy.kind === "silbon" ? 440 : 420;
      enemy.x += enemy.charge.x * chargeSpeed * dt;
      enemy.y += enemy.charge.y * chargeSpeed * dt;
      clampToRoom(enemy, enemy.radius, obstacles);
      if (run.step % 3 === 0) {
        addDecal(run, enemy.x, enemy.y + 10, 7, "#0f172a", 0.25);
      }
      if (distance(enemy, run.player) < enemy.radius + PLAYER_RADIUS - 2) {
        hurtPlayer(run);
      }
      continue;
    }

    // Windup telegraph state
    if (enemy.windup > 0) {
      enemy.windup -= dt;
      if (enemy.windup <= 0) {
        if (enemy.kind === "rider") {
          enemy.charging = 0.36;
          enemy.charge = unit(enemy.target.x - enemy.x, enemy.target.y - enemy.y);
        } else if (enemy.kind === "buhonero") {
          const base = Math.atan2(enemy.target.y - enemy.y, enemy.target.x - enemy.x);
          for (const spread of [-0.34, 0, 0.34]) {
            run.enemyShots.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(base + spread) * 235,
              vy: Math.sin(base + spread) * 235,
              life: 2.2,
              radius: 6,
              color: "#fbbf24",
            });
          }
        } else if (enemy.kind === "sayona") {
          // 6-orb violet spectral tear ring + teleport toward mist
          const base = run.time;
          for (let k = 0; k < 6; k++) {
            const a = base + (k * Math.PI * 2) / 6;
            run.enemyShots.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(a) * 195,
              vy: Math.sin(a) * 195,
              life: 2.6,
              radius: 7,
              color: "#e879f9",
            });
          }
          addDecal(run, enemy.x, enemy.y, 18, "#581c87", 0.3);
        } else if (enemy.kind === "guardian") {
          const base = (enemy.attackMode++ % 2) * (Math.PI / 4);
          for (let k = 0; k < 4; k++) {
            const a = base + (k * Math.PI) / 2;
            run.enemyShots.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(a) * 205,
              vy: Math.sin(a) * 205,
              life: 2.5,
              radius: 6.5,
              color: "#4ade80",
            });
          }
        } else if (enemy.kind === "wisp") {
          const dir = unit(run.player.x - enemy.x, run.player.y - enemy.y);
          run.enemyShots.push({
            x: enemy.x,
            y: enemy.y,
            vx: dir.x * 230,
            vy: dir.y * 230,
            life: 2.0,
            radius: 5.5,
            color: "#67e8f9",
          });
        } else if (enemy.kind === "sentry") {
          const base = (enemy.attackMode++ % 2) * (Math.PI / 4);
          for (let k = 0; k < 4; k++) {
            const a = base + (k * Math.PI) / 2;
            run.enemyShots.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(a) * 235,
              vy: Math.sin(a) * 235,
              life: 2.2,
              radius: 6,
              color: "#38bdf8",
            });
          }
          run.strikes.push({
            x: enemy.target.x,
            y: enemy.target.y,
            radius: 56,
            timer: 0.65,
            maxTimer: 0.65,
            color: "#38bdf8",
          });
        } else if (enemy.kind === "silbon") {
          const enraged = enemy.hp <= enemy.maxHp / 2;
          if (enemy.attackMode === 0) {
            // Distant whistle -> he was RIGHT NEAR YOU: sudden ambush lunge!
            enemy.charging = enraged ? 0.42 : 0.34;
            enemy.charge = unit(run.player.x - enemy.x, run.player.y - enemy.y);
            if (distance(enemy.target, run.player) < attackRadius(run.room, enemy)) {
              hurtPlayer(run);
            }
          } else {
            // Loud/close whistle -> bone spiral volley from afar!
            const count = enraged ? 10 : 7;
            const base = run.time * 1.4;
            for (let k = 0; k < count; k++) {
              const a = base + (k * Math.PI * 2) / count;
              run.enemyShots.push({
                x: enemy.x,
                y: enemy.y,
                vx: Math.cos(a) * (enraged ? 245 : 210),
                vy: Math.sin(a) * (enraged ? 245 : 210),
                life: 2.8,
                radius: 7,
                color: "#fed7aa",
                bone: true,
              });
            }
          }
        }
      }
      continue;
    }

    // Cooldown + movement
    enemy.cooldown -= dt;
    const dist = distance(enemy, run.player);
    const triggerRange =
      enemy.kind === "silbon" || enemy.kind === "sentry" || enemy.kind === "buhonero"
        ? 380
        : enemy.kind === "sayona"
          ? 290
          : 230;

    if (dist < triggerRange && enemy.cooldown <= 0) {
      enemy.target = { ...run.player };
      if (enemy.kind === "silbon") {
        const enraged = enemy.hp <= enemy.maxHp / 2;
        enemy.attackMode = (enemy.attackMode + 1) % 2;
        enemy.windup = enraged ? 0.62 : 0.82;
        enemy.cooldown = enraged ? 0.65 : 1.05;
        run.whistle += 1;
        if (enemy.attackMode === 0) {
          run.whistleKind = "far";
          run.events.whistleFarCount += 1;
        } else {
          run.whistleKind = "near";
          run.events.whistleNearCount += 1;
        }
      } else {
        enemy.windup = enemy.kind === "rider" ? 0.56 : 0.62;
        enemy.cooldown = enemy.kind === "sayona" ? 1.25 : 1.45;
      }
    } else {
      const preferredDist =
        enemy.kind === "buhonero" || enemy.kind === "sentry" ? 165 : 42;
      const spdMap: Record<EnemyKind, number> = {
        rider: 98,
        buhonero: 78,
        sayona: 112,
        guardian: 84,
        wisp: 122,
        sentry: 68,
        silbon: enemy.hp <= enemy.maxHp / 2 ? 132 : 104,
      };
      const dir = unit(run.player.x - enemy.x, run.player.y - enemy.y);
      const sign = dist > preferredDist ? 1 : dist < preferredDist - 35 ? -0.6 : 0;
      if (sign !== 0) {
        enemy.x += dir.x * sign * spdMap[enemy.kind] * dt;
        enemy.y += dir.y * sign * spdMap[enemy.kind] * dt;
        enemy.stride += dt * 7;
        clampToRoom(enemy, enemy.radius, obstacles);
      }
    }

    // Contact damage
    if (distance(enemy, run.player) < enemy.radius + PLAYER_RADIUS - 3) {
      hurtPlayer(run);
    }
  }

  run.enemies = run.enemies.filter((e) => e.hp > 0);

  if (run.hp <= 0) {
    run.hp = 0;
    run.score = 0;
    run.phase = "lost";
    run.banner = {
      title: "BOTÍN PERDIDO",
      subtitle: `Caíste en ${rooms[run.room].name}`,
      color: "#fb7185",
      timer: 5,
    };
  } else if (run.enemies.length === 0) {
    run.score += Math.round(150 * rooms[run.room].multiplier);
    run.enemyShots = [];
    run.strikes = [];
    run.events.clearCount += 1;

    if (run.room === rooms.length - 1) {
      run.phase = "won";
      run.banner = {
        title: "¡EL SILBÓN DERROTADO · 10×!",
        subtitle: `Extracción automática: ${run.score.toLocaleString()} pts`,
        color: "#facc15",
        timer: 6,
      };
    } else {
      run.phase = "choice";
      run.doorPulse = 1.2;
      run.events.doorCount += 1;
      run.pedestals = spawnPedestals(run);
      run.banner = {
        title: "PUERTAS ABIERTAS",
        subtitle: "Toma una Reliquia y cruza: Extraer (izq.) o Seguir (der.)",
        color: "#4ade80",
        timer: 3.4,
      };
    }
  }
}
