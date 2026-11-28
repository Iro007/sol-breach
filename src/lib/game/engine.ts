import type {
  AbilityKind,
  BytePublicState,
  ComputeNode,
  Direction,
  EngineResult,
  FloorChoice,
  GameState,
  Position,
  RugMine,
  Sentinel,
  SentinelType,
  VaultCache,
} from "./types";

export const GRID_SIZE = 5;
export const MAX_FLOOR = 5;
export const MAX_TURNS = 120;
export const FLOOR_MULTIPLIERS = [1.0, 1.5, 2.5, 5.0, 10.0] as const;
export const FLOOR_NAMES = [
  "Metro Chacaíto",
  "Bulevar Sabana Grande",
  "Torres Parque Central",
  "Torre de David Cyber-Vault",
  "Cumbre del Ávila · Salto Ángel",
] as const;

export function getFloorName(floor: number): string {
  return FLOOR_NAMES[Math.min(Math.max(floor - 1, 0), MAX_FLOOR - 1)];
}

const PLAYER_START: Position = { x: 0, y: 4 };
const PORTAL_POS: Position = { x: 4, y: 0 };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function posKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function manhattan(a: Position, b: Position): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function getFloorMultiplier(floor: number): number {
  return FLOOR_MULTIPLIERS[Math.min(Math.max(floor - 1, 0), MAX_FLOOR - 1)];
}

function pickOpenCell(
  rng: () => number,
  occupied: Set<string>,
  forbidden?: Set<string>
): Position {
  const candidates: Position[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const key = posKey(x, y);
      if (!occupied.has(key) && (!forbidden || !forbidden.has(key))) {
        candidates.push({ x, y });
      }
    }
  }
  if (candidates.length === 0) {
    throw new Error("No open cells left on grid");
  }
  const idx = Math.floor(rng() * candidates.length);
  const chosen = candidates[idx];
  occupied.add(posKey(chosen.x, chosen.y));
  return chosen;
}

function makeSentinel(
  id: string,
  type: SentinelType,
  pos: Position,
  floor: number
): Sentinel {
  switch (type) {
    case "sandwich_bot":
      return {
        id,
        name: "Moto-Pirata MEV",
        type,
        x: pos.x,
        y: pos.y,
        hp: 4 + (floor >= 4 ? 1 : 0),
        maxHp: 4 + (floor >= 4 ? 1 : 0),
        atk: 2,
        range: 1,
        mobile: true,
        bounty: Math.round(140 * getFloorMultiplier(floor)),
        alive: true,
      };
    case "liquidation_drone":
      return {
        id,
        name: "Dron de Alcabala",
        type,
        x: pos.x,
        y: pos.y,
        hp: 6,
        maxHp: 6,
        atk: 3,
        range: 1,
        mobile: true,
        bounty: Math.round(210 * getFloorMultiplier(floor)),
        alive: true,
      };
    case "validator_turret":
      return {
        id,
        name: "Antena Cantv-X",
        type,
        x: pos.x,
        y: pos.y,
        hp: 5,
        maxHp: 5,
        atk: 2,
        range: 2,
        mobile: false,
        bounty: Math.round(180 * getFloorMultiplier(floor)),
        alive: true,
      };
    case "mev_whale_boss":
      return {
        id,
        name: "El Silbón MEV",
        type,
        x: pos.x,
        y: pos.y,
        hp: 12,
        maxHp: 12,
        atk: 3,
        range: 1,
        mobile: true,
        bounty: 1000,
        alive: true,
      };
  }
}

interface FloorLayout {
  sentinels: Sentinel[];
  vaults: VaultCache[];
  computeNodes: ComputeNode[];
  rugMines: RugMine[];
}

