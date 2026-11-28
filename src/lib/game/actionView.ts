import { attackRadius, echoes, HEIGHT, WIDTH, rooms, type Point, type Run } from "./action";

export const VIEW_WIDTH = 900;
export const VIEW_HEIGHT = 568;
export const ARENA_ART = ["chacaito", "sayona", "sorte", "catatumbo", "silbon"];
export const SPRITE_ART = ["runner", "rider", "ghost", "guardian", "sentry", "whistler"];

type Art = { arenas: HTMLImageElement[]; sprites: HTMLImageElement[] };
let art: Art | undefined;

function loadArt(): Art {
  const load = (file: string) => {
    const image = new Image();
    image.src = `/art/${file}.webp`;
    return image;
  };
  return art ??= { arenas: ARENA_ART.map(load), sprites: SPRITE_ART.map(load) };
}

function ready(image: HTMLImageElement) {
  return image.complete && image.naturalWidth > 0;
}

export function project({ x, y }: Point, angled: boolean, z = 0): Point {
  if (!angled) return { x: x + 90, y: y + 62 - z };
  return { x: 450 + (x - 360) + (y - 220) * 0.23, y: 293 + (y - 220) * 0.72 - (x - 360) * 0.12 - z };
}

export function unproject({ x, y }: Point, angled: boolean): Point {
  if (!angled) return { x: x - 90, y: y - 62 };
  const offsetY = (y - 293 + (x - 450) * 0.12) / (0.72 + 0.23 * 0.12);
  return { x: 360 + x - 450 - offsetY * 0.23, y: 220 + offsetY };
}

