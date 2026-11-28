import type { MoveLogEntry, RunStatus } from "./types";

export const WIDTH = 860;
export const HEIGHT = 520;
export const WALL = 76;
export const FLOOR_LEFT = WALL;
export const FLOOR_RIGHT = WIDTH - WALL;
export const FLOOR_TOP = WALL;
export const FLOOR_BOTTOM = HEIGHT - WALL;
export const MAX_HP = 6; // 6 half-hearts = 3 full hearts base (can expand up to 10 with arepas)
export const HARD_MAX_HP = 10;
export const ACTION_HZ = 60;
export const ACTION_RULES_VERSION = 3;

export type DoorSide = "up" | "down" | "left" | "right";
export type RoomKind = "entry" | "combat" | "bodega" | "boss";

export type RelicId =
  | "bate"
  | "tambor"
  | "prisma"
  | "yare"
  | "arepa"
  | "malta"
  | "cuatro"
  | "catara"
  | "guayoyo"
  | "catatumbo"
  | "marialionza"
  | "perla";

export interface RelicDef {
  id: RelicId;
  name: string;
  regionTag: string;
  desc: string;
  badgeColor: string;
  artKey?: "tambor_bate" | "arepa" | "chavito";
}

export const RELICS: Record<RelicId, RelicDef> = {
  bate: {
    id: "bate",
    name: "Bate de Béisbol LVBP",
    regionTag: "Caracas · Valencia",
    desc: "+1 daño, empuje brutal y tu dash batea balas enemigas",
    badgeColor: "#f59e0b",
    artKey: "tambor_bate",
  },
  tambor: {
    id: "tambor",
    name: "Tambor de Barlovento",
    regionTag: "Miranda · Costa",
    desc: "Al hacer dash liberas una onda rítmica que daña y empuja",
    badgeColor: "#ec4899",
    artKey: "tambor_bate",
  },
  prisma: {
    id: "prisma",
    name: "Prisma Cinético",
    regionTag: "Caracas · Cruz-Diez",
    desc: "Tiro tricolor +22% cadencia y rayo cinético perforante",
    badgeColor: "#22d3ee",
  },
  yare: {
    id: "yare",
    name: "Máscara de Diablo de Yare",
    regionTag: "Miranda · Yare",
    desc: "+1 daño y aura que frena a los enemigos cercanos (-22%)",
    badgeColor: "#ef4444",
  },
  arepa: {
    id: "arepa",
    name: "Arepa Reina Pepiada",
    regionTag: "Todo el País",
    desc: "+1 corazón máximo permanente y cura +2 de vida al instante",
    badgeColor: "#facc15",
    artKey: "arepa",
  },
  malta: {
    id: "malta",
    name: "Malta Bien Fría",
    regionTag: "Bodega Nacional",
    desc: "+22% velocidad de paso y dash un 28% más rápido",
    badgeColor: "#a855f7",
  },
  cuatro: {
    id: "cuatro",
    name: "Cuatro Llanero",
    regionTag: "Los Llanos",
    desc: "Acorde doble: disparas 2 proyectiles en abanico cerrado",
    badgeColor: "#38bdf8",
  },
  catara: {
    id: "catara",
    name: "Ají Catara Amazónico",
    regionTag: "Amazonas",
    desc: "+1 daño, proyectil veloz y mayor retroceso al impacto",
    badgeColor: "#f97316",
  },
  guayoyo: {
    id: "guayoyo",
    name: "Guayoyo Andino",
    regionTag: "Mérida · Táchira",
    desc: "Cadencia +30% y paso ágil de montaña (+14%)",
    badgeColor: "#d97706",
  },
  catatumbo: {
    id: "catatumbo",
    name: "Rayo del Catatumbo",
    regionTag: "Zulia · Sur del Lago",
    desc: "Mayor alcance eléctrico y chispazo en cadena al impactar",
    badgeColor: "#06b6d4",
  },
  marialionza: {
    id: "marialionza",
    name: "Amuleto de Sorte",
    regionTag: "Yaracuy",
    desc: "Escudo místico que bloquea 1 golpe al entrar a cada estado",
    badgeColor: "#eab308",
  },
  perla: {
    id: "perla",
    name: "Perla de Margarita",
    regionTag: "Nueva Esparta",
    desc: "Imán amplio de Chavitos, +15% velocidad de tiro y +150 pts",
    badgeColor: "#f472b6",
    artKey: "chavito",
  },
};

export type ObstacleKind =
  | "arepera"
  | "altar"
  | "palafito"
  | "tepuy"
  | "teleferico"
  | "bodega";

export interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: ObstacleKind;
  destructible: boolean;
  hp: number;
}

export interface Pedestal {
  x: number;
  y: number;
  itemKind: "relic" | "heal";
  relicId?: RelicId;
  title: string;
  subtitle: string;
  cost: number;
  taken: boolean;
}

export interface Pickup {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: "chavito" | "arepa";
  value: number;
  age: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  maxT: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shield: number;
  coins: number;
  cd: number;
  dash: number;
  dashCd: number;
  dashVx: number;
  dashVy: number;
  invuln: number;
  facingX: number;
  facingY: number;
  stride: number;
  recoil: number;
  shotsFired: number;
  stepTimer: number;
}

export type EnemyKind =
  | "rider"
  | "buhonero"
  | "sayona"
  | "guardian"
  | "sentry"
  | "anima"
  | "diablo"
  | "silbon";

export interface Enemy {
  id: number;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  r: number;
  speed: number;
  t: number;
  cd: number;
  boss: boolean;
  decoy: boolean;
  charge: number;
  cx: number;
  cy: number;
  phase2: boolean;
  hitFlash: number;
  facingX: number;
  animSeed: number;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  enemy: boolean;
  r: number;
  dmg: number;
  life: number;
  maxLife: number;
  color: string;
  pierce: number;
  chain: number;
  seedColor?: number;
}

export interface Hazard {
  x: number;
  y: number;
  r: number;
  t: number;
  hit: boolean;
}

export interface PulseRing {
  x: number;
  y: number;
  maxR: number;
  t: number;
  maxT: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  max: number;
  color: string;
  r: number;
}

export interface RoomData {
  id: string;
  gx: number;
  gy: number;
  kind: RoomKind;
  label: string;
  hint: string;
  doors: DoorSide[];
  visited: boolean;
  cleared: boolean;
  obstacles: Obstacle[];
  pedestals: Pedestal[];
  pickups: Pickup[];
  enemies: Enemy[];
  hazards: Hazard[];
  spawnedEnemiesOnce: boolean;
}

export interface RegionInfo {
  n: number;
  mult: number;
  name: string;
  tag: string;
  legend: string;
  cultureNote: string;
  tip: string;
  art: string;
  accent: string;
  floorTop: string;
  floorBot: string;
}