export function generateFloorLayout(seed: number, floor: number): FloorLayout {
  const rng = mulberry32((seed ^ (floor * 0x9e3779b9)) >>> 0);
  const occupied = new Set<string>([
    posKey(PLAYER_START.x, PLAYER_START.y),
    posKey(PORTAL_POS.x, PORTAL_POS.y),
  ]);

  const multiplier = getFloorMultiplier(floor);

  // Sentinels per floor
  const sentinelSpecs: SentinelType[] =
    floor === 1
      ? ["sandwich_bot"]
      : floor === 2
        ? ["sandwich_bot", "liquidation_drone"]
        : floor === 3
          ? ["liquidation_drone", "validator_turret"]
          : floor === 4
            ? ["sandwich_bot", "liquidation_drone", "validator_turret"]
            : ["mev_whale_boss", "sandwich_bot", "sandwich_bot"];

  const sentinels: Sentinel[] = sentinelSpecs.map((type, idx) => {
    const forbidden = new Set<string>();
    // Keep turn-1 adjacent tiles free of enemies so player isn't ambushed on frame 0
    forbidden.add(posKey(1, 4));
    forbidden.add(posKey(0, 3));
    const pos = pickOpenCell(rng, occupied, forbidden);
    return makeSentinel(`s_${floor}_${idx + 1}`, type, pos, floor);
  });

  // Vault Caches (2 on floors 1-2, 3 on floors 3-5)
  const vaultCount = floor >= 3 ? 3 : 2;
  const vaults: VaultCache[] = Array.from({ length: vaultCount }, (_, idx) => {
    const pos = pickOpenCell(rng, occupied);
    const base = 150 + Math.floor(rng() * 3) * 50; // 150, 200, or 250
    return {
      id: `v_${floor}_${idx + 1}`,
      x: pos.x,
      y: pos.y,
      points: Math.round(base * multiplier),
      collected: false,
    };
  });

  // Compute Nodes (1 on floors 1-2, 2 on floors 3-5)
  const nodeCount = floor >= 3 ? 2 : 1;
  const computeNodes: ComputeNode[] = Array.from(
    { length: nodeCount },
    (_, idx) => {
      const pos = pickOpenCell(rng, occupied);
      return {
        id: `c_${floor}_${idx + 1}`,
        x: pos.x,
        y: pos.y,
        cuGain: 3,
        hpGain: 2,
        used: false,
      };
    }
  );

  // Hidden Rug Mines (never on start, portal, or player's 2 immediate starting exits)
  const mineCounts = [2, 3, 3, 4, 4];
  const mineCount = mineCounts[Math.min(floor - 1, mineCounts.length - 1)];
  const mineForbidden = new Set<string>([posKey(1, 4), posKey(0, 3)]);
  const rugMines: RugMine[] = Array.from({ length: mineCount }, (_, idx) => {
    const pos = pickOpenCell(rng, occupied, mineForbidden);
    return {
      id: `r_${floor}_${idx + 1}`,
      x: pos.x,
      y: pos.y,
      damage: 3,
      revealed: false,
      detonated: false,
    };
  });

  return { sentinels, vaults, computeNodes, rugMines };
}

export function createInitialGameState(params: {
  runId: string;
  callsign: string;
  seed: number;
}): GameState {
  const floor = 1;
  const floorName = getFloorName(floor);
  const layout = generateFloorLayout(params.seed, floor);
  const multiplier = getFloorMultiplier(floor);

  return {
    runId: params.runId,
    callsign: params.callsign,
    seed: params.seed,
    status: "active",
    phase: "active",
    floor,
    floorName,
    maxFloorReached: 1,
    multiplier,
    turn: 0,
    maxTurns: MAX_TURNS,
    score: 0,
    kills: 0,
    vaultsLooted: 0,
    player: {
      x: PLAYER_START.x,
      y: PLAYER_START.y,
      hp: 12,
      maxHp: 12,
      shield: 2,
      maxShield: 8,
      cu: 4,
      maxCu: 6,
      overclocked: false,
    },
    portal: { ...PORTAL_POS },
    ...layout,
    lastEvent: `Breached Floor 1 · ${floorName} (1.0x). Reach the Teleférico Portal at (4,0).`,
    summary: `Breach active on Floor 1 (${floorName}).`,
    moveLog: [],
  };
}

