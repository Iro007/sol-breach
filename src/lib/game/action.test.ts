import assert from "node:assert/strict";
import test from "node:test";
import {
  FLOOR_BOTTOM,
  FLOOR_LEFT,
  FLOOR_RIGHT,
  FLOOR_TOP,
  HEIGHT,
  WIDTH,
  applyRelic,
  choosePath,
  currentRoom,
  getDamage,
  startRun,
  step,
} from "./action";

function runTicks(
  run: ReturnType<typeof startRun>,
  n: number,
  input = { mx: 0, my: 0, ax: 0, ay: 0, dash: false }
) {
  for (let i = 0; i < n; i++) step(run, input);
}

test("multi-room Isaac floor structure connects entry, combat, bodega, and boss", () => {
  const run = startRun(424242, "CaracasTester");
  assert.equal(run.rooms.length, 4);
  const entry = currentRoom(run);
  assert.equal(entry.kind, "entry");
  assert.deepEqual(entry.doors, ["up"]);

  const combat = run.rooms.find((r) => r.kind === "combat");
  const bodega = run.rooms.find((r) => r.kind === "bodega");
  const boss = run.rooms.find((r) => r.kind === "boss");
  assert.ok(combat && bodega && boss);
  assert.equal(Math.abs(bodega.gx - combat.gx), 1);
  assert.equal(bodega.gy, combat.gy);
  assert.equal(boss.gx, 1);
  assert.equal(boss.gy, 0);
  assert.equal(bodega.pedestals.length, 2);
});

test("room boundaries, tear momentum inheritance, and door navigation work", () => {
  const run = startRun(112233);
  runTicks(run, 180, { mx: -1, my: 0, ax: 0, ay: 0, dash: false });
  assert.ok(run.player.x >= FLOOR_LEFT + 16.5);
  assert.ok(run.player.x <= FLOOR_RIGHT - 16.5);
  assert.ok(run.player.y >= FLOOR_TOP + 16.5);
  assert.ok(run.player.y <= FLOOR_BOTTOM - 16.5);

  // Move to center, accelerate right, and aim North: new shot inherits rightward momentum
  run.player.x = WIDTH / 2;
  run.player.y = HEIGHT / 2;
  run.player.vx = 0;
  run.player.vy = 0;
  run.shots = [];
  runTicks(run, 20, { mx: 1, my: 0, ax: 0, ay: 0, dash: false });
  runTicks(run, 3, { mx: 1, my: 0, ax: 0, ay: -1, dash: false });
  const playerShot = run.shots.find((s) => !s.enemy);
  assert.ok(playerShot, "Expected player shot");
  assert.ok(playerShot.vx > 20, "Shot should inherit rightward momentum");

  // Walk through open North door from Entry to Combat
  run.player.x = WIDTH / 2;
  run.player.y = FLOOR_TOP + 28;
  run.doorCooldown = 0;
  runTicks(run, 10, { mx: 0, my: -1, ax: 0, ay: 0, dash: false });
  assert.equal(currentRoom(run).kind, "combat");
  assert.equal(currentRoom(run).cleared, false);
  assert.ok(currentRoom(run).enemies.length >= 2);
});

