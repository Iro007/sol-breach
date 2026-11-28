import test from "node:test";
import assert from "node:assert/strict";
import {
  applyAbility,
  applyChoice,
  applyMove,
  applyRetreat,
  createInitialGameState,
  FLOOR_MULTIPLIERS,
  MAX_FLOOR,
  toByteState,
} from "./engine";
import type { GameState } from "./types";

test("createInitialGameState builds deterministic layout with safe start tiles", () => {
  const a = createInitialGameState({
    runId: "run_1",
    callsign: "ByteTester",
    seed: 123456,
  });
  const b = createInitialGameState({
    runId: "run_1",
    callsign: "ByteTester",
    seed: 123456,
  });

  assert.deepEqual(a.sentinels, b.sentinels);
  assert.deepEqual(a.rugMines, b.rugMines);
  assert.equal(a.player.x, 0);
  assert.equal(a.player.y, 4);
  assert.equal(a.portal.x, 4);
  assert.equal(a.portal.y, 0);

  // Rug mines never spawn on start, portal, or turn-1 exits
  for (const mine of a.rugMines) {
    assert.notEqual(`${mine.x},${mine.y}`, "0,4");
    assert.notEqual(`${mine.x},${mine.y}`, "4,0");
    assert.notEqual(`${mine.x},${mine.y}`, "1,4");
    assert.notEqual(`${mine.x},${mine.y}`, "0,3");
  }
});

test("out of bounds move returns error without mutating turn", () => {
  const s0 = createInitialGameState({
    runId: "run_oob",
    callsign: "Tester",
    seed: 99,
  });
  const res = applyMove(s0, "left");
  assert.equal(res.ok, false);
  assert.match(res.error ?? "", /wall/i);
  assert.equal(res.state.turn, 0);
});

test("scan_rugs reveals hidden mines without advancing sentinel attacks", () => {
  const s0 = createInitialGameState({
    runId: "run_scan",
    callsign: "Scanner",
    seed: 42,
  });
  const cuBefore = s0.player.cu;
  const res = applyAbility(s0, "scan_rugs");
  assert.equal(res.ok, true);
  assert.equal(res.state.turn, 1);
  assert.equal(res.state.player.cu, cuBefore - 1);
  assert.ok(res.state.rugMines.every((m) => m.revealed));

  // Second scan_rugs returns helpful error
  const res2 = applyAbility(res.state, "scan_rugs");
  assert.equal(res2.ok, false);
  assert.equal(res2.state.turn, 1);
});

test("shield absorbs rug mine damage first before HP", () => {
  const s0 = createInitialGameState({
    runId: "run_mine",
    callsign: "Tank",
    seed: 777,
  });
  s0.sentinels = [];
  s0.rugMines = [
    { id: "m1", x: 1, y: 4, damage: 3, revealed: false, detonated: false },
  ];
  s0.player.shield = 2;
  s0.player.hp = 12;

  const res = applyMove(s0, "right");
  assert.equal(res.ok, true);
  assert.equal(res.state.player.shield, 0);
  assert.equal(res.state.player.hp, 11);
  assert.equal(res.state.rugMines[0].detonated, true);
  assert.equal(res.state.rugMines[0].revealed, true);
});

test("mev_strike damages nearby sentinel and rejects out-of-range without spending CU", () => {
  const s0 = createInitialGameState({
    runId: "run_mev",
    callsign: "Striker",
    seed: 555,
  });
  s0.sentinels = [
    {
      id: "s1",
      name: "Sandwich Bot",
      type: "sandwich_bot",
      x: 4,
      y: 4,
      hp: 4,
      maxHp: 4,
      atk: 2,
      range: 1,
      mobile: true,
      bounty: 140,
      alive: true,
    },
  ];
  const miss = applyAbility(s0, "mev_strike");
  assert.equal(miss.ok, false);
  assert.equal(miss.state.player.cu, s0.player.cu);

  // Place within range 2
  s0.sentinels[0].x = 2;
  s0.sentinels[0].y = 4;
  const hit = applyAbility(s0, "mev_strike");
  assert.equal(hit.ok, true);
  assert.equal(hit.state.sentinels[0].alive, false);
  assert.equal(hit.state.kills, 1);
  assert.equal(hit.state.score, 140);
});

test("floor clear -> breach_deeper -> extract -> sticky finished state", () => {
  const s0 = createInitialGameState({
    runId: "run_push",
    callsign: "HighRoller",
    seed: 2026,
  });
  s0.sentinels = [];
  s0.rugMines = [];
  s0.player.x = 3;
  s0.player.y = 0;

  // Step onto portal (4,0)
  const portalRes = applyMove(s0, "right");
  assert.equal(portalRes.ok, true);
  assert.equal(portalRes.state.phase, "floor_clear");
  assert.equal(portalRes.state.status, "active");

  // Moving while in floor_clear is rejected cleanly
  const blockedMove = applyMove(portalRes.state, "left");
  assert.equal(blockedMove.ok, false);

  // Breach deeper -> Floor 2
  const deepRes = applyChoice(portalRes.state, "breach_deeper");
  assert.equal(deepRes.ok, true);
  assert.equal(deepRes.state.floor, 2);
  assert.equal(deepRes.state.maxFloorReached, 2);
  assert.equal(deepRes.state.multiplier, 1.5);
  assert.equal(deepRes.state.phase, "active");
  assert.equal(deepRes.state.score, 200);

  // Reach Floor 2 portal and extract
  const f2: GameState = {
    ...deepRes.state,
    sentinels: [],
    rugMines: [],
    player: { ...deepRes.state.player, x: 4, y: 1 },
  };
  const f2Portal = applyMove(f2, "up");
  assert.equal(f2Portal.state.phase, "floor_clear");

  const extracted = applyChoice(f2Portal.state, "extract");
  assert.equal(extracted.ok, true);
  assert.equal(extracted.state.status, "extracted");
  assert.equal(extracted.state.phase, "finished");
  assert.equal(extracted.state.score, 400);

  // Sticky end: further actions fail cleanly
  const afterEnd = applyRetreat(extracted.state);
  assert.equal(afterEnd.ok, false);
});

test("reaching Floor 5 portal clears the Citadel", () => {
  const s0 = createInitialGameState({
    runId: "run_f5",
    callsign: "WhaleSlayer",
    seed: 101,
  });
  s0.floor = MAX_FLOOR;
  s0.maxFloorReached = MAX_FLOOR;
  s0.sentinels = [];
  s0.rugMines = [];
  s0.player.x = 4;
  s0.player.y = 1;

  const cleared = applyMove(s0, "up");
  assert.equal(cleared.ok, true);
  assert.equal(cleared.state.status, "cleared");
  assert.equal(cleared.state.phase, "finished");
  assert.equal(cleared.state.score, 1000);
});

test("toByteState outputs valid Byte Arena snapshot without secrets", () => {
  const s0 = createInitialGameState({
    runId: "run_byte",
    callsign: "ByteAgent",
    seed: 888,
  });
  const pub = toByteState(s0, { watchUrl: "https://example.com/watch/run_byte" });
  assert.equal(pub.gridAscii.length, 5);
  assert.equal(pub.maxFloor, 5);
  assert.equal(pub.floorName, "Mercado de Chacaíto");
  assert.equal(FLOOR_MULTIPLIERS[4], 10.0);
  assert.equal(typeof pub.sensor.adjacentRugs, "number");
  assert.ok(pub.availableActions.includes("move"));
  assert.equal("apiKey" in pub, false);
});