function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

function applyDamageToPlayer(state: GameState, rawDamage: number): {
  shieldLost: number;
  hpLost: number;
} {
  let remaining = rawDamage;
  let shieldLost = 0;
  let hpLost = 0;

  if (state.player.shield > 0) {
    shieldLost = Math.min(state.player.shield, remaining);
    state.player.shield -= shieldLost;
    remaining -= shieldLost;
  }
  if (remaining > 0) {
    hpLost = Math.min(state.player.hp, remaining);
    state.player.hp -= hpLost;
  }

  return { shieldLost, hpLost };
}

function awardScore(state: GameState, basePoints: number): {
  gained: number;
  usedOverclock: boolean;
} {
  const usedOverclock = state.player.overclocked;
  const gained = usedOverclock ? Math.round(basePoints * 1.5) : basePoints;
  state.score += gained;
  if (usedOverclock) {
    state.player.overclocked = false;
  }
  return { gained, usedOverclock };
}

function tickSentinels(state: GameState): string[] {
  const events: string[] = [];
  const pPos: Position = { x: state.player.x, y: state.player.y };

  for (const s of state.sentinels) {
    if (!s.alive) continue;
    if (state.player.hp <= 0) break;

    const dist = manhattan(s, pPos);
    if (dist <= s.range) {
      const { shieldLost, hpLost } = applyDamageToPlayer(state, s.atk);
      events.push(
        `${s.name} struck you for ${s.atk} dmg (${shieldLost} shield, ${hpLost} HP).`
      );
      continue;
    }

    if (!s.mobile) continue;

    // Move 1 tile closer along axis with greater delta, avoiding player, portal, and other sentinels
    const dx = pPos.x - s.x;
    const dy = pPos.y - s.y;
    const candidates: Position[] = [];
    if (Math.abs(dx) >= Math.abs(dy)) {
      if (dx !== 0) candidates.push({ x: s.x + Math.sign(dx), y: s.y });
      if (dy !== 0) candidates.push({ x: s.x, y: s.y + Math.sign(dy) });
    } else {
      if (dy !== 0) candidates.push({ x: s.x, y: s.y + Math.sign(dy) });
      if (dx !== 0) candidates.push({ x: s.x + Math.sign(dx), y: s.y });
    }

    for (const c of candidates) {
      if (c.x < 0 || c.x >= GRID_SIZE || c.y < 0 || c.y >= GRID_SIZE) continue;
      if (c.x === pPos.x && c.y === pPos.y) continue;
      if (c.x === state.portal.x && c.y === state.portal.y) continue;
      const blockedBySentinel = state.sentinels.some(
        (other) => other.alive && other.id !== s.id && other.x === c.x && other.y === c.y
      );
      if (blockedBySentinel) continue;
      s.x = c.x;
      s.y = c.y;
      break;
    }
  }

  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.status = "eliminated";
    state.phase = "finished";
    state.summary = `Eliminated on Floor ${state.floor} with ${state.score} pts.`;
  }

  return events;
}

function checkTurnLimit(state: GameState): void {
  if (state.phase !== "finished" && state.turn >= state.maxTurns) {
    state.status = "eliminated";
    state.phase = "finished";
    state.lastEvent = `Citadel lockdown! Turn limit (${state.maxTurns}) reached.`;
    state.summary = `Lockdown elimination on Floor ${state.floor} with ${state.score} pts.`;
  }
}

export function countAdjacentRugs(state: GameState): number {
  let count = 0;
  for (const mine of state.rugMines) {
    if (mine.detonated) continue;
    const dx = Math.abs(mine.x - state.player.x);
    const dy = Math.abs(mine.y - state.player.y);
    if (dx <= 1 && dy <= 1 && !(dx === 0 && dy === 0)) {
      count += 1;
    }
  }
  return count;
}