export const REGIONS: RegionInfo[] = [
  {
    n: 1,
    mult: 1,
    name: "Caracas · Chacaíto y Tuy",
    tag: "Capital · Piso 1",
    legend: "Diablos de Yare, Moto-Piratas y Semáforos",
    cultureNote: "Arepas, metro nocturno, béisbol y tambores en el bulevar",
    tip: "Entra al norte para pelear, pasa por La Bodega del Pana y elige entre Extraer o Bajar.",
    art: "chacaito",
    accent: "#f59e0b",
    floorTop: "#1f1520",
    floorBot: "#0e0c18",
  },
  {
    n: 2,
    mult: 1.5,
    name: "Niebla de La Sayona",
    tag: "Leyenda · Piso 2",
    legend: "La Sayona y sus reflejos de neblina",
    cultureNote: "Palafitos antiguos, caminos de bruma y gaitas lejanas",
    tip: "Dos reflejos son trampa: dispara a la Sayona que proyecta sombra real en el suelo.",
    art: "sayona",
    accent: "#c084fc",
    floorTop: "#1c1328",
    floorBot: "#0d0917",
  },
  {
    n: 3,
    mult: 2.5,
    name: "Montaña de Sorte · Barlovento",
    tag: "Yaracuy · Piso 3",
    legend: "Altar de María Lionza y Tambor Mayor",
    cultureNote: "Velas votivas, selva húmeda, tambores cumaco y fe popular",
    tip: "Visita la Bodega del Pana antes del jefe si necesitas curarte con una Reina Pepiada.",
    art: "sorte",
    accent: "#22d3ee",
    floorTop: "#101e20",
    floorBot: "#091114",
  },
  {
    n: 4,
    mult: 5,
    name: "Relámpago del Catatumbo",
    tag: "Zulia · Piso 4",
    legend: "Tormenta Eterna sobre el Lago de Maracaibo",
    cultureNote: "Palafitos iluminados por relámpagos silenciosos y patacones",
    tip: "Cuando el suelo brille en cian y oro, esquiva con Shift o Barra antes del rayo.",
    art: "catatumbo",
    accent: "#38bdf8",
    floorTop: "#101829",
    floorBot: "#080c17",
  },
  {
    n: 5,
    mult: 10,
    name: "Llano Adentro · El Silbón",
    tag: "Apure · Piso 5 (10×)",
    legend: "El Silbón del Llano",
    cultureNote: "Sabana abierta, cuatro llanero, horizonte eléctrico y viento",
    tip: "Al llegar a mitad de vida lanza su silbido mortal: mantén distancia y remata por el 10×.",
    art: "silbon",
    accent: "#34d399",
    floorTop: "#132119",
    floorBot: "#080f0c",
  },
];

// Boss North Wall Doors (only in room.kind === "boss" once boss cleared)
export const EXTRACT_DOOR = { x: 260, y: FLOOR_TOP, w: 92 };
export const NEXT_DOOR = { x: 600, y: FLOOR_TOP, w: 92 };

export interface RunInput {
  mx: number;
  my: number;
  ax: number;
  ay: number;
  dash: boolean;
}

