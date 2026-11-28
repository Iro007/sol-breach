import assert from "node:assert/strict";
import test from "node:test";
import { ACTION_HZ, attackRadius, choosePath, echoes, MAX_HP, rooms, startRun, tick, type Input } from "./action";

const step = 1 / ACTION_HZ;
const idle: Input = { move: { x: 0, y: 0 }, fire: false, dodge: false };

test("fixed steps reproduce a seeded run", () => {
  const runA = startRun(1811);
  const runB = startRun(1811);

  for (let index = 0; index < 210; index++) {
    const input = { move: { x: index < 70 ? 1 : -1, y: -1 }, fire: true, dodge: index === 30 };
    tick(runA, input, step);
    tick(runB, input, step);
  }

  assert.equal(runA.step, 210);
  assert.deepEqual(runA, runB);
  assert.notDeepEqual(startRun(1811).enemies, startRun(1812).enemies);
  assert.equal(runA.enemies[0]?.maxHp, 3);
});

test("combat triggers enemy hitFlash and player hurtFlash cleanly", () => {
  const run = startRun(7);
  run.enemies = [run.enemies[0]];
  const foe = run.enemies[0];
  foe.x = run.player.x;
  foe.y = run.player.y - 60;
  tick(run, { move: { x: 0, y: -1 }, fire: true, dodge: false }, step);
  assert.ok(run.muzzleFlash > 0);
  for (let i = 0; i < 12 && foe.hitFlash === 0; i++) {
    tick(run, idle, step);
  }
  assert.ok(foe.hitFlash > 0 || foe.hp < foe.maxHp);

  foe.windup = step;
  foe.target = { ...run.player };
  run.room = 1;
  tick(run, idle, step);
  assert.ok(run.hurtFlash > 0);
});

test("the rider telegraphs before it charges and an invulnerable dash avoids damage", () => {
  const run = startRun(1);
  run.enemies = [run.enemies[0]];
  const rider = run.enemies[0];
  Object.assign(rider, { x: run.player.x, y: run.player.y - 35, cooldown: 0 });
  tick(run, idle, step);
  assert.ok(rider.windup > 0);
  assert.equal(run.hp, MAX_HP);
  rider.windup = step;
  tick(run, idle, step);
  assert.ok(rider.charging > 0);
  tick(run, { ...idle, dodge: true }, step);
  assert.equal(run.hp, MAX_HP);
});

test("extraction banks accumulated points while a knockout loses them", () => {
  const extracted = startRun(2099);
  extracted.enemies = [];
  tick(extracted, idle, step);
  assert.equal(extracted.phase, "choice");
  assert.equal(extracted.score, 100);
  choosePath(extracted, false);
  assert.equal(extracted.phase, "won");
  choosePath(extracted, true);
  assert.equal(extracted.room, 0);

  const lost = startRun(2099);
  lost.score = 450;
  lost.hp = 0;
  tick(lost, idle, step);
  assert.equal(lost.phase, "lost");
  assert.equal(lost.score, 0);
});

test("Sorte grants a blessing and the fifth clear automatically extracts at 10×", () => {
  const run = startRun(2099);
  assert.deepEqual(rooms.map(room => room.multiplier), [1, 1.5, 2.5, 5, 10]);

  for (let room = 0; room < rooms.length; room++) {
    if (room === 1) assert.equal(echoes(run.enemies[0]).length, 2);
    if (room === 2) run.hp = 2;
    if (room === 3) {
      assert.equal(run.hp, 4);
      assert.equal(run.blessing, true);
    }

    if (room === 4) {
      const boss = run.enemies[0];
      const ordinaryRadius = attackRadius(room, boss);
      boss.hp = 13;
      assert.ok(attackRadius(room, boss) > ordinaryRadius);
    }

    run.enemies = [];
    tick(run, idle, step);
    if (room !== 4) choosePath(run, true);
  }

  assert.equal(run.room, 4);
  assert.equal(run.phase, "won");
  assert.equal(run.score, 2000);
});