export function applyMove(state: GameState, dir: Direction): EngineResult {
  if (state.phase === "finished") {
    return {
      ok: false,
      state,
      error: `Run already ended with status '${state.status}'.`,
    };
  }
  if (state.phase === "floor_clear") {
    return {
      ok: false,
      state,
      error:
        "Floor is cleared! Call 'choose' with 'extract' or 'breach_deeper' before moving.",
    };
  }

  const deltas: Record<Direction, Position> = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  const delta = deltas[dir];
  if (!delta) {
    return {
      ok: false,
      state,
      error: `Invalid direction '${String(dir)}'. Use up, down, left, or right.`,
    };
  }

  const nx = state.player.x + delta.x;
  const ny = state.player.y + delta.y;
  if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) {
    return {
      ok: false,
      state,
      error: `Blocked by Citadel wall at (${nx},${ny}). Grid bounds are 0..4.`,
    };
  }

  const next = cloneState(state);
  next.turn += 1;
  const logEvents: string[] = [];

  // Check if moving into a living Sentinel (Melee Long Strike)
  const targetSentinel = next.sentinels.find(
    (s) => s.alive && s.x === nx && s.y === ny
  );

  if (targetSentinel) {
    const dmg = 3;
    targetSentinel.hp -= dmg;
    if (targetSentinel.hp <= 0) {
      targetSentinel.hp = 0;
      targetSentinel.alive = false;
      next.kills += 1;
      const { gained, usedOverclock } = awardScore(next, targetSentinel.bounty);
      logEvents.push(
        `Slashed ${targetSentinel.name} for ${dmg} dmg and eliminated it (+${gained} pts${usedOverclock ? " OVERCLOCKED" : ""})!`
      );
      next.player.x = nx;
      next.player.y = ny;
    } else {
      logEvents.push(
        `Struck ${targetSentinel.name} for ${dmg} dmg (${targetSentinel.hp}/${targetSentinel.maxHp} HP left).`
      );
    }
  } else {
    next.player.x = nx;
    next.player.y = ny;
    logEvents.push(`Moved ${dir} to (${nx},${ny}).`);
  }

  // Tile triggers if player is now on (nx, ny)
  if (next.player.x === nx && next.player.y === ny) {
    // Rug Mine check
    const mine = next.rugMines.find(
      (r) => !r.detonated && r.x === nx && r.y === ny
    );
    if (mine) {
      mine.detonated = true;
      mine.revealed = true;
      const { shieldLost, hpLost } = applyDamageToPlayer(next, mine.damage);
      logEvents.push(
        `BAJÓN ELÉCTRICO (RUG MINE) detonated for ${mine.damage} dmg (${shieldLost} shield, ${hpLost} HP)!`
      );
    }

    // Vault Cache check
    const vault = next.vaults.find(
      (v) => !v.collected && v.x === nx && v.y === ny
    );
    if (vault && next.player.hp > 0) {
      vault.collected = true;
      next.vaultsLooted += 1;
      const { gained, usedOverclock } = awardScore(next, vault.points);
      logEvents.push(
        `Looted Guayana Vault Cache for +${gained} pts${usedOverclock ? " (1.5x GUAYOYO)" : ""}!`
      );
    }

    // Compute Node check
    const node = next.computeNodes.find(
      (c) => !c.used && c.x === nx && c.y === ny
    );
    if (node && next.player.hp > 0) {
      node.used = true;
      const oldHp = next.player.hp;
      const oldCu = next.player.cu;
      next.player.hp = Math.min(next.player.maxHp, next.player.hp + node.hpGain);
      next.player.cu = Math.min(next.player.maxCu, next.player.cu + node.cuGain);
      logEvents.push(
        `Ate Arepa Energética (+${next.player.hp - oldHp} HP, +${next.player.cu - oldCu} CU).`
      );
    }
  }

  // Check death from mine before portal/enemy tick
  if (next.player.hp <= 0) {
    next.player.hp = 0;
    next.status = "eliminated";
    next.phase = "finished";
    next.lastEvent = logEvents.join(" ");
    next.summary = `Eliminated on Floor ${next.floor} with ${next.score} pts.`;
    next.moveLog.push({
      turn: next.turn,
      floor: next.floor,
      action: `move:${dir}`,
      summary: next.lastEvent,
    });
    return { ok: true, state: next };
  }

  // Check Portal arrival
  if (next.player.x === next.portal.x && next.player.y === next.portal.y) {
    if (next.floor >= MAX_FLOOR) {
      const clearBonus = 1000;
      next.score += clearBonus;
      next.status = "cleared";
      next.phase = "finished";
      logEvents.push(
        `CITADEL CLEARED! Reached Floor 5 Exit Portal (+${clearBonus} pts bonus)!`
      );
      next.lastEvent = logEvents.join(" ");
      next.summary = `Cleared all 5 floors with ${next.score} pts!`;
    } else {
      next.phase = "floor_clear";
      logEvents.push(
        `Reached Floor ${next.floor} Exit Portal! Choose 'extract' to lock ${next.score} pts or 'breach_deeper' for Floor ${next.floor + 1}.`
      );
      next.lastEvent = logEvents.join(" ");
      next.summary = `Floor ${next.floor} cleared (${next.score} pts). Awaiting extract or breach_deeper.`;
    }
    next.moveLog.push({
      turn: next.turn,
      floor: next.floor,
      action: `move:${dir}`,
      summary: next.lastEvent,
    });
    return { ok: true, state: next };
  }

  // Regenerate +1 CU on normal move and run Sentinel tick
  next.player.cu = Math.min(next.player.maxCu, next.player.cu + 1);
  const sentinelEvents = tickSentinels(next);
  logEvents.push(...sentinelEvents);

  next.lastEvent = logEvents.join(" ");
  if (next.phase === "active") {
    next.summary = `Floor ${next.floor} (${next.multiplier}x) — HP ${next.player.hp}/${next.player.maxHp}, Shield ${next.player.shield}, Score ${next.score}.`;
  }
  checkTurnLimit(next);

  next.moveLog.push({
    turn: next.turn,
    floor: next.floor,
    action: `move:${dir}`,
    summary: next.lastEvent,
  });

  return { ok: true, state: next };
}