export function paint(ctx: CanvasRenderingContext2D, run: Run, angled: boolean, reducedMotion = false) {
  const room = rooms[run.room];
  const { arenas, sprites } = loadArt();
  const screen = (x: number, y: number, z = 0) => project({ x, y }, angled, z);
  const polygon = (points: Point[], color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(({ x, y }, i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fill();
  };
  const ellipse = (x: number, y: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const quad = (x: number, y: number, w: number, h: number, z = 0) =>
    [screen(x, y, z), screen(x + w, y, z), screen(x + w, y + h, z), screen(x, y + h, z)];
  const slab = (x: number, y: number, w: number, h: number, z: number, top: string) => {
    const upper = quad(x, y, w, h, z);
    const lower = quad(x, y, w, h);
    if (angled) {
      polygon([upper[1], upper[2], lower[2], lower[1]], "#101219");
      polygon([upper[2], upper[3], lower[3], lower[2]], "#171a22");
    }
    polygon(upper, top);
  };

  ctx.save();
  if (!reducedMotion && (run.impact > 0 || run.hurtFlash > 0)) {
    const mag = run.hurtFlash > 0 ? 5.5 : 2.6;
    ctx.translate(Math.sin(run.time * 130) * mag, Math.cos(run.time * 105) * mag * 0.7);
  }

  const background = ctx.createRadialGradient(450, 280, 80, 450, 280, 490);
  background.addColorStop(0, room.floor);
  background.addColorStop(1, "#0c0d14");
  ctx.fillStyle = background;
  ctx.fillRect(-10, -10, VIEW_WIDTH + 20, VIEW_HEIGHT + 20);
  const arena = arenas[run.room];
  const paintedArena = ready(arena);
  if (paintedArena && !angled) {
    ctx.drawImage(arena, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = "#09081220";
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  } else {
    if (angled) polygon(quad(-7, -7, WIDTH + 14, HEIGHT + 14, -22), "#080a11");
    polygon(quad(-5, -5, WIDTH + 10, HEIGHT + 10), room.color);
    polygon(quad(0, 0, WIDTH, HEIGHT), room.floor);
    polygon(quad(28, 28, WIDTH - 56, HEIGHT - 56), "#13182055");

    if (paintedArena && angled) {
      ctx.save();
      ctx.transform(1, -0.12, 0.23, 0.72, 39.4, 177.8);
      ctx.drawImage(arena, 42, 104, 424, 356, 0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = "#09081226";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.restore();
    }
    for (let i = 0; !paintedArena && i < 108; i++) {
      const x = 22 + ((i * 173 + run.room * 71) % (WIDTH - 44));
      const y = 22 + ((i * 137 + run.room * 47) % (HEIGHT - 44));
      polygon(quad(x, y, 4 + i % 13, 2), i % 5 ? "#ffffff12" : "#00000030");
    }
    for (let x = 18; !paintedArena && x < WIDTH - 18; x += 62) {
      slab(x, 4, 44, 20, angled ? 21 : 0, "#42434f");
      slab(x, HEIGHT - 24, 44, 20, angled ? 11 : 0, "#363844");
      const light = screen(x + 22, 14, angled ? 23 : 0);
      ellipse(light.x, light.y, 5, 3, room.color);
    }
  }

  for (const enemy of run.enemies) {
    if (enemy.windup <= 0) continue;
    if (run.room === 1) {
      for (const point of echoes(enemy)) {
        const echo = project(point, angled);
        const ghost = sprites[2];
        if (ready(ghost)) {
          ctx.globalAlpha = 0.66;
          ctx.drawImage(ghost, echo.x - 36, echo.y - 66, 72, 72);
          ctx.globalAlpha = 1;
        } else {
          ellipse(echo.x, echo.y - 13, 12, 19, "#ffe4f160");
        }
      }
    }
    if (run.room === 0) {
      const from = project(enemy, angled);
      const delta = { x: enemy.target.x - enemy.x, y: enemy.target.y - enemy.y };
      const distance = Math.hypot(delta.x, delta.y) || 1;
      const to = screen(enemy.x + 150 * delta.x / distance, enemy.y + 150 * delta.y / distance);
      ctx.strokeStyle = "#ff725c80";
      ctx.lineWidth = 21;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.strokeStyle = "#ffe4b7";
      ctx.lineWidth = 2;
      ctx.setLineDash([9, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    const radius = attackRadius(run.room, enemy);
    const ring = Array.from({ length: 32 }, (_, n) => {
      const angle = n * Math.PI / 16;
      return screen(enemy.target.x + Math.cos(angle) * radius, enemy.target.y + Math.sin(angle) * radius);
    });
    polygon(ring, run.room === 3 ? "#635bff85" : "#ff615e65");
    ctx.strokeStyle = run.room === 3 ? "#c4e1ff" : "#ffb291";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (run.room === 4) {
      const origin = project(enemy, angled, 28);
      const wave = ((1 - Math.min(1, enemy.windup)) * 46) + 14;
      ctx.strokeStyle = enemy.hp <= 13 ? "#ff8b6a" : "#ffd39c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(origin.x, origin.y, wave, wave * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (const ghostPos of run.dashTrail) {
    const p = project(ghostPos, angled);
    ellipse(p.x, p.y - 24, 14, 22, `rgba(91, 212, 175, ${ghostPos.alpha * 0.42})`);
  }

  const actors = [
    ...run.enemies.map((enemy) => ({ ...enemy, player: false })),
    { ...run.player, player: true, windup: 0, hitFlash: 0, hp: run.hp, maxHp: run.hp },
  ].sort((a, b) => project(a, angled).y - project(b, angled).y);

  for (const actor of actors) {
    const { x, y } = project(actor, angled);
    const boss = !actor.player && (run.room === 1 || run.room === 4);
    const enragedSilbon = !actor.player && run.room === 4 && actor.hp <= 13;
    const size = boss ? 1.32 : 1;
    const body = actor.player ? "#5bd4af" : room.color;
    ctx.save();
    ctx.translate(x, y);
    if (!actor.player && actor.hitFlash > 0 && !reducedMotion) {
      ctx.translate(Math.sin(run.time * 95) * 3.5, -2);
    }
    ctx.scale(size, size);
    if (actor.player && run.invulnerable > 0) ctx.globalAlpha = reducedMotion ? 0.8 : 0.58 + 0.42 * Math.abs(Math.sin(run.time * 18));
    ellipse(0, 4, 18, angled ? 7 : 12, "#090a12aa");
    if (enragedSilbon) {
      ellipse(0, -18, 24, 30, "rgba(255, 86, 56, 0.28)");
    }
    const sprite = sprites[actor.player ? 0 : run.room + 1];
    if (ready(sprite)) {
      const active = run.phase === "fight" && !reducedMotion;
      const bob = active ? Math.sin(run.time * (actor.windup > 0 ? 19 : 12) + actor.x) * 2.4 : 0;
      const width = actor.player ? 72 : boss ? 78 : 68;
      if (actor.player && run.facing.x < 0) ctx.scale(-1, 1);
      if (!actor.player && actor.hitFlash > 0) {
        ctx.shadowColor = "#ff4d5a";
        ctx.shadowBlur = 18;
      } else if (actor.windup > 0 || enragedSilbon) {
        ctx.shadowColor = enragedSilbon ? "#ff6842" : room.color;
        ctx.shadowBlur = 14;
      }
      ctx.drawImage(sprite, -width / 2, 5 - width + bob, width, width);
      if (!actor.player && actor.hitFlash > 0) {
        ellipse(0, -width * 0.46, width * 0.3, width * 0.36, "rgba(255, 110, 110, 0.42)");
      }
      ctx.restore();
    } else {
      polygon([{ x: -15, y: 3 }, { x: -9, y: -22 }, { x: 9, y: -22 }, { x: 16, y: 3 }], body);
      polygon([{ x: 1, y: -22 }, { x: 9, y: -22 }, { x: 16, y: 3 }, { x: 5, y: 3 }], "#1c1a2e66");
      ellipse(0, -23, 9, 10, boss ? "#e3bea7" : "#1a2030");
      if (actor.player) {
        ellipse(1, -23, 6, 2, "#ccfff6");
      } else if (run.room === 4) {
        ellipse(0, -30, 22, 5, "#bc9563");
        polygon([{ x: -10, y: -31 }, { x: -6, y: -43 }, { x: 6, y: -43 }, { x: 10, y: -31 }], "#dcc08a");
        ellipse(13, -3, 7, 10, "#9c734f");
      } else if (run.room === 1) {
        polygon([{ x: -12, y: -18 }, { x: -7, y: -33 }, { x: 8, y: -33 }, { x: 13, y: -17 }], "#fff0ec");
        ellipse(0, -23, 5, 7, "#673751");
      } else {
        ellipse(0, -24, 6, 2, room.color);
      }
      ctx.restore();
    }

    if (!actor.player && !boss && actor.maxHp > 1 && actor.hp < actor.maxHp) {
      const barW = 34;
      const ratio = Math.max(0, actor.hp / actor.maxHp);
      ctx.fillStyle = "#0b0b12cc";
      ctx.fillRect(x - barW / 2, y - 72, barW, 5);
      ctx.fillStyle = room.color;
      ctx.fillRect(x - barW / 2, y - 72, barW * ratio, 5);
    }
  }

  if (run.muzzleFlash > 0) {
    const tip = project(
      { x: run.player.x + run.facing.x * 18, y: run.player.y + run.facing.y * 18 },
      angled,
      14
    );
    ellipse(tip.x, tip.y, 11, 11, "rgba(125, 248, 203, 0.55)");
    ellipse(tip.x, tip.y, 5, 5, "#ffffff");
  }

  for (const shot of run.shots) {
    const p = project(shot, angled, 11);
    const tail = screen(shot.x - shot.vx * 0.027, shot.y - shot.vy * 0.027, 11);
    ctx.strokeStyle = "#7df8cb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ellipse(p.x, p.y, 5, 5, "#dbffba");
    ellipse(p.x, p.y, 2, 2, "#ffffff");
  }

  if (run.lightning > 0 && run.lastStrike) {
    const strikePt = project(run.lastStrike, angled);
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(strikePt.x - 16, 0);
    ctx.lineTo(strikePt.x + 14, strikePt.y * 0.38);
    ctx.lineTo(strikePt.x - 10, strikePt.y * 0.72);
    ctx.lineTo(strikePt.x, strikePt.y);
    ctx.stroke();
  }

  if (run.lightning > 0 && !reducedMotion) {
    ctx.fillStyle = `rgba(158, 180, 255, ${run.lightning * 0.7})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  if (run.hurtFlash > 0) {
    ctx.strokeStyle = `rgba(248, 70, 82, ${Math.min(0.65, run.hurtFlash * (reducedMotion ? 1.5 : 2.6))})`;
    ctx.lineWidth = 18;
    ctx.strokeRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  // Boss HP bar for La Sayona (room 1) and El Silbón (room 4)
  if ((run.room === 1 || run.room === 4) && run.enemies.length > 0 && run.phase === "fight") {
    const boss = run.enemies[0];
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    const barW = 280;
    const barX = (VIEW_WIDTH - barW) / 2;
    const enraged = run.room === 4 && boss.hp <= 13;
    ctx.fillStyle = "#0a0a12d9";
    ctx.fillRect(barX - 8, 12, barW + 16, 30);
    ctx.strokeStyle = enraged ? "#ff6842" : room.color;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(barX - 8, 12, barW + 16, 30);
    ctx.fillStyle = "#ffe9d2";
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(
      run.room === 4
        ? `EL SILBÓN · ${enraged ? "FASE 2 ENFURECIDO" : "ACECHANDO"} (${boss.hp}/${boss.maxHp})`
        : `LA SAYONA (${boss.hp}/${boss.maxHp})`,
      barX,
      24
    );
    ctx.fillStyle = "#261b29";
    ctx.fillRect(barX, 29, barW, 7);
    ctx.fillStyle = enraged ? "#ff5c40" : room.color;
    ctx.fillRect(barX, 29, barW * ratio, 7);
  }

  ctx.restore();
}