export interface ActionRun {
  runId: string;
  callsign: string;
  seed: number;
  rngState: number;
  rulesVersion: number;
  tickCount: number;
  region: number;
  maxFloorReached: number;
  phase: "play" | "won" | "lost";
  outcome: "extracted" | "cleared" | "eliminated" | null;
  baseScore: number;
  score: number;
  kills: number;
  time: number;
  shake: number;
  hitstop: number;
  banner: string;
  bannerT: number;
  relics: RelicId[];
  rooms: RoomData[];
  currentRoomId: string;
  doorCooldown: number;
  roomTransitionT: number;
  roomTransitionDir: DoorSide | null;
  player: Player;
  shots: Shot[];
  rings: PulseRing[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  events: string[];
  moveLog: MoveLogEntry[];
  nextId: number;
}

const ALL_RELIC_IDS = Object.keys(RELICS) as RelicId[];

export function nextRand(run: ActionRun): number {
  let t = (run.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function regionInfo(n: number): RegionInfo {
  return REGIONS[Math.max(0, Math.min(REGIONS.length - 1, n - 1))];
}

export function currentRoom(run: ActionRun): RoomData {
  return run.rooms.find((r) => r.id === run.currentRoomId) ?? run.rooms[0];
}

export function scoreWith(base: number, mult: number): number {
  return Math.round(base * mult);
}

export function getDamage(run: ActionRun): number {
  let d = 1;
  if (run.relics.includes("catara")) d += 1;
  if (run.relics.includes("bate")) d += 1;
  if (run.relics.includes("yare")) d += 1;
  return d;
}

function getFireRate(run: ActionRun): number {
  let cd = 0.25;
  if (run.relics.includes("guayoyo")) cd *= 0.72;
  if (run.relics.includes("prisma")) cd *= 0.78;
  if (run.relics.includes("perla")) cd *= 0.85;
  return Math.max(0.11, cd);
}

function getMoveSpeed(run: ActionRun): number {
  let sp = 248;
  if (run.relics.includes("guayoyo")) sp *= 1.14;
  if (run.relics.includes("malta")) sp *= 1.22;
  return sp;
}

function getDashCooldown(run: ActionRun): number {
  let dc = 1.0;
  if (run.relics.includes("malta")) dc *= 0.72;
  return dc;
}

export function getOutcomeStatus(run: ActionRun): RunStatus {
  if (run.outcome === "cleared") return "cleared";
  if (run.outcome === "extracted") return "extracted";
  if (run.outcome === "eliminated") return "eliminated";
  return "active";
}

function appendLog(
  run: ActionRun,
  action: string,
  summary: string
): void {
  run.moveLog.push({
    turn: run.moveLog.length,
    floor: run.region,
    action,
    summary,
  });
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function addFloat(
  run: ActionRun,
  x: number,
  y: number,
  text: string,
  color = "#fef08a"
): void {
  run.floatingTexts.push({ x, y, text, color, t: 0, maxT: 1.05 });
}

function burst(
  run: ActionRun,
  x: number,
  y: number,
  color: string,
  n = 10,
  sp = 150
): void {
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + nextRand(run) * 0.5;
    const s = sp * (0.45 + nextRand(run) * 0.75);
    run.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      t: 0,
      max: 0.25 + nextRand(run) * 0.3,
      color,
      r: 2 + nextRand(run) * 2.5,
    });
  }
}

function spawnEnemy(
  run: ActionRun,
  kind: EnemyKind,
  x: number,
  y: number,
  decoy = false
): Enemy {
  const id = run.nextId++;
  const n = run.region;
  const specs: Record<
    EnemyKind,
    { name: string; hp: number; r: number; speed: number; boss?: boolean }
  > = {
    rider: {
      name: "Moto-Pirata",
      hp: 3 + (n > 2 ? 1 : 0),
      r: 22,
      speed: 132,
    },
    buhonero: {
      name: "Semáforo Rebelde",
      hp: 3 + (n > 2 ? 1 : 0),
      r: 21,
      speed: 74,
    },
    diablo: {
      name: "Diablo de Yare",
      hp: n <= 2 ? 6 : 7,
      r: 23,
      speed: 112,
      boss: n === 1,
    },
    sayona: {
      name: decoy ? "Reflejo de Sayona" : "La Sayona",
      hp: decoy ? 2 : 11,
      r: 25,
      speed: decoy ? 92 : 108,
      boss: !decoy,
    },
    guardian: {
      name: "Espíritu de Sorte",
      hp: 13,
      r: 26,
      speed: 92,
      boss: true,
    },
    sentry: {
      name: "Torre del Puente",
      hp: 6,
      r: 22,
      speed: 44,
    },
    anima: {
      name: "Ánima del Llano",
      hp: 4,
      r: 19,
      speed: 126,
    },
    silbon: {
      name: "El Silbón",
      hp: 18,
      r: 28,
      speed: 116,
      boss: true,
    },
  };
  const s = specs[kind];
  return {
    id,
    kind,
    name: s.name,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: s.hp,
    maxHp: s.hp,
    r: s.r,
    speed: s.speed,
    t: 0,
    cd: 0.9 + nextRand(run) * 0.7,
    boss: Boolean(s.boss) || (kind === "diablo" && n === 1),
    decoy,
    charge: 0,
    cx: 0,
    cy: 0,
    phase2: false,
    hitFlash: 0,
    facingX: x > WIDTH / 2 ? -1 : 1,
    animSeed: nextRand(run) * Math.PI * 2,
  };
}

function makeRoomObstacles(
  kind: RoomKind,
  floor: number,
  seedRoll: number
): Obstacle[] {
  if (kind === "entry") {
    return [];
  }
  if (kind === "bodega") {
    return [
      {
        x: WIDTH / 2,
        y: FLOOR_TOP + 76,
        w: 118,
        h: 72,
        kind: "bodega",
        destructible: false,
        hp: 99,
      },
    ];
  }
  if (kind === "boss") {
    const k: ObstacleKind =
      floor === 1
        ? "teleferico"
        : floor === 2
          ? "palafito"
          : floor === 3
            ? "altar"
            : floor === 4
              ? "palafito"
              : "tepuy";
    return [
      { x: 245, y: 205, w: 72, h: 60, kind: k, destructible: floor <= 2, hp: 5 },
      { x: 615, y: 205, w: 72, h: 60, kind: k, destructible: floor <= 2, hp: 5 },
    ];
  }
  // combat rooms: authentic Isaac pillar patterns
  const variant = Math.floor(seedRoll * 2);
  const k1: ObstacleKind =
    floor === 1
      ? "arepera"
      : floor === 2
        ? "palafito"
        : floor === 3
          ? "altar"
          : floor === 4
            ? "palafito"
            : "tepuy";
  const k2: ObstacleKind =
    floor === 1
      ? "teleferico"
      : floor === 3
        ? "tepuy"
        : floor === 4
          ? "tepuy"
          : k1;
  if (variant === 0) {
    return [
      { x: 265, y: 190, w: 74, h: 62, kind: k1, destructible: true, hp: 4 },
      { x: 595, y: 330, w: 74, h: 62, kind: k2, destructible: true, hp: 4 },
    ];
  }
  return [
    { x: 265, y: 328, w: 74, h: 62, kind: k1, destructible: true, hp: 4 },
    { x: 595, y: 192, w: 74, h: 62, kind: k2, destructible: true, hp: 4 },
  ];
}

function makeRoomEnemies(run: ActionRun, kind: RoomKind, floor: number): Enemy[] {
  if (kind === "entry" || kind === "bodega") return [];
  if (kind === "combat") {
    if (floor === 1) {
      return [
        spawnEnemy(run, "rider", 230, 175),
        spawnEnemy(run, "buhonero", 630, 185),
        spawnEnemy(run, "rider", 625, 345),
      ];
    }
    if (floor === 2) {
      return [
        spawnEnemy(run, "buhonero", 230, 185),
        spawnEnemy(run, "anima", 625, 185),
        spawnEnemy(run, "rider", 430, 155),
      ];
    }
    if (floor === 3) {
      return [
        spawnEnemy(run, "diablo", 235, 195),
        spawnEnemy(run, "buhonero", 625, 200),
        spawnEnemy(run, "anima", 435, 160),
      ];
    }
    if (floor === 4) {
      return [
        spawnEnemy(run, "sentry", 220, 185),
        spawnEnemy(run, "sentry", 640, 185),
        spawnEnemy(run, "rider", 430, 165),
        spawnEnemy(run, "buhonero", 430, 340),
      ];
    }
    return [
      spawnEnemy(run, "anima", 215, 180),
      spawnEnemy(run, "diablo", 640, 180),
      spawnEnemy(run, "anima", 220, 345),
      spawnEnemy(run, "rider", 640, 345),
    ];
  }

  // boss room
  if (floor === 1) {
    const boss = spawnEnemy(run, "diablo", 430, 185);
    boss.boss = true;
    boss.hp = 9;
    boss.maxHp = 9;
    boss.name = "Diablo Mayor de Yare";
    return [boss, spawnEnemy(run, "rider", 250, 165)];
  }
  if (floor === 2) {
    const sayona = spawnEnemy(run, "sayona", 430, 165, false);
    sayona.boss = true;
    return [
      sayona,
      spawnEnemy(run, "sayona", 240, 210, true),
      spawnEnemy(run, "sayona", 620, 210, true),
    ];
  }
  if (floor === 3) {
    const guardian = spawnEnemy(run, "guardian", 430, 170);
    guardian.name = "Cacique de Sorte";
    return [
      guardian,
      spawnEnemy(run, "diablo", 235, 220),
      spawnEnemy(run, "buhonero", 625, 220),
    ];
  }
  if (floor === 4) {
    const main = spawnEnemy(run, "sentry", 430, 175);
    main.boss = true;
    main.hp = 15;
    main.maxHp = 15;
    main.r = 28;
    main.name = "Faro del Catatumbo";
    return [
      main,
      spawnEnemy(run, "sentry", 225, 180),
      spawnEnemy(run, "buhonero", 635, 210),
    ];
  }
  const boss = spawnEnemy(run, "silbon", 430, 175);
  return [
    boss,
    spawnEnemy(run, "anima", 240, 220),
    spawnEnemy(run, "anima", 620, 220),
  ];
}

function pickRandomUnownedRelic(run: ActionRun): RelicId {
  const pool = ALL_RELIC_IDS.filter((r) => !run.relics.includes(r));
  const src = pool.length > 0 ? pool : ALL_RELIC_IDS;
  return src[Math.floor(nextRand(run) * src.length) % src.length];
}

function buildFloorRooms(run: ActionRun, floor: number): void {
  const reg = regionInfo(floor);
  const bodegaOnRight = nextRand(run) >= 0.5;
  const bodegaGx = bodegaOnRight ? 2 : 0;
  const bodegaDoorFromCombat: DoorSide = bodegaOnRight ? "right" : "left";
  const combatDoorFromBodega: DoorSide = bodegaOnRight ? "left" : "right";

  const entryRoom: RoomData = {
    id: `${floor}_entry`,
    gx: 1,
    gy: 2,
    kind: "entry",
    label: `Entrada · ${reg.name}`,
    hint: `Piso ${floor} (${reg.mult}×) · Avanza al Norte`,
    doors: ["up"],
    visited: true,
    cleared: true,
    obstacles: makeRoomObstacles("entry", floor, nextRand(run)),
    pedestals: [],
    pickups: [],
    enemies: [],
    hazards: [],
    spawnedEnemiesOnce: true,
  };

  const combatRoom: RoomData = {
    id: `${floor}_combat`,
    gx: 1,
    gy: 1,
    kind: "combat",
    label: `Callejón ${reg.tag}`,
    hint: reg.cultureNote,
    doors: ["up", "down", bodegaDoorFromCombat],
    visited: false,
    cleared: false,
    obstacles: makeRoomObstacles("combat", floor, nextRand(run)),
    pedestals: [],
    pickups: [],
    enemies: makeRoomEnemies(run, "combat", floor),
    hazards: [],
    spawnedEnemiesOnce: true,
  };

  const relicChoice = pickRandomUnownedRelic(run);
  const relicDef = RELICS[relicChoice];
  const relicCost = floor === 1 ? 0 : floor <= 3 ? 3 : 4;
  const bodegaRoom: RoomData = {
    id: `${floor}_bodega`,
    gx: bodegaGx,
    gy: 1,
    kind: "bodega",
    label: "La Bodega del Pana",
    hint:
      relicCost === 0
        ? "Obsequio de bienvenida del pana + combo Arepa/Malta"
        : "Compra reliquias o una Reina Pepiada con Chavitos",
    doors: [combatDoorFromBodega],
    visited: false,
    cleared: true,
    obstacles: makeRoomObstacles("bodega", floor, nextRand(run)),
    pedestals: [
      {
        x: 315,
        y: 330,
        itemKind: "relic",
        relicId: relicChoice,
        title: relicDef.name,
        subtitle: relicDef.desc,
        cost: relicCost,
        taken: false,
      },
      {
        x: 545,
        y: 330,
        itemKind: "heal",
        title: "Malta + Reina Pepiada",
        subtitle: "+1 corazón de vida y dash fresco",
        cost: 2,
        taken: false,
      },
    ],
    pickups: [],
    enemies: [],
    hazards: [],
    spawnedEnemiesOnce: true,
  };

  const bossRoom: RoomData = {
    id: `${floor}_boss`,
    gx: 1,
    gy: 0,
    kind: "boss",
    label: `Jefe · ${reg.legend}`,
    hint: reg.tip,
    doors: ["down"],
    visited: false,
    cleared: false,
    obstacles: makeRoomObstacles("boss", floor, nextRand(run)),
    pedestals: [],
    pickups: [],
    enemies: makeRoomEnemies(run, "boss", floor),
    hazards: [],
    spawnedEnemiesOnce: true,
  };

  run.rooms = [entryRoom, combatRoom, bodegaRoom, bossRoom];
  run.currentRoomId = entryRoom.id;
  run.player.x = WIDTH / 2;
  run.player.y = FLOOR_BOTTOM - 58;
  run.player.vx = 0;
  run.player.vy = 0;
  run.shots = [];
  run.rings = [];
  run.particles = [];
  run.doorCooldown = 0.25;
  if (run.relics.includes("marialionza") && run.player.shield === 0) {
    run.player.shield = 1;
  }
  run.banner = `Piso ${floor} · ${reg.name} (${reg.mult}×)`;
  run.bannerT = 2.6;
}

export function startRun(seed = 104729, callsign = "ChamoRunner", runId?: string): ActionRun {
  const id = runId || `act_${seed}_${Math.abs((seed * 2654435761) | 0).toString(36).slice(0, 6)}`;
  const run: ActionRun = {
    runId: id,
    callsign,
    seed,
    rngState: seed >>> 0 || 1,
    rulesVersion: ACTION_RULES_VERSION,
    tickCount: 0,
    region: 1,
    maxFloorReached: 1,
    phase: "play",
    outcome: null,
    baseScore: 0,
    score: 0,
    kills: 0,
    time: 0,
    shake: 0,
    hitstop: 0,
    banner: "",
    bannerT: 0,
    relics: [],
    rooms: [],
    currentRoomId: "",
    doorCooldown: 0,
    roomTransitionT: 0,
    roomTransitionDir: null,
    player: {
      x: WIDTH / 2,
      y: FLOOR_BOTTOM - 58,
      vx: 0,
      vy: 0,
      hp: MAX_HP,
      maxHp: MAX_HP,
      shield: 0,
      coins: 1,
      cd: 0,
      dash: 0,
      dashCd: 0,
      dashVx: 0,
      dashVy: 0,
      invuln: 0,
      facingX: 1,
      facingY: -1,
      stride: 0,
      recoil: 0,
      shotsFired: 0,
      stepTimer: 0,
    },
    shots: [],
    rings: [],
    particles: [],
    floatingTexts: [],
    events: [],
    moveLog: [],
    nextId: 1,
  };
  buildFloorRooms(run, 1);
  appendLog(run, "enter_floor", "Inicio en Piso 1: Caracas · Chacaíto y Tuy");
  return run;
}

export function applyRelic(run: ActionRun, id: RelicId): void {
  if (!run.relics.includes(id)) {
    run.relics.push(id);
  }
  const def = RELICS[id];
  if (id === "arepa") {
    run.player.maxHp = Math.min(HARD_MAX_HP, run.player.maxHp + 2);
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + 2);
  }
  if (id === "marialionza") {
    run.player.shield = Math.min(2, run.player.shield + 1);
    run.baseScore += 150;
  }
  if (id === "perla") {
    run.baseScore += 150;
  }
  run.score = scoreWith(run.baseScore, regionInfo(run.region).mult);
  run.banner = `${def.name} · ${def.desc}`;
  run.bannerT = 2.6;
  run.events.push("pickup");
  addFloat(run, run.player.x, run.player.y - 34, def.name, def.badgeColor);
  appendLog(run, `relic_${id}`, `Obtuvo ${def.name}`);
}

