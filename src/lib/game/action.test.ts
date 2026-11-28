import assert from "node:assert/strict";
import test from "node:test";
import {
  ACTION_HZ,
  applyRelic,
  choosePath,
  echoes,
  EXTRACT_DOOR,
  FLOOR_TOP,
  getOrbitalPos,
  MAX_HP,
  NEXT_DOOR,
  PLAYER_RADIUS,
  rooms,
  startRun,
  tick,
  type Input,
} from "./action";

const step = 1 / ACTION_HZ;
const idle: Input = { move: { x: 0, y: 0 }, fire: false, dodge: false };

test("fixed steps reproduce a seeded Isaac run deterministically", () => {
  const runA = startRun(1811);
  const runB = startRun(1811);

  for (let index = 0; index < 180; index++) {
    const input: Input = {
      move: { x: index < 70 ? 1 : -1, y: -1 },
      shootDir: { x: 0, y: -1 },
      fire: true,
      dodge: index === 30,
    };
    tick(runA, input, step);
    tick(runB, input, step);
  }

  assert.equal(runA.step, 180);
  assert.deepEqual(runA, runB);
  assert.notDeepEqual(startRun(1811).enemies, startRun(1812).enemies);
});

test("player collides smoothly with physical room obstacles", () => {
  const run = startRun(2099);
  const crate = rooms[0].obstacles[0];
  run.enemies = [];
  run.phase = "choice";
  run.player = { x: crate.x - PLAYER_RADIUS - 2, y: crate.y + crate.h / 2 };

  for (let i = 0; i < 40; i++) {
    tick(run, { move: { x: 1, y: 0 }, fire: false, dodge: false }, step);
  }

  // Must remain outside the crate's left boundary
  assert.ok(run.player.x <= crate.x - PLAYER_RADIUS + 0.5);
});

test("Isaac shooting inherits player velocity, applies knockback and hitFlash", () => {
  const run = startRun(42);
  const foe = run.enemies[0];
  foe.x = run.player.x;
  foe.y = run.player.y - 70;
  run.enemies = [foe];

  // Move right while shooting up -> tear inherits rightward momentum
  for (let i = 0; i < 8; i++) {
    tick(run, { move: { x: 1, y: 0 }, fire: false, dodge: false }, step);
  }
  tick(
    run,
    { move: { x: 1, y: 0 }, shootDir: { x: 0, y: -1 }, fire: true, dodge: false },
    step
  );
  assert.equal(run.shots.length, 1);
  assert.ok(run.shots[0].vx > 20, "expected tear to inherit player horizontal velocity");

  // Direct hit pushes enemy back and flashes
  const run2 = startRun(7);
  const target = run2.enemies[0];
  target.x = run2.player.x;
  target.y = run2.player.y - 52;
  run2.enemies = [target];
  tick(
    run2,
    { move: { x: 0, y: 0 }, shootDir: { x: 0, y: -1 }, fire: true, dodge: false },
    step
  );
  for (let i = 0; i < 12 && target.hitFlash === 0; i++) {
    tick(run2, idle, step);
  }
  assert.ok(target.hitFlash > 0 || target.hp < target.maxHp);
  assert.ok(target.vy < 0, "expected upward knockback on enemy");
});

test("clearing a room spawns 2 Venezuelan relic pedestals and picking one applies synergies", () => {
  const run = startRun(2026);
  run.enemies = [];
  tick(run, idle, step);

  assert.equal(run.phase, "choice");
  assert.equal(run.pedestals.length, 2);

  // Move directly onto first pedestal
  const chosenId = run.pedestals[0].relicId;
  run.player = { x: run.pedestals[0].x, y: run.pedestals[0].y };
  tick(run, idle, step);

  assert.ok(run.relics.includes(chosenId));
  assert.equal(run.pedestals.length, 0);

  // Verify specific relic synergies
  applyRelic(run, "catatumbo");
  run.shot = 0;
  tick(
    run,
    { move: { x: 0, y: 0 }, shootDir: { x: 0, y: -1 }, fire: true, dodge: false },
    step
  );
  assert.equal(run.shots.length, 3, "Relámpago del Catatumbo fires 3 split bolts");

  applyRelic(run, "roraima");
  const orb = getOrbitalPos(run);
  assert.ok(Math.hypot(orb.x - run.player.x, orb.y - run.player.y) > 40);
});

test("walking through physical doors extracts or advances through all 5 Venezuelan regions up to 10×", () => {
  // Extraction via physical gold door
  const ext = startRun(2099);
  ext.enemies = [];
  tick(ext, idle, step);
  assert.equal(ext.phase, "choice");
  ext.player = { x: EXTRACT_DOOR.x, y: FLOOR_TOP + PLAYER_RADIUS + 4 };
  tick(ext, { move: { x: 0, y: -1 }, fire: false, dodge: false }, step);
  assert.equal(ext.phase, "won");
  assert.equal(ext.score, 150);

  // Full 5-region run up to El Silbón 10× automatic extraction
  const run = startRun(2099);
  assert.deepEqual(
    rooms.map((r) => r.multiplier),
    [1, 1.5, 2.5, 5, 10]
  );

  for (let r = 0; r < rooms.length; r++) {
    if (r === 1) assert.equal(echoes(run.enemies[0]).length, 2);
    if (r === 2) run.hp = 2;
    if (r === 3) {
      assert.equal(run.hp, 4);
      assert.equal(run.blessing, true);
    }

    run.enemies = [];
    tick(run, idle, step);
    if (r < rooms.length - 1) {
      // Walk through right Next-Region door
      run.player = { x: NEXT_DOOR.x, y: FLOOR_TOP + PLAYER_RADIUS + 4 };
      tick(run, { move: { x: 0, y: -1 }, fire: false, dodge: false }, step);
    }
  }

  assert.equal(run.room, 4);
  assert.equal(run.phase, "won");
  assert.equal(run.score, 3000);
});

test("dying loses accumulated points", () => {
  const lost = startRun(99);
  lost.score = 600;
  lost.hp = 0;
  tick(lost, idle, step);
  assert.equal(lost.phase, "lost");
  assert.equal(lost.score, 0);
  choosePath(lost, false);
  assert.equal(lost.phase, "lost");
});