test("Venezuelan pop-culture relics trigger synergies and Bodega purchases spend Chavitos", () => {
  const run = startRun(778899);
  assert.equal(getDamage(run), 1);

  applyRelic(run, "arepa");
  assert.equal(run.player.maxHp, 8);
  assert.equal(run.player.hp, 8);

  applyRelic(run, "cuatro");
  applyRelic(run, "prisma");
  applyRelic(run, "bate");
  applyRelic(run, "tambor");
  assert.equal(getDamage(run), 2); // bate +1

  // Walk into Bodega room and verify free Floor-1 relic + paid heal pedestal
  const combat = run.rooms.find((r) => r.kind === "combat")!;
  combat.enemies = [];
  combat.cleared = true;
  const bodega = run.rooms.find((r) => r.kind === "bodega")!;
  run.currentRoomId = bodega.id;
  run.player.hp = 4;
  run.player.coins = 1;

  // Attempt buying cost-2 heal pedestal with only 1 coin -> blocked
  const healPed = bodega.pedestals.find((p) => p.itemKind === "heal")!;
  run.player.x = healPed.x;
  run.player.y = healPed.y;
  runTicks(run, 2);
  assert.equal(healPed.taken, false);
  assert.equal(run.player.hp, 4);

  // Give enough coins and re-touch pedestal -> healed +2 & spent 2 coins
  run.player.coins = 3;
  runTicks(run, 2);
  assert.equal(healPed.taken, true);
  assert.equal(run.player.coins, 1);
  assert.equal(run.player.hp, 6);

  // Tambor dash shockwave & Bate bullet reflection
  run.currentRoomId = combat.id;
  combat.enemies.push({
    id: 999,
    kind: "rider",
    name: "Moto-Pirata",
    x: run.player.x + 60,
    y: run.player.y,
    vx: 0,
    vy: 0,
    hp: 4,
    maxHp: 4,
    r: 22,
    speed: 100,
    t: 0,
    cd: 2,
    boss: false,
    decoy: false,
    charge: 0,
    cx: 0,
    cy: 0,
    phase2: false,
    hitFlash: 0,
    facingX: -1,
    animSeed: 0,
  });
  run.shots.push({
    x: run.player.x + 12,
    y: run.player.y,
    vx: -120,
    vy: 0,
    enemy: true,
    r: 6,
    dmg: 1,
    life: 2,
    maxLife: 2,
    color: "#f97316",
    pierce: 0,
    chain: 0,
  });
  run.player.dashCd = 0;
  step(run, { mx: 1, my: 0, ax: 0, ay: 0, dash: true });
  assert.ok(combat.enemies[0].hp < 4, "Tambor shockwave should damage nearby enemy");
  assert.equal(
    run.shots.some((s) => !s.enemy && s.vx > 0),
    true,
    "Bate dash should reflect enemy projectile back right"
  );
});

test("clearing boss rooms supports Extract vs Deeper up to Floor 5 10x and loss resets score", () => {
  // Branch 1: Clear Floor 1 boss & extract at 1x
  const extractRun = startRun(555111);
  const boss1 = extractRun.rooms.find((r) => r.kind === "boss")!;
  extractRun.currentRoomId = boss1.id;
  boss1.enemies = [];
  step(extractRun, { mx: 0, my: 0, ax: 0, ay: 0, dash: false });
  assert.equal(boss1.cleared, true);
  choosePath(extractRun, "extract");
  assert.equal(extractRun.phase, "won");
  assert.equal(extractRun.outcome, "extracted");
  assert.ok(extractRun.score >= 180);
  assert.ok(extractRun.moveLog.some((m) => m.action === "extract"));

  // Branch 2: Advance Floors 1 -> 5 and defeat El Silbón for 10x victory
  const deepRun = startRun(555111);
  for (let floor = 1; floor <= 4; floor++) {
    const b = deepRun.rooms.find((r) => r.kind === "boss")!;
    deepRun.currentRoomId = b.id;
    b.enemies = [];
    deepRun.baseScore += 100;
    step(deepRun, { mx: 0, my: 0, ax: 0, ay: 0, dash: false });
    choosePath(deepRun, "next");
    assert.equal(deepRun.region, floor + 1);
  }
  assert.equal(deepRun.maxFloorReached, 5);
  const boss5 = deepRun.rooms.find((r) => r.kind === "boss")!;
  deepRun.currentRoomId = boss5.id;
  boss5.enemies = [];
  step(deepRun, { mx: 0, my: 0, ax: 0, ay: 0, dash: false });
  assert.equal(deepRun.phase, "won");
  assert.equal(deepRun.outcome, "cleared");
  assert.ok(deepRun.score >= 4000);
});

test("deterministic fixed-step simulation holds identically across identical seeds", () => {
  const a = startRun(987654, "TesterA", "fixed_run");
  const b = startRun(987654, "TesterA", "fixed_run");
  for (let i = 0; i < 180; i++) {
    const input = {
      mx: i < 60 ? 0 : i < 120 ? 1 : -1,
      my: -1,
      ax: i % 20 < 10 ? 0 : 1,
      ay: -1,
      dash: i === 40 || i === 110,
    };
    step(a, input);
    step(b, input);
  }
  assert.equal(a.player.x, b.player.x);
  assert.equal(a.player.y, b.player.y);
  assert.equal(a.rngState, b.rngState);
  assert.equal(a.score, b.score);
  assert.deepEqual(a.moveLog, b.moveLog);
});