export function choosePath(run: ActionRun, action: "extract" | "next"): void {
  const room = currentRoom(run);
  if (run.phase !== "play" || room.kind !== "boss" || !room.cleared) return;

  const mult = regionInfo(run.region).mult;
  if (action === "extract") {
    run.baseScore += 180;
    run.score = scoreWith(run.baseScore, mult);
    run.phase = "won";
    run.outcome = "extracted";
    run.banner = `¡Asegurado en Teleférico ${mult}×! ${run.score} pts`;
    run.bannerT = 3.2;
    run.events.push("extract");
    appendLog(
      run,
      "extract",
      `Extracción asegurada en Piso ${run.region} (${mult}×) con ${run.score} pts`
    );
    return;
  }

  if (run.region >= 5) {
    run.score = scoreWith(run.baseScore, 10);
    run.phase = "won";
    run.outcome = "cleared";
    run.events.push("extract");
    appendLog(run, "clear_dungeon", `Brecha completa 10× con ${run.score} pts`);
    return;
  }

  const nextFloor = run.region + 1;
  run.region = nextFloor;
  run.maxFloorReached = Math.max(run.maxFloorReached, nextFloor);
  run.score = scoreWith(run.baseScore, regionInfo(nextFloor).mult);
  buildFloorRooms(run, nextFloor);
  run.events.push("door");
  appendLog(
    run,
    "breach_deeper",
    `Bajó al Piso ${nextFloor}: ${regionInfo(nextFloor).name} (${regionInfo(nextFloor).mult}×)`
  );
}