export function applyAbility(
  state: GameState,
  kind: AbilityKind
): EngineResult {
  if (state.phase === "finished") {
    return {
      ok: false,
      state,
      error: `Run already ended with status '${state.status}'.`,
    };
  }
  if (state.phase === "floor_clear") {
    return {
      ok: false,
      state,
      error:
        "Floor is cleared! Call 'choose' with 'extract' or 'breach_deeper'.",
    };
  }

  const costs: Record<AbilityKind, number> = {
    scan_rugs: 1,
    hedge_shield: 2,
    mev_strike: 2,
    overclock: 2,
  };
  const cost = costs[kind];
  if (!cost) {
    return {
      ok: false,
      state,
      error: `Unknown ability '${String(kind)}'.`,
    };
  }
  if (state.player.cu < cost) {
    return {
      ok: false,
      state,
      error: `Not enough Compute Units for ${kind}: costs ${cost} CU, you have ${state.player.cu} CU.`,
    };
  }

  const next = cloneState(state);
  const logEvents: string[] = [];

  if (kind === "scan_rugs") {
    const hidden = next.rugMines.filter((r) => !r.revealed && !r.detonated);
    if (hidden.length === 0) {
      return {
        ok: false,
        state,
        error: "All Rug Mines on this floor are already revealed.",
      };
    }
    next.turn += 1;
    next.player.cu -= cost;
    for (const r of hidden) {
      r.revealed = true;
    }
    logEvents.push(
      `Rug Radar revealed ${hidden.length} hidden Rug Mine(s) on Floor ${next.floor} (free turn, sentinels held).`
    );
    next.lastEvent = logEvents.join(" ");
    checkTurnLimit(next);
    next.moveLog.push({
      turn: next.turn,
      floor: next.floor,
      action: `ability:${kind}`,
      summary: next.lastEvent,
    });
    return { ok: true, state: next };
  }

  if (kind === "mev_strike") {
    const targets = next.sentinels
      .filter(
        (s) =>
          s.alive &&
          manhattan(s, { x: next.player.x, y: next.player.y }) <= 2
      )
      .sort(
        (a, b) =>
          manhattan(a, { x: next.player.x, y: next.player.y }) -
          manhattan(b, { x: next.player.x, y: next.player.y })
      );

    if (targets.length === 0) {
      return {
        ok: false,
        state,
        error:
          "No living Sentinel within range 2 for mev_strike. Move closer first.",
      };
    }

    next.turn += 1;
    next.player.cu -= cost;
    const target = targets[0];
    const dmg = 4;
    target.hp -= dmg;
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      next.kills += 1;
      const { gained, usedOverclock } = awardScore(next, target.bounty);
      logEvents.push(
        `Rayo del Catatumbo (MEV Strike) annihilated ${target.name} for ${dmg} dmg (+${gained} pts${usedOverclock ? " GUAYOYO 1.5x" : ""})!`
      );
    } else {
      logEvents.push(
        `Rayo del Catatumbo (MEV Strike) hit ${target.name} for ${dmg} dmg (${target.hp}/${target.maxHp} HP left).`
      );
    }
  } else if (kind === "hedge_shield") {
    if (next.player.shield >= next.player.maxShield) {
      return {
        ok: false,
        state,
        error: `Shield is already at max (${next.player.maxShield}).`,
      };
    }
    next.turn += 1;
    next.player.cu -= cost;
    const before = next.player.shield;
    next.player.shield = Math.min(next.player.maxShield, next.player.shield + 4);
    logEvents.push(
      `Activated Escudo Blindado (+${next.player.shield - before} Shield, now ${next.player.shield}).`
    );
  } else if (kind === "overclock") {
    next.turn += 1;
    next.player.cu -= cost;
    const before = next.player.hp;
    next.player.hp = Math.min(next.player.maxHp, next.player.hp + 3);
    next.player.overclocked = true;
    logEvents.push(
      `Modo Guayoyo (Overclock)! +${next.player.hp - before} HP and 1.5x score multiplier on your next Vault or kill.`
    );
  }

  const sentinelEvents = tickSentinels(next);
  logEvents.push(...sentinelEvents);
  next.lastEvent = logEvents.join(" ");
  if (next.phase === "active") {
    next.summary = `Floor ${next.floor} (${next.multiplier}x) — HP ${next.player.hp}/${next.player.maxHp}, Shield ${next.player.shield}, Score ${next.score}.`;
  }
  checkTurnLimit(next);

  next.moveLog.push({
    turn: next.turn,
    floor: next.floor,
    action: `ability:${kind}`,
    summary: next.lastEvent,
  });

  return { ok: true, state: next };
}

