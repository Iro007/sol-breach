export type Direction = "up" | "down" | "left" | "right";
export type AbilityKind =
  | "scan_rugs"
  | "hedge_shield"
  | "mev_strike"
  | "overclock";
export type FloorChoice = "extract" | "breach_deeper";

export type RunStatus =
  | "active"
  | "extracted"
  | "cleared"
  | "eliminated"
  | "retreated";

export type RunPhase = "active" | "floor_clear" | "finished";

export type SentinelType =
  | "sandwich_bot"
  | "liquidation_drone"
  | "validator_turret"
  | "mev_whale_boss";

export interface Position {
  x: number;
  y: number;
}

export interface PlayerState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  cu: number;
  maxCu: number;
  overclocked: boolean;
}

export interface Sentinel {
  id: string;
  name: string;
  type: SentinelType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  mobile: boolean;
  bounty: number;
  alive: boolean;
}

export interface VaultCache {
  id: string;
  x: number;
  y: number;
  points: number;
  collected: boolean;
}

export interface ComputeNode {
  id: string;
  x: number;
  y: number;
  cuGain: number;
  hpGain: number;
  used: boolean;
}

export interface RugMine {
  id: string;
  x: number;
  y: number;
  damage: number;
  revealed: boolean;
  detonated: boolean;
}

export interface MoveLogEntry {
  turn: number;
  floor: number;
  action: string;
  summary: string;
}

export interface GameState {
  runId: string;
  callsign: string;
  seed: number;
  status: RunStatus;
  phase: RunPhase;
  floor: number;
  floorName: string;
  maxFloorReached: number;
  multiplier: number;
  turn: number;
  maxTurns: number;
  score: number;
  kills: number;
  vaultsLooted: number;
  player: PlayerState;
  portal: Position;
  sentinels: Sentinel[];
  vaults: VaultCache[];
  computeNodes: ComputeNode[];
  rugMines: RugMine[];
  lastEvent: string;
  summary: string;
  moveLog: MoveLogEntry[];
}

export interface BytePublicState {
  runId: string;
  callsign: string;
  status: RunStatus;
  phase: RunPhase;
  floor: number;
  floorName: string;
  maxFloor: number;
  maxFloorReached: number;
  multiplier: number;
  turn: number;
  maxTurns: number;
  score: number;
  kills: number;
  vaultsLooted: number;
  player: PlayerState;
  portal: Position;
  sensor: {
    adjacentRugs: number;
    hiddenRugsRemaining: number;
    portalDirection: string;
    distanceToPortal: number;
  };
  gridAscii: string[];
  legend: string;
  sentinels: Array<{
    id: string;
    name: string;
    type: SentinelType;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    atk: number;
    range: number;
    mobile: boolean;
    bounty: number;
    distance: number;
  }>;
  vaults: Array<{ id: string; x: number; y: number; points: number }>;
  computeNodes: Array<{
    id: string;
    x: number;
    y: number;
    cuGain: number;
    hpGain: number;
  }>;
  revealedRugs: Array<{
    id: string;
    x: number;
    y: number;
    detonated: boolean;
    damage: number;
  }>;
  canUseAbilities: {
    scan_rugs: boolean;
    hedge_shield: boolean;
    mev_strike: boolean;
    overclock: boolean;
  };
  availableActions: string[];
  lastEvent: string;
  summary: string;
  solanaTxSignature: string | null;
  watchUrl?: string;
}

export interface EngineResult {
  ok: boolean;
  state: GameState;
  error?: string;
}