function hurtPlayer(run: ActionRun, dmg = 1): void {
  const p = run.player;
  if (p.invuln > 0 || p.dash > 0 || run.phase !== "play") return;
  if (p.shield > 0) {
    p.shield -= 1;
    p.invuln = 0.85;
    run.events.push("shield");
    burst(run, p.x, p.y, "#fde047", 12, 160);
    addFloat(run, p.x, p.y - 26, "¡Escudo de Sorte!", "#fde047");
    return;
  }
  p.hp = Math.max(0, p.hp - dmg);
  p.invuln = 0.9;
  run.shake = 10;
  run.hitstop = 0.04;
  run.events.push("hit");
  burst(run, p.x, p.y, "#fb7185", 14, 175);
  addFloat(run, p.x, p.y - 24, `-${dmg} HP`, "#fb7185");
  if (p.hp <= 0) {
    run.phase = "lost";
    run.outcome = "eliminated";
    run.score = 0;
    run.banner = "Caído en la incursión — botín perdido";
    run.bannerT = 3.2;
    run.events.push("dead");
    appendLog(
      run,
      "eliminated",
      `Eliminado en Piso ${run.region} (${currentRoom(run).label})`
    );
  }
}

function resolveCircleVsBox(
  cx: number,
  cy: number,
  r: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): [number, number] {
  const hw = bw / 2;
  const hh = bh / 2;
  const nx = clamp(cx, bx - hw, bx + hw);
  const ny = clamp(cy, by - hh, by + hh);
  const dx = cx - nx;
  const dy = cy - ny;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return [cx, cy];
  if (d2 > 0.0001) {
    const d = Math.sqrt(d2);
    const push = r - d;
    return [cx + (dx / d) * push, cy + (dy / d) * push];
  }
  const ox = hw + r - Math.abs(cx - bx);
  const oy = hh + r - Math.abs(cy - by);
  if (ox < oy) return [cx + (cx < bx ? -ox : ox), cy];
  return [cx, cy + (cy < by ? -oy : oy)];
}

function pushOutOfObstacles(
  x: number,
  y: number,
  r: number,
  obstacles: Obstacle[]
): [number, number] {
  let rx = clamp(x, FLOOR_LEFT + r, FLOOR_RIGHT - r);
  let ry = clamp(y, FLOOR_TOP + r, FLOOR_BOTTOM - r);
  for (const ob of obstacles) {
    if (ob.hp <= 0) continue;
    [rx, ry] = resolveCircleVsBox(rx, ry, r, ob.x, ob.y, ob.w, ob.h);
  }
  return [
    clamp(rx, FLOOR_LEFT + r, FLOOR_RIGHT - r),
    clamp(ry, FLOOR_TOP + r, FLOOR_BOTTOM - r),
  ];
}

function boxContains(x: number, y: number, r: number, ob: Obstacle): boolean {
  return (
    Math.abs(x - ob.x) <= ob.w / 2 + r && Math.abs(y - ob.y) <= ob.h / 2 + r
  );
}

function spawnDrop(
  run: ActionRun,
  room: RoomData,
  x: number,
  y: number,
  kind: "chavito" | "arepa",
  value = 1
): void {
  const a = nextRand(run) * Math.PI * 2;
  const sp = 55 + nextRand(run) * 65;
  room.pickups.push({
    id: run.nextId++,
    x: clamp(x, FLOOR_LEFT + 34, FLOOR_RIGHT - 34),
    y: clamp(y, FLOOR_TOP + 34, FLOOR_BOTTOM - 34),
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    kind,
    value,
    age: 0,
  });
}

function enemyKilled(run: ActionRun, room: RoomData, e: Enemy): void {
  if (e.decoy) {
    run.baseScore += 25;
    burst(run, e.x, e.y, "#c084fc", 10, 140);
    return;
  }
  run.kills += 1;
  run.baseScore += e.boss ? 260 : 75;
  run.score = scoreWith(run.baseScore, regionInfo(run.region).mult);
  burst(run, e.x, e.y, e.boss ? "#facc15" : "#22d3ee", e.boss ? 26 : 14, 195);
  run.shake = Math.max(run.shake, e.boss ? 9 : 4);
  run.events.push(e.boss ? "clear" : "hit");

  // Drop Venezuelan Chavito coins and occasional Arepa healing!
  const coinDrops = e.boss ? 3 : nextRand(run) < 0.72 ? 1 : 0;
  for (let i = 0; i < coinDrops; i++) {
    spawnDrop(run, room, e.x, e.y, "chavito", e.boss ? 2 : 1);
  }
  if ((e.boss && run.region < 5) || nextRand(run) < 0.16) {
    spawnDrop(run, room, e.x, e.y, "arepa", 1);
  }
}