export function applyChoice(
  state: GameState,
  choice: FloorChoice
): EngineResult {
  if (state.phase === "finished") {
    return {
      ok: false,
      state,
      error: `Run already ended with status '${state.status}'.`,
    };
  }
  if (state.phase !== "floor_clear") {
    return {
      ok: false,
      state,
      error:
        "You can only choose 'extract' or 'breach_deeper' after reaching the Exit Portal.",
    };
  }

  const next = cloneState(state);
  next.turn += 1;

  if (choice === "extract") {
    const bonus = 100 * next.floor;
    next.score += bonus;
    next.status = "extracted";
    next.phase = "finished";
    next.lastEvent = `Extracted from Floor ${next.floor} (+${bonus} extraction bonus)! Final Score: ${next.score} pts.`;
    next.summary = `Extracted on Floor ${next.floor} with ${next.score} pts.`;
    next.moveLog.push({
      turn: next.turn,
      floor: next.floor,
      action: "choose:extract",
      summary: next.lastEvent,
    });
    return { ok: true, state: next };
  }

  if (choice === "breach_deeper") {
    const clearedFloor = next.floor;
    const clearBonus = 200 * clearedFloor;
    next.score += clearBonus;
    next.floor += 1;
    next.floorName = getFloorName(next.floor);
    next.maxFloorReached = Math.max(next.maxFloorReached, next.floor);
    next.multiplier = getFloorMultiplier(next.floor);
    next.phase = "active";

    next.player.x = PLAYER_START.x;
    next.player.y = PLAYER_START.y;
    next.player.hp = Math.min(next.player.maxHp, next.player.hp + 2);
    next.player.cu = Math.min(next.player.maxCu, next.player.cu + 2);

    const layout = generateFloorLayout(next.seed, next.floor);
    next.sentinels = layout.sentinels;
    next.vaults = layout.vaults;
    next.computeNodes = layout.computeNodes;
    next.rugMines = layout.rugMines;

    next.lastEvent = `Breached deeper into Floor ${next.floor} · ${next.floorName} (${next.multiplier}x)! +${clearBonus} floor bonus, +2 HP, +2 CU.`;
    next.summary = `Floor ${next.floor} (${next.floorName}, ${next.multiplier}x) — HP ${next.player.hp}/${next.player.maxHp}, Score ${next.score}.`;
    checkTurnLimit(next);
    next.moveLog.push({
      turn: next.turn,
      floor: next.floor,
      action: "choose:breach_deeper",
      summary: next.lastEvent,
    });
    return { ok: true, state: next };
  }

  return {
    ok: false,
    state,
    error: `Invalid choice '${String(choice)}'. Use 'extract' or 'breach_deeper'.`,
  };
}