export function step(run: ActionRun, rawInput: RunInput, dt = 1 / ACTION_HZ): void {
  if (run.phase !== "play") return;
  const p = run.player;
  const room = currentRoom(run);

  run.time += dt;
  run.tickCount += 1;
  run.shake = Math.max(0, run.shake - dt * 28);
  run.bannerT = Math.max(0, run.bannerT - dt);
  run.doorCooldown = Math.max(0, run.doorCooldown - dt);
  run.roomTransitionT = Math.max(0, run.roomTransitionT - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.cd = Math.max(0, p.cd - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.recoil = Math.max(0, p.recoil - dt * 6);

  if (run.hitstop > 0) {
    run.hitstop = Math.max(0, run.hitstop - dt);
    return;
  }

  // Movement input
  const mxLen = Math.hypot(rawInput.mx, rawInput.my);
  const mx = mxLen > 1 ? rawInput.mx / mxLen : rawInput.mx;
  const my = mxLen > 1 ? rawInput.my / mxLen : rawInput.my;

  const axLen = Math.hypot(rawInput.ax, rawInput.ay);
  const ax = axLen > 0.1 ? rawInput.ax / axLen : 0;
  const ay = axLen > 0.1 ? rawInput.ay / axLen : 0;
  if (axLen > 0.1) {
    p.facingX = ax;
    p.facingY = ay;
  } else if (mxLen > 0.1) {
    p.facingX = mx;
    p.facingY = my;
  }

  // Dash initiation (+ Barlovento drum shockwave relic synergy!)
  if (rawInput.dash && p.dashCd <= 0 && p.dash <= 0) {
    const dx = mxLen > 0.1 ? mx : p.facingX;
    const dy = myLenFallback(mxLen, p.facingX, p.facingY, mx, my);
    const dLen = Math.hypot(dx, dy) || 1;
    p.dashVx = (dx / dLen) * 575;
    p.dashVy = (dy / dLen) * 575;
    p.dash = 0.16;
    p.dashCd = getDashCooldown(run);
    run.events.push("dash");
    burst(run, p.x, p.y, "#38bdf8", 8, 120);

    if (run.relics.includes("tambor")) {
      run.rings.push({
        x: p.x,
        y: p.y,
        maxR: 112,
        t: 0,
        maxT: 0.28,
        color: "#ec4899",
      });
      addFloat(run, p.x, p.y - 26, "¡Repique!", "#ec4899");
      for (const e of room.enemies) {
        if (e.hp <= 0) continue;
        const dist = Math.hypot(e.x - p.x, e.y - p.y);
        if (dist <= 112 + e.r) {
          e.hp -= 2;
          e.hitFlash = 0.16;
          const kdx = (e.x - p.x) / (dist || 1);
          const kdy = (e.y - p.y) / (dist || 1);
          e.vx += kdx * 300;
          e.vy += kdy * 300;
          if (e.hp <= 0) enemyKilled(run, room, e);
        }
      }
    }
  }

  // Player velocity & stride animation
  const speed = getMoveSpeed(run);
  if (p.dash > 0) {
    p.dash -= dt;
    p.vx = p.dashVx;
    p.vy = p.dashVy;
    // Bate de Béisbol deflects enemy bullets mid-dash!
    if (run.relics.includes("bate")) {
      for (const s of run.shots) {
        if (s.enemy && Math.hypot(s.x - p.x, s.y - p.y) < 34) {
          s.enemy = false;
          s.vx = -s.vx * 1.45;
          s.vy = -s.vy * 1.45;
          s.dmg = getDamage(run) + 1;
          s.color = "#f59e0b";
          s.life = 0.9;
          addFloat(run, p.x, p.y - 22, "¡Jonrón!", "#f59e0b");
          burst(run, s.x, s.y, "#f59e0b", 6, 130);
        }
      }
    }
  } else {
    const targetVx = mx * speed;
    const targetVy = my * speed;
    const accel = Math.min(1, dt * 16);
    p.vx += (targetVx - p.vx) * accel;
    p.vy += (targetVy - p.vy) * accel;
  }

  const moveMag = Math.hypot(p.vx, p.vy);
  if (moveMag > 25) {
    p.stride += dt * (moveMag / 170) * 8.5;
    p.stepTimer += dt;
  } else {
    p.stride *= Math.max(0, 1 - dt * 10);
  }

  const [px, py] = pushOutOfObstacles(
    p.x + p.vx * dt,
    p.y + p.vy * dt,
    17,
    room.obstacles
  );
  p.x = px;
  p.y = py;

  // Player firing (Isaac tear inheritance + Venezuelan cultural shot flavors)
  if (axLen > 0.1 && p.cd <= 0) {
    p.cd = getFireRate(run);
    p.recoil = 1;
    p.shotsFired += 1;
    const baseDmg = getDamage(run);
    const hasPrisma = run.relics.includes("prisma");
    const hasCuatro = run.relics.includes("cuatro");
    const hasCatatumbo = run.relics.includes("catatumbo");
    const hasCatara = run.relics.includes("catara");

    const shotSpeed = hasCatara ? 545 : 465;
    const shotLife = hasCatatumbo ? 1.05 : 0.84;
    const angles = hasCuatro ? [-0.14, 0.14] : [0];
    const tricolor = ["#facc15", "#38bdf8", "#ef4444"];
    const baseColor = hasPrisma
      ? tricolor[p.shotsFired % 3]
      : hasCatara
        ? "#fb923c"
        : hasCatatumbo
          ? "#22d3ee"
          : "#38bdf8";

    const isChromaticHeavy = hasPrisma && p.shotsFired % 4 === 0;
    const baseAngle = Math.atan2(ay, ax);

    for (const offset of angles) {
      const a = baseAngle + offset;
      run.shots.push({
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * shotSpeed + p.vx * 0.28,
        vy: Math.sin(a) * shotSpeed + p.vy * 0.28,
        enemy: false,
        r: isChromaticHeavy ? 8 : 6,
        dmg: baseDmg + (isChromaticHeavy ? 1 : 0),
        life: shotLife,
        maxLife: shotLife,
        color: baseColor,
        pierce: isChromaticHeavy ? 1 : 0,
        chain: hasCatatumbo ? 1 : 0,
      });
    }
    run.events.push("shoot");
  }

  // Update hazards (Catatumbo lightning telegraphs)
  for (const h of room.hazards) {
    h.t -= dt;
    if (h.t <= 0 && !h.hit) {
      h.hit = true;
      run.events.push("hit");
      burst(run, h.x, h.y, "#38bdf8", 16, 210);
      run.rings.push({ x: h.x, y: h.y, maxR: h.r + 12, t: 0, maxT: 0.25, color: "#38bdf8" });
      if (Math.hypot(p.x - h.x, p.y - h.y) <= h.r + 14) {
        hurtPlayer(run, 1);
      }
    }
  }
  room.hazards = room.hazards.filter((h) => !h.hit);

  if (
    run.region === 4 &&
    room.kind !== "bodega" &&
    !room.cleared &&
    room.hazards.length < 2 &&
    nextRand(run) < dt * 0.85
  ) {
    room.hazards.push({
      x: clamp(p.x + (nextRand(run) - 0.5) * 150, FLOOR_LEFT + 44, FLOOR_RIGHT - 44),
      y: clamp(p.y + (nextRand(run) - 0.5) * 120, FLOOR_TOP + 44, FLOOR_BOTTOM - 44),
      r: 42,
      t: 0.9,
      hit: false,
    });
  }

  // Update shots & collisions
  const nextShots: Shot[] = [];
  for (const s of run.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    if (
      s.life <= 0 ||
      s.x < FLOOR_LEFT ||
      s.x > FLOOR_RIGHT ||
      s.y < FLOOR_TOP ||
      s.y > FLOOR_BOTTOM
    ) {
      continue;
    }

    let hitWall = false;
    for (const ob of room.obstacles) {
      if (ob.hp <= 0) continue;
      if (boxContains(s.x, s.y, s.r, ob)) {
        hitWall = true;
        if (!s.enemy && ob.destructible) {
          ob.hp -= 1;
          burst(run, s.x, s.y, "#fbbf24", 6, 110);
          if (ob.hp <= 0 && nextRand(run) < 0.45) {
            spawnDrop(run, room, ob.x, ob.y, "chavito", 1);
          }
        }
        break;
      }
    }
    if (hitWall) continue;

    if (s.enemy) {
      if (Math.hypot(s.x - p.x, s.y - p.y) <= s.r + 14) {
        hurtPlayer(run, s.dmg);
        continue;
      }
      nextShots.push(s);
      continue;
    }

    // Player shot vs enemies
    let consumed = false;
    for (const e of room.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(s.x - e.x, s.y - e.y) <= s.r + e.r) {
        e.hp -= s.dmg;
        e.hitFlash = 0.14;
        const len = Math.hypot(s.vx, s.vy) || 1;
        const kb = run.relics.includes("bate") ? 210 : run.relics.includes("catara") ? 170 : 120;
        e.vx += (s.vx / len) * kb;
        e.vy += (s.vy / len) * kb;
        burst(run, s.x, s.y, s.color, 6, 120);

        if (s.chain > 0) {
          const other = room.enemies.find(
            (o) => o.id !== e.id && o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 160
          );
          if (other) {
            other.hp -= 1;
            other.hitFlash = 0.14;
            burst(run, other.x, other.y, "#38bdf8", 5, 100);
            if (other.hp <= 0) enemyKilled(run, room, other);
          }
        }

        if (e.hp <= 0) {
          enemyKilled(run, room, e);
        }
        if (s.pierce > 0) {
          s.pierce -= 1;
        } else {
          consumed = true;
        }
        break;
      }
    }
    if (!consumed) nextShots.push(s);
  }
  run.shots = nextShots;

  // Update Enemies
  const yareAura = run.relics.includes("yare");
  for (const e of room.enemies) {
    if (e.hp <= 0) continue;
    e.t += dt;
    e.cd -= dt;
    e.hitFlash = Math.max(0, e.hitFlash - dt);

    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 6) e.facingX = dx >= 0 ? 1 : -1;

    const auraSlow = yareAura && d < 165 ? 0.78 : 1;

    if (e.kind === "rider") {
      if (e.charge > 0) {
        e.charge -= dt;
        e.vx = e.cx * 365 * auraSlow;
        e.vy = e.cy * 365 * auraSlow;
      } else if (e.cd <= 0 && d < 285) {
        e.cx = dx / d;
        e.cy = dy / d;
        e.charge = 0.45;
        e.cd = 1.9;
      } else {
        e.vx += ((dx / d) * e.speed * auraSlow - e.vx) * Math.min(1, dt * 6);
        e.vy += ((dy / d) * e.speed * auraSlow - e.vy) * Math.min(1, dt * 6);
      }
    } else if (e.kind === "diablo") {
      // Yare dancing zigzag + rhythmic maraca triple burst
      const strafeX = -dy / d;
      const strafeY = dx / d;
      const dance = Math.sin(e.t * 5.2 + e.animSeed);
      const targetVx = ((dx / d) * 0.7 + strafeX * dance * 0.75) * e.speed * auraSlow;
      const targetVy = ((dy / d) * 0.7 + strafeY * dance * 0.75) * e.speed * auraSlow;
      e.vx += (targetVx - e.vx) * Math.min(1, dt * 7);
      e.vy += (targetVy - e.vy) * Math.min(1, dt * 7);
      if (e.cd <= 0) {
        e.cd = e.boss ? 1.45 : 1.95;
        const count = e.boss ? 5 : 3;
        const baseA = Math.atan2(dy, dx);
        const half = ((count - 1) * 0.26) / 2;
        for (let i = 0; i < count; i++) {
          const a = baseA - half + i * 0.26;
          run.shots.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 235,
            vy: Math.sin(a) * 235,
            enemy: true,
            r: 6,
            dmg: 1,
            life: 1.8,
            maxLife: 1.8,
            color: "#ef4444",
            pierce: 0,
            chain: 0,
          });
        }
      }
    } else if (e.kind === "buhonero" || e.kind === "sentry") {
      // Hovering drone / turret firing staggered shots
      const keepDist = e.kind === "sentry" ? 210 : 175;
      const pushDir = d < keepDist - 35 ? -0.6 : d > keepDist + 40 ? 0.8 : 0.1;
      const strafe = Math.sin(e.t * 2.4 + e.animSeed);
      const tvx = ((dx / d) * pushDir - (dy / d) * strafe * 0.8) * e.speed * auraSlow;
      const tvy = ((dy / d) * pushDir + (dx / d) * strafe * 0.8) * e.speed * auraSlow;
      e.vx += (tvx - e.vx) * Math.min(1, dt * 5);
      e.vy += (tvy - e.vy) * Math.min(1, dt * 5);
      if (e.cd <= 0) {
        e.cd = e.boss ? 1.2 : 1.7;
        const baseA = Math.atan2(dy, dx);
        const spread = e.boss ? [-0.3, 0, 0.3] : [-0.15, 0.15];
        for (const off of spread) {
          const a = baseA + off;
          run.shots.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 230,
            vy: Math.sin(a) * 230,
            enemy: true,
            r: 6,
            dmg: 1,
            life: 2.0,
            maxLife: 2.0,
            color: e.kind === "sentry" ? "#38bdf8" : "#f97316",
            pierce: 0,
            chain: 0,
          });
        }
      }
    } else if (e.kind === "sayona") {
      e.vx += ((dx / d) * e.speed * auraSlow - e.vx) * Math.min(1, dt * 5);
      e.vy += ((dy / d) * e.speed * auraSlow - e.vy) * Math.min(1, dt * 5);
      if (e.cd <= 0) {
        e.cd = e.decoy ? 2.4 : 1.5;
        const a = Math.atan2(dy, dx);
        run.shots.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * 245,
          vy: Math.sin(a) * 245,
          enemy: true,
          r: 7,
          dmg: 1,
          life: 1.9,
          maxLife: 1.9,
          color: "#c084fc",
          pierce: 0,
          chain: 0,
        });
      }
    } else if (e.kind === "silbon") {
      if (!e.phase2 && e.hp <= e.maxHp * 0.55) {
        e.phase2 = true;
        e.speed = 152;
        run.events.push("whistle");
        run.banner = "¡El Silbón entra en Fase 2!";
        run.bannerT = 2.0;
        run.rings.push({ x: e.x, y: e.y, maxR: 150, t: 0, maxT: 0.4, color: "#34d399" });
      }
      e.vx += ((dx / d) * e.speed * auraSlow - e.vx) * Math.min(1, dt * 6);
      e.vy += ((dy / d) * e.speed * auraSlow - e.vy) * Math.min(1, dt * 6);
      if (e.cd <= 0) {
        e.cd = e.phase2 ? 1.1 : 1.65;
        const bolts = e.phase2 ? 8 : 5;
        const rot = e.t * 0.9;
        for (let i = 0; i < bolts; i++) {
          const a = rot + (Math.PI * 2 * i) / bolts;
          run.shots.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 215,
            vy: Math.sin(a) * 215,
            enemy: true,
            r: 7,
            dmg: 1,
            life: 2.2,
            maxLife: 2.2,
            color: "#34d399",
            pierce: 0,
            chain: 0,
          });
        }
      }
    } else {
      // guardian / anima
      e.vx += ((dx / d) * e.speed * auraSlow - e.vx) * Math.min(1, dt * 6);
      e.vy += ((dy / d) * e.speed * auraSlow - e.vy) * Math.min(1, dt * 6);
      if (e.boss && e.cd <= 0) {
        e.cd = 1.6;
        for (let i = 0; i < 6; i++) {
          const a = e.t + (Math.PI * 2 * i) / 6;
          run.shots.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 205,
            vy: Math.sin(a) * 205,
            enemy: true,
            r: 6,
            dmg: 1,
            life: 2.0,
            maxLife: 2.0,
            color: "#22d3ee",
            pierce: 0,
            chain: 0,
          });
        }
      }
    }

    const [ex, ey] = pushOutOfObstacles(
      e.x + e.vx * dt,
      e.y + e.vy * dt,
      e.r,
      room.obstacles
    );
    e.x = ex;
    e.y = ey;

    if (Math.hypot(p.x - e.x, p.y - e.y) <= e.r + 14) {
      hurtPlayer(run, 1);
    }
  }
  room.enemies = room.enemies.filter((e) => e.hp > 0);

  // Room clear detection (combat & boss rooms)
  if (!room.cleared && room.enemies.length === 0) {
    room.cleared = true;
    run.events.push("clear");
    if (room.kind === "boss") {
      if (run.region >= 5) {
        run.score = scoreWith(run.baseScore + 320, 10);
        run.baseScore += 320;
        run.phase = "won";
        run.outcome = "cleared";
        run.banner = `¡El Silbón vencido! Brecha 10× completa (${run.score} pts)`;
        run.bannerT = 3.5;
        run.events.push("extract");
        appendLog(
          run,
          "clear_boss",
          `Venció a El Silbón en Piso 5 (10×) con ${run.score} pts`
        );
        return;
      }
      run.banner = `${room.label} despejado · Puertas Norte abiertas (Teleférico vs Portal)`;
      run.bannerT = 2.8;
      appendLog(
        run,
        "clear_boss",
        `Derrotó al jefe de Piso ${run.region}: ${regionInfo(run.region).legend}`
      );
    } else {
      spawnDrop(run, room, WIDTH / 2, HEIGHT / 2, "chavito", 2);
      run.banner = "Sala despejada · Puertas abiertas";
      run.bannerT = 1.9;
      appendLog(
        run,
        "clear_room",
        `Despejó ${room.label} (Piso ${run.region})`
      );
    }
  }

  // Pickups (Chavito coins + Arepa Reina Pepiada healing with magnetic pull)
  const magnetRadius = run.relics.includes("perla") ? 130 : 78;
  const remainingPickups: Pickup[] = [];
  for (const pk of room.pickups) {
    pk.age += dt;
    pk.vx *= Math.max(0, 1 - dt * 5);
    pk.vy *= Math.max(0, 1 - dt * 5);
    const pd = Math.hypot(p.x - pk.x, p.y - pk.y);
    if (pk.age > 0.28 && pd < magnetRadius && pd > 1) {
      pk.x += ((p.x - pk.x) / pd) * 260 * dt;
      pk.y += ((p.y - pk.y) / pd) * 260 * dt;
    }
    pk.x = clamp(pk.x + pk.vx * dt, FLOOR_LEFT + 22, FLOOR_RIGHT - 22);
    pk.y = clamp(pk.y + pk.vy * dt, FLOOR_TOP + 22, FLOOR_BOTTOM - 22);

    if (Math.hypot(p.x - pk.x, p.y - pk.y) <= 28 && pk.age > 0.15) {
      if (pk.kind === "chavito") {
        p.coins += pk.value;
        run.baseScore += pk.value * 35;
        run.score = scoreWith(run.baseScore, regionInfo(run.region).mult);
        run.events.push("vault");
        addFloat(run, pk.x, pk.y - 16, `+${pk.value} Chavito${pk.value > 1 ? "s" : ""}`, "#facc15");
      } else {
        if (p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          addFloat(run, pk.x, pk.y - 16, "+½ Arepa ❤️", "#4ade80");
        } else {
          run.baseScore += 60;
          run.score = scoreWith(run.baseScore, regionInfo(run.region).mult);
          addFloat(run, pk.x, pk.y - 16, "Arepa +60 pts", "#fde047");
        }
        run.events.push("pickup");
      }
      continue;
    }
    remainingPickups.push(pk);
  }
  room.pickups = remainingPickups;

  // Pedestal interaction (Bodega del Pana & Relic pedestals)
  for (const ped of room.pedestals) {
    if (ped.taken) continue;
    if (Math.hypot(p.x - ped.x, p.y - ped.y) <= 32) {
      if (p.coins < ped.cost) {
        if (run.tickCount % 45 === 0) {
          addFloat(run, ped.x, ped.y - 26, `Faltan ${ped.cost} Chavitos`, "#f87171");
        }
        continue;
      }
      p.coins -= ped.cost;
      ped.taken = true;
      if (ped.itemKind === "relic" && ped.relicId) {
        applyRelic(run, ped.relicId);
      } else {
        p.hp = Math.min(p.maxHp, p.hp + 2);
        p.dashCd = 0;
        run.events.push("pickup");
        addFloat(run, ped.x, ped.y - 24, "+2 HP · ¡Fría!", "#4ade80");
        appendLog(run, "bodega_heal", `Compró ${ped.title} en La Bodega del Pana`);
      }
    }
  }

  // Door Transitions (Isaac N/S/E/W + Boss Extract / Next)
  if (run.doorCooldown <= 0 && room.cleared) {
    // Boss special North doors: Teleférico EXTRACT vs Portal BREACH DEEPER
    if (room.kind === "boss" && p.y <= FLOOR_TOP + 24) {
      if (Math.abs(p.x - EXTRACT_DOOR.x) < 42) {
        choosePath(run, "extract");
        return;
      }
      if (Math.abs(p.x - NEXT_DOOR.x) < 42) {
        choosePath(run, "next");
        return;
      }
    }

    let chosenDoor: DoorSide | null = null;
    if (room.doors.includes("up") && p.y <= FLOOR_TOP + 24 && Math.abs(p.x - WIDTH / 2) < 40) {
      chosenDoor = "up";
    } else if (room.doors.includes("down") && p.y >= FLOOR_BOTTOM - 24 && Math.abs(p.x - WIDTH / 2) < 40) {
      chosenDoor = "down";
    } else if (room.doors.includes("left") && p.x <= FLOOR_LEFT + 24 && Math.abs(p.y - HEIGHT / 2) < 40) {
      chosenDoor = "left";
    } else if (room.doors.includes("right") && p.x >= FLOOR_RIGHT - 24 && Math.abs(p.y - HEIGHT / 2) < 40) {
      chosenDoor = "right";
    }

    if (chosenDoor) {
      const deltas: Record<DoorSide, { dx: number; dy: number; spawnX: number; spawnY: number }> = {
        up: { dx: 0, dy: -1, spawnX: WIDTH / 2, spawnY: FLOOR_BOTTOM - 46 },
        down: { dx: 0, dy: 1, spawnX: WIDTH / 2, spawnY: FLOOR_TOP + 46 },
        left: { dx: -1, dy: 0, spawnX: FLOOR_RIGHT - 46, spawnY: HEIGHT / 2 },
        right: { dx: 1, dy: 0, spawnX: FLOOR_LEFT + 46, spawnY: HEIGHT / 2 },
      };
      const delta = deltas[chosenDoor];
      const nextRoom = run.rooms.find(
        (r) => r.gx === room.gx + delta.dx && r.gy === room.gy + delta.dy
      );
      if (nextRoom) {
        run.currentRoomId = nextRoom.id;
        p.x = delta.spawnX;
        p.y = delta.spawnY;
        p.vx = 0;
        p.vy = 0;
        p.invuln = Math.max(p.invuln, 0.35);
        run.shots = [];
        run.rings = [];
        run.doorCooldown = 0.35;
        run.roomTransitionT = 0.24;
        run.roomTransitionDir = chosenDoor;
        run.events.push("door");
        if (!nextRoom.visited) {
          nextRoom.visited = true;
          run.banner = `${nextRoom.label} · ${nextRoom.hint}`;
          run.bannerT = 2.1;
          if (nextRoom.kind === "bodega") {
            appendLog(run, "bodega_visit", `Visitó La Bodega del Pana (Piso ${run.region})`);
          }
        }
      }
    }
  }

  // Update visual pulse rings, particles, and floating callouts
  run.rings.forEach((r) => (r.t += dt));
  run.rings = run.rings.filter((r) => r.t < r.maxT);

  run.particles.forEach((pt) => {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.t += dt;
  });
  run.particles = run.particles.filter((pt) => pt.t < pt.max);

  run.floatingTexts.forEach((ft) => {
    ft.y -= 24 * dt;
    ft.t += dt;
  });
  run.floatingTexts = run.floatingTexts.filter((ft) => ft.t < ft.maxT);
}

function myLenFallback(
  mxLen: number,
  fx: number,
  fy: number,
  _mx: number,
  my: number
): number {
  return mxLen > 0.1 ? my : fy || (fx === 0 ? -1 : 0);
}