export function applyRetreat(state: GameState): EngineResult {
  if (state.phase === "finished") {
    return {
      ok: false,
      state,
      error: `Run already ended with status '${state.status}'.`,
    };
  }

  const next = cloneState(state);
  next.turn += 1;
  next.status = "retreated";
  next.phase = "finished";
  next.lastEvent = `Emergency retreat triggered on Floor ${next.floor}. Final Score: ${next.score} pts.`;
  next.summary = `Retreated on Floor ${next.floor} with ${next.score} pts.`;
  next.moveLog.push({
    turn: next.turn,
    floor: next.floor,
    action: "retreat",
    summary: next.lastEvent,
  });
  return { ok: true, state: next };
}

function getPortalDirection(player: Position, portal: Position): string {
  const parts: string[] = [];
  if (portal.y < player.y) parts.push("up");
  else if (portal.y > player.y) parts.push("down");
  if (portal.x > player.x) parts.push("right");
  else if (portal.x < player.x) parts.push("left");
  return parts.length > 0 ? parts.join("-") : "here";
}

export function buildGridAscii(state: GameState): string[] {
  const rows: string[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const cells: string[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      if (state.player.x === x && state.player.y === y) {
        cells.push("@");
        continue;
      }
      const s = state.sentinels.find((e) => e.alive && e.x === x && e.y === y);
      if (s) {
        cells.push(s.type === "mev_whale_boss" ? "W" : "E");
        continue;
      }
      if (state.portal.x === x && state.portal.y === y) {
        cells.push("P");
        continue;
      }
      const v = state.vaults.find((c) => !c.collected && c.x === x && c.y === y);
      if (v) {
        cells.push("$");
        continue;
      }
      const n = state.computeNodes.find((c) => !c.used && c.x === x && c.y === y);
      if (n) {
        cells.push("C");
        continue;
      }
      const r = state.rugMines.find((m) => m.revealed && m.x === x && m.y === y);
      if (r) {
        cells.push(r.detonated ? "x" : "!");
        continue;
      }
      cells.push(".");
    }
    rows.push(cells.join(" "));
  }
  return rows;
}

export function toByteState(
  state: GameState,
  extras?: { solanaTxSignature?: string | null; watchUrl?: string }
): BytePublicState {
  const pPos: Position = { x: state.player.x, y: state.player.y };
  const livingSentinels = state.sentinels.filter((s) => s.alive);
  const hiddenRugsRemaining = state.rugMines.filter(
    (r) => !r.revealed && !r.detonated
  ).length;
  const hasEnemyInRange2 = livingSentinels.some(
    (s) => manhattan(s, pPos) <= 2
  );

  const availableActions: string[] = [];
  if (state.phase === "active") {
    availableActions.push("move");
    if (state.player.cu >= 1 && hiddenRugsRemaining > 0) {
      availableActions.push("ability:scan_rugs");
    }
    if (
      state.player.cu >= 2 &&
      state.player.shield < state.player.maxShield
    ) {
      availableActions.push("ability:hedge_shield");
    }
    if (state.player.cu >= 2 && hasEnemyInRange2) {
      availableActions.push("ability:mev_strike");
    }
    if (state.player.cu >= 2) {
      availableActions.push("ability:overclock");
    }
    availableActions.push("retreat");
  } else if (state.phase === "floor_clear") {
    availableActions.push("choose:extract", "choose:breach_deeper", "retreat");
  }

  return {
    runId: state.runId,
    callsign: state.callsign,
    status: state.status,
    phase: state.phase,
    floor: state.floor,
    floorName: state.floorName || getFloorName(state.floor),
    maxFloor: MAX_FLOOR,
    maxFloorReached: state.maxFloorReached,
    multiplier: state.multiplier,
    turn: state.turn,
    maxTurns: state.maxTurns,
    score: state.score,
    kills: state.kills,
    vaultsLooted: state.vaultsLooted,
    player: { ...state.player },
    portal: { ...state.portal },
    sensor: {
      adjacentRugs: countAdjacentRugs(state),
      hiddenRugsRemaining,
      portalDirection: getPortalDirection(pPos, state.portal),
      distanceToPortal: manhattan(pPos, state.portal),
    },
    gridAscii: buildGridAscii(state),
    legend:
      "@=You, E=Sentinel, W=MEV Whale Boss, $=Vault, C=Compute Node, P=Exit Portal, !=Revealed Rug Mine, x=Detonated Mine, .=Empty",
    sentinels: livingSentinels.map((s) => ({
      id: s.id,
      name: s.name,
      type: s.type,
      x: s.x,
      y: s.y,
      hp: s.hp,
      maxHp: s.maxHp,
      atk: s.atk,
      range: s.range,
      mobile: s.mobile,
      bounty: s.bounty,
      distance: manhattan(s, pPos),
    })),
    vaults: state.vaults
      .filter((v) => !v.collected)
      .map((v) => ({ id: v.id, x: v.x, y: v.y, points: v.points })),
    computeNodes: state.computeNodes
      .filter((c) => !c.used)
      .map((c) => ({
        id: c.id,
        x: c.x,
        y: c.y,
        cuGain: c.cuGain,
        hpGain: c.hpGain,
      })),
    revealedRugs: state.rugMines
      .filter((r) => r.revealed)
      .map((r) => ({
        id: r.id,
        x: r.x,
        y: r.y,
        detonated: r.detonated,
        damage: r.damage,
      })),
    canUseAbilities: {
      scan_rugs:
        state.phase === "active" &&
        state.player.cu >= 1 &&
        hiddenRugsRemaining > 0,
      hedge_shield:
        state.phase === "active" &&
        state.player.cu >= 2 &&
        state.player.shield < state.player.maxShield,
      mev_strike:
        state.phase === "active" &&
        state.player.cu >= 2 &&
        hasEnemyInRange2,
      overclock: state.phase === "active" && state.player.cu >= 2,
    },
    availableActions,
    lastEvent: state.lastEvent,
    summary: state.summary,
    solanaTxSignature: extras?.solanaTxSignature ?? null,
    ...(extras?.watchUrl ? { watchUrl: extras.watchUrl } : {}),
  };
}
