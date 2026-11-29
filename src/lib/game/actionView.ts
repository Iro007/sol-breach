import {
  ActionRun,
  DoorSide,
  EXTRACT_DOOR,
  FLOOR_BOTTOM,
  FLOOR_LEFT,
  FLOOR_RIGHT,
  FLOOR_TOP,
  HEIGHT,
  NEXT_DOOR,
  Obstacle,
  Pedestal,
  RELICS,
  WIDTH,
  currentRoom,
  regionInfo,
} from "./action";

export const VIEW_WIDTH = WIDTH;
export const VIEW_HEIGHT = HEIGHT;
export const ARENA_ART = ["chacaito", "sayona", "sorte", "catatumbo", "silbon"];

interface SpriteSheetBank {
  arenas: HTMLImageElement[];
  runnerFrames: HTMLImageElement[];
  enemies: Record<string, HTMLImageElement>;
  obstacles: Record<string, HTMLImageElement>;
  pickups: Record<string, HTMLImageElement>;
  doors: Record<string, HTMLImageElement>;
}

let bank: SpriteSheetBank | null = null;

function loadImg(name: string): HTMLImageElement {
  const im = new Image();
  im.src = `/art/${name}.webp`;
  return im;
}

function getBank(): SpriteSheetBank | null {
  if (typeof window === "undefined") return null;
  if (!bank) {
    bank = {
      arenas: ARENA_ART.map(loadImg),
      runnerFrames: [
        loadImg("runner-f0"),
        loadImg("runner-f1"),
        loadImg("runner-f2"),
        loadImg("runner-f3"),
      ],
      enemies: {
        rider: loadImg("rider"),
        buhonero: loadImg("enemy-buhonero"),
        sayona: loadImg("ghost"),
        guardian: loadImg("guardian"),
        sentry: loadImg("sentry"),
        anima: loadImg("enemy-anima"),
        diablo: loadImg("enemy-diablo"),
        silbon: loadImg("whistler"),
      },
      obstacles: {
        arepera: loadImg("prop-arepera"),
        altar: loadImg("prop-altar-sorte"),
        palafito: loadImg("prop-palafito"),
        tepuy: loadImg("prop-tepuy"),
        teleferico: loadImg("prop-teleferico"),
        bodega: loadImg("prop-bodega"),
      },
      pickups: {
        chavito: loadImg("pickup-chavito"),
        arepa: loadImg("pickup-arepa"),
        tambor_bate: loadImg("relic-tambor-bate"),
      },
      doors: {
        teleferico: loadImg("prop-teleferico"),
        portal: loadImg("prop-portal-vzla"),
      },
    };
  }
  return bank;
}

function ready(im: HTMLImageElement | undefined): im is HTMLImageElement {
  return Boolean(im && im.complete && im.naturalWidth > 0);
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  im: HTMLImageElement | undefined,
  x: number,
  y: number,
  targetH: number,
  flip = false,
  tilt = 0,
  alpha = 1
): boolean {
  if (!ready(im)) return false;
  const w = (im.naturalWidth / im.naturalHeight) * targetH;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (tilt !== 0) ctx.rotate(tilt);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, -w / 2, -targetH / 2, w, targetH);
  ctx.restore();
  return true;
}

function drawShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  alpha = 0.42
) {
  ctx.save();
  ctx.fillStyle = `rgba(3, 5, 12, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, Math.max(5, rx * 0.42), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  fill: "full" | "half" | "empty" | "shield"
) {
  const drawShape = (mode: "left" | "full") => {
    ctx.beginPath();
    if (mode === "left") {
      ctx.moveTo(cx, cy + 7);
      ctx.bezierCurveTo(cx - 12, cy - 1, cx - 10, cy - 10, cx, cy - 4);
      ctx.lineTo(cx, cy + 7);
    } else {
      ctx.moveTo(cx, cy + 7);
      ctx.bezierCurveTo(cx - 12, cy - 1, cx - 10, cy - 10, cx, cy - 4);
      ctx.bezierCurveTo(cx + 10, cy - 10, cx + 12, cy - 1, cx, cy + 7);
    }
    ctx.closePath();
  };

  ctx.save();
  drawShape("full");
  ctx.fillStyle = "rgba(12, 16, 28, 0.9)";
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = fill === "shield" ? "#fde047" : "#475569";
  ctx.stroke();

  if (fill === "full" || fill === "shield") {
    drawShape("full");
    ctx.fillStyle = fill === "shield" ? "#facc15" : "#f43f5e";
    ctx.fill();
  } else if (fill === "half") {
    drawShape("left");
    ctx.fillStyle = "#f43f5e";
    ctx.fill();
  }
  ctx.restore();
}

function getDoorGeometry(side: DoorSide): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  if (side === "up") return { x: WIDTH / 2, y: FLOOR_TOP - 10, w: 72, h: 30 };
  if (side === "down") return { x: WIDTH / 2, y: FLOOR_BOTTOM + 10, w: 72, h: 30 };
  if (side === "left") return { x: FLOOR_LEFT - 10, y: HEIGHT / 2, w: 30, h: 72 };
  return { x: FLOOR_RIGHT + 10, y: HEIGHT / 2, w: 30, h: 72 };
}

function drawInteriorDoors(
  ctx: CanvasRenderingContext2D,
  run: ActionRun,
  accent: string
) {
  const room = currentRoom(run);
  const dirs: Array<{ side: DoorSide; dx: number; dy: number }> = [
    { side: "up", dx: 0, dy: -1 },
    { side: "down", dx: 0, dy: 1 },
    { side: "left", dx: -1, dy: 0 },
    { side: "right", dx: 1, dy: 0 },
  ];

  for (const d of dirs) {
    if (!room.doors.includes(d.side)) continue;
    const neighbor = run.rooms.find(
      (r) => r.gx === room.gx + d.dx && r.gy === room.gy + d.dy
    );
    const geom = getDoorGeometry(d.side);
    const open = room.cleared;
    const isBodega = neighbor?.kind === "bodega";
    const isBoss = neighbor?.kind === "boss";
    const frameColor = !open
      ? "#64748b"
      : isBodega
        ? "#facc15"
        : isBoss
          ? "#fb7185"
          : accent;

    ctx.save();
    ctx.fillStyle = open ? "rgba(6, 10, 20, 0.94)" : "#1e293b";
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(
      geom.x - geom.w / 2,
      geom.y - geom.h / 2,
      geom.w,
      geom.h,
      6
    );
    ctx.fill();
    ctx.stroke();

    if (!open) {
      // Iron grate lock bars
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        if (d.side === "up" || d.side === "down") {
          ctx.moveTo(geom.x + i * 11, geom.y - geom.h / 2 + 4);
          ctx.lineTo(geom.x + i * 11, geom.y + geom.h / 2 - 4);
        } else {
          ctx.moveTo(geom.x - geom.w / 2 + 4, geom.y + i * 11);
          ctx.lineTo(geom.x + geom.w / 2 - 4, geom.y + i * 11);
        }
        ctx.stroke();
      }
    } else {
      // Glowing Venezuelan doorway shimmer + tag
      ctx.fillStyle = isBodega
        ? "rgba(250, 204, 21, 0.25)"
        : isBoss
          ? "rgba(251, 113, 133, 0.28)"
          : "rgba(34, 211, 238, 0.22)";
      ctx.fillRect(
        geom.x - geom.w / 2 + 5,
        geom.y - geom.h / 2 + 5,
        geom.w - 10,
        geom.h - 10
      );

      const tag = isBodega ? "BODEGA" : isBoss ? "JEFE" : "";
      if (tag) {
        ctx.fillStyle = frameColor;
        ctx.font = "bold 9px ui-monospace, monospace";
        ctx.textAlign = "center";
        const ty =
          d.side === "up"
            ? geom.y + geom.h / 2 + 13
            : d.side === "down"
              ? geom.y - geom.h / 2 - 7
              : geom.y - geom.h / 2 - 6;
        ctx.fillText(tag, geom.x, ty);
      }
    }
    ctx.restore();
  }
}

function drawBossExitPortals(
  ctx: CanvasRenderingContext2D,
  run: ActionRun,
  b: SpriteSheetBank | null
) {
  const room = currentRoom(run);
  if (room.kind !== "boss" || !room.cleared || run.region >= 5) return;

  const reg = regionInfo(run.region);
  const nextReg = regionInfo(run.region + 1);
  const pulse = 0.5 + 0.5 * Math.sin(run.time * 5);

  // Left: Teleférico EXTRAER
  ctx.save();
  ctx.fillStyle = "rgba(8, 18, 28, 0.9)";
  ctx.strokeStyle = `rgba(250, 204, 21, ${0.7 + pulse * 0.3})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(EXTRACT_DOOR.x - 52, FLOOR_TOP - 32, 104, 50, 10);
  ctx.fill();
  ctx.stroke();
  drawSprite(ctx, b?.doors.teleferico, EXTRACT_DOOR.x, FLOOR_TOP - 8, 40);
  ctx.fillStyle = "#fde047";
  ctx.font = "bold 10px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(`EXTRAER ${reg.mult}×`, EXTRACT_DOOR.x, FLOOR_TOP + 30);
  ctx.restore();

  // Right: Portal BREACH DEEPER
  ctx.save();
  ctx.fillStyle = "rgba(8, 12, 28, 0.9)";
  ctx.strokeStyle = `rgba(34, 211, 238, ${0.7 + pulse * 0.3})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(NEXT_DOOR.x - 52, FLOOR_TOP - 32, 104, 50, 10);
  ctx.fill();
  ctx.stroke();
  drawSprite(ctx, b?.doors.portal, NEXT_DOOR.x, FLOOR_TOP - 8, 42);
  ctx.fillStyle = "#67e8f9";
  ctx.font = "bold 10px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText(`BAJAR ${nextReg.mult}×`, NEXT_DOOR.x, FLOOR_TOP + 30);
  ctx.restore();
}

function drawPedestal(
  ctx: CanvasRenderingContext2D,
  ped: Pedestal,
  run: ActionRun,
  b: SpriteSheetBank | null
) {
  if (ped.taken) return;
  const bob = Math.sin(run.time * 3.8 + ped.x * 0.02) * 3.5;

  drawShadow(ctx, ped.x, ped.y + 18, 22, 0.45);
  ctx.save();
  // Pedestal base
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = ped.itemKind === "heal" ? "#4ade80" : "#facc15";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(ped.x - 20, ped.y + 4, 40, 18, 5);
  ctx.fill();
  ctx.stroke();

  // Item visual above pedestal
  const relic = ped.relicId ? RELICS[ped.relicId] : null;
  let drewImg = false;
  if (ped.itemKind === "heal") {
    drewImg = drawSprite(ctx, b?.pickups.arepa, ped.x, ped.y - 12 + bob, 36);
  } else if (relic?.artKey && b?.pickups[relic.artKey]) {
    drewImg = drawSprite(
      ctx,
      b.pickups[relic.artKey],
      ped.x,
      ped.y - 12 + bob,
      38
    );
  }
  if (!drewImg) {
    // Crisp painted vector badge for relics without custom icon yet
    const col = relic?.badgeColor ?? "#38bdf8";
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(ped.x, ped.y - 12 + bob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#090d16";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(ped.title.slice(0, 2).toUpperCase(), ped.x, ped.y - 8 + bob);
  }

  // Price & name label
  ctx.font = "bold 10px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillStyle =
    ped.cost === 0
      ? "#4ade80"
      : run.player.coins >= ped.cost
        ? "#facc15"
        : "#fb7185";
  const priceLabel = ped.cost === 0 ? "GRATIS" : `${ped.cost} CHAVITOS`;
  ctx.fillText(priceLabel, ped.x, ped.y + 34);

  const dist = Math.hypot(run.player.x - ped.x, run.player.y - ped.y);
  if (dist < 150) {
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(ped.title, ped.x, ped.y - 38 + bob);
  }
  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  ob: Obstacle,
  b: SpriteSheetBank | null
) {
  if (ob.hp <= 0) return;
  drawShadow(ctx, ob.x, ob.y + ob.h * 0.34, ob.w * 0.45, 0.42);
  const im = b?.obstacles[ob.kind];
  const targetH = ob.kind === "bodega" ? 116 : 74;
  if (!drawSprite(ctx, im, ob.x, ob.y - 4, targetH)) {
    ctx.save();
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.fillRect(ob.x - ob.w / 2, ob.y - ob.h / 2, ob.w, ob.h);
    ctx.strokeRect(ob.x - ob.w / 2, ob.y - ob.h / 2, ob.w, ob.h);
    ctx.restore();
  }
}

function drawMiniMap(ctx: CanvasRenderingContext2D, run: ActionRun) {
  const room = currentRoom(run);
  const mapX = WIDTH - 102;
  const mapY = 12;
  const cellW = 24;
  const cellH = 16;

  ctx.save();
  ctx.fillStyle = "rgba(8, 12, 22, 0.78)";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(mapX - 6, mapY - 4, 88, 62, 8);
  ctx.fill();
  ctx.stroke();

  for (const r of run.rooms) {
    const isCurrent = r.id === room.id;
    const adj =
      r.visited ||
      run.rooms.some(
        (v) => v.visited && Math.abs(v.gx - r.gx) + Math.abs(v.gy - r.gy) === 1
      );
    if (!adj) continue;
    const rx = mapX + r.gx * (cellW + 2);
    const ry = mapY + r.gy * (cellH + 2);

    ctx.fillStyle = isCurrent
      ? "#22d3ee"
      : r.cleared
        ? "rgba(56, 189, 248, 0.35)"
        : r.kind === "bodega"
          ? "rgba(250, 204, 21, 0.35)"
          : r.kind === "boss"
            ? "rgba(251, 113, 133, 0.35)"
            : "rgba(100, 116, 139, 0.35)";
    ctx.strokeStyle = isCurrent ? "#f8fafc" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = isCurrent ? 1.5 : 1;
    ctx.beginPath();
    ctx.roundRect(rx, ry, cellW, cellH, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isCurrent ? "#090d16" : "#f8fafc";
    ctx.font = "bold 9px ui-monospace, monospace";
    ctx.textAlign = "center";
    const sym =
      r.kind === "boss" ? "☠" : r.kind === "bodega" ? "$" : r.kind === "entry" ? "•" : "";
    if (sym) ctx.fillText(sym, rx + cellW / 2, ry + cellH / 2 + 3);
  }
  ctx.restore();
}

export function paint(
  ctx: CanvasRenderingContext2D,
  run: ActionRun,
  reducedMotion = false
): void {
  const b = getBank();
  const reg = regionInfo(run.region);
  const room = currentRoom(run);

  ctx.save();
  if (!reducedMotion && run.shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * run.shake,
      (Math.random() - 0.5) * run.shake
    );
  }

  // 1. Background arena illustration + Venezuelan color grading
  const arenaImg = b?.arenas[run.region - 1];
  const grd = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  grd.addColorStop(0, reg.floorTop);
  grd.addColorStop(1, reg.floorBot);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (ready(arenaImg)) {
    ctx.save();
    ctx.globalAlpha = room.kind === "bodega" ? 0.48 : 0.72;
    ctx.drawImage(arenaImg, 0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  // Soft dungeon interior playbox vignette & stone wall border
  ctx.save();
  ctx.fillStyle = "rgba(8, 10, 20, 0.56)";
  ctx.fillRect(0, 0, WIDTH, FLOOR_TOP);
  ctx.fillRect(0, FLOOR_BOTTOM, WIDTH, HEIGHT - FLOOR_BOTTOM);
  ctx.fillRect(0, FLOOR_TOP, FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
  ctx.fillRect(FLOOR_RIGHT, FLOOR_TOP, WIDTH - FLOOR_RIGHT, FLOOR_BOTTOM - FLOOR_TOP);

  // Subtle floor grid inside playable room (Isaac tile readability)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
  ctx.lineWidth = 1;
  for (let gx = FLOOR_LEFT + 64; gx < FLOOR_RIGHT; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, FLOOR_TOP);
    ctx.lineTo(gx, FLOOR_BOTTOM);
    ctx.stroke();
  }
  for (let gy = FLOOR_TOP + 64; gy < FLOOR_BOTTOM; gy += 64) {
    ctx.beginPath();
    ctx.moveTo(FLOOR_LEFT, gy);
    ctx.lineTo(FLOOR_RIGHT, gy);
    ctx.stroke();
  }

  ctx.strokeStyle = room.kind === "bodega" ? "#facc15" : reg.accent;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 3;
  ctx.strokeRect(
    FLOOR_LEFT,
    FLOOR_TOP,
    FLOOR_RIGHT - FLOOR_LEFT,
    FLOOR_BOTTOM - FLOOR_TOP
  );
  ctx.restore();

  // Floor chalk instructions in Entry & Bodega rooms (pure Isaac UX!)
  if (room.kind === "entry") {
    ctx.save();
    ctx.fillStyle = "rgba(241, 245, 249, 0.24)";
    ctx.textAlign = "center";
    ctx.font = "bold 12px ui-monospace, monospace";
    ctx.fillText(
      "WASD MUEVE · FLECHAS / RATÓN DISPARA · SHIFT ESQUIVA",
      WIDTH / 2,
      HEIGHT / 2 + 12
    );
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = "rgba(250, 204, 21, 0.45)";
    ctx.fillText(
      "↑ SUBE AL NORTE PARA ENFRENTAR AL SECTOR Y BUSCAR LA BODEGA",
      WIDTH / 2,
      HEIGHT / 2 + 34
    );
    ctx.restore();
  } else if (room.kind === "bodega") {
    ctx.save();
    ctx.fillStyle = "rgba(250, 204, 21, 0.42)";
    ctx.textAlign = "center";
    ctx.font = "bold 12px ui-monospace, monospace";
    ctx.fillText(
      "LA BODEGA DEL PANA · ACÉRCATE A LOS PEDESTALES PARA COMPRAR",
      WIDTH / 2,
      FLOOR_BOTTOM - 24
    );
    ctx.restore();
  }

  // 2. Doors & Boss extraction portals
  drawInteriorDoors(ctx, run, reg.accent);
  drawBossExitPortals(ctx, run, b);

  // 3. Catatumbo ground lightning telegraphs
  for (const h of room.hazards) {
    const prog = clamp01(1 - h.t / 0.9);
    ctx.save();
    ctx.fillStyle = `rgba(56, 189, 248, ${0.14 + prog * 0.28})`;
    ctx.strokeStyle = prog > 0.72 ? "#fde047" : "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * prog, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Floor Pickups (Chavito Dorao & Arepa Reina Pepiada)
  for (const pk of room.pickups) {
    const bob = Math.sin(run.time * 6 + pk.id) * 2.5;
    drawShadow(ctx, pk.x, pk.y + 11, 11, 0.38);
    const im = pk.kind === "chavito" ? b?.pickups.chavito : b?.pickups.arepa;
    const sz = pk.kind === "chavito" ? 24 : 28;
    const spinScale = pk.kind === "chavito" ? Math.cos(run.time * 4 + pk.id) : 1;
    if (ready(im)) {
      const w = (im.naturalWidth / im.naturalHeight) * sz * Math.max(0.28, Math.abs(spinScale));
      ctx.drawImage(im, pk.x - w / 2, pk.y - sz / 2 + bob, w, sz);
    } else {
      ctx.fillStyle = pk.kind === "chavito" ? "#facc15" : "#4ade80";
      ctx.beginPath();
      ctx.arc(pk.x, pk.y + bob, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Depth-sorted actors, obstacles & pedestals
  const drawQueue: Array<{ y: number; render: () => void }> = [];

  for (const ob of room.obstacles) {
    if (ob.hp <= 0) continue;
    drawQueue.push({ y: ob.y, render: () => drawObstacle(ctx, ob, b) });
  }

  for (const ped of room.pedestals) {
    if (ped.taken) continue;
    drawQueue.push({ y: ped.y, render: () => drawPedestal(ctx, ped, run, b) });
  }

  for (const e of room.enemies) {
    if (e.hp <= 0) continue;
    drawQueue.push({
      y: e.y,
      render: () => {
        const moveMag = Math.hypot(e.vx, e.vy);
        const hop = reducedMotion
          ? 0
          : Math.abs(Math.sin(e.t * (e.kind === "diablo" ? 9 : 7) + e.animSeed)) *
            (e.kind === "buhonero" ? 6 : 4);
        const tilt = reducedMotion
          ? 0
          : e.kind === "diablo"
            ? Math.sin(e.t * 9 + e.animSeed) * 0.09
            : e.kind === "rider" && e.charge > 0
              ? e.facingX * 0.16
              : moveMag > 20
                ? Math.sin(e.t * 8 + e.animSeed) * 0.055
                : 0;

        // La Sayona decoys lack solid ground shadow!
        if (e.decoy) {
          drawShadow(ctx, e.x, e.y + e.r * 0.78, e.r * 0.45, 0.12);
        } else {
          drawShadow(ctx, e.x, e.y + e.r * 0.85, e.r * 0.85, 0.48);
        }

        // Charge telegraph for Moto-Pirata
        if (e.kind === "rider" && e.cd < 0.45 && e.charge <= 0) {
          ctx.save();
          ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(run.player.x, run.player.y);
          ctx.stroke();
          ctx.restore();
        }

        // Hover thruster plume under Buhonero/Semáforo drone
        if (e.kind === "buhonero" && !reducedMotion) {
          ctx.save();
          ctx.fillStyle = "rgba(249, 115, 22, 0.65)";
          ctx.beginPath();
          ctx.arc(e.x - 10, e.y + 16 - hop, 4 + Math.random() * 2, 0, Math.PI * 2);
          ctx.arc(e.x + 10, e.y + 16 - hop, 4 + Math.random() * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // El Silbón Fase 2 emerald gale ring
        if (e.phase2) {
          ctx.save();
          ctx.strokeStyle = "rgba(52, 211, 153, 0.65)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(e.x, e.y - 2, e.r + 7 + Math.sin(run.time * 10) * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const im = b?.enemies[e.kind];
        const targetH = e.boss ? 72 : 54;
        // Diablo alternates mirror frame on the beat so left/right maraca arm visibly shakes!
        const flip =
          e.kind === "diablo"
            ? Math.sin(e.t * 8.5 + e.animSeed) < 0
            : e.facingX < 0;
        const alpha = e.decoy ? 0.56 : e.hitFlash > 0 ? 0.68 : 1;

        if (!drawSprite(ctx, im, e.x, e.y - hop - 4, targetH, flip, tilt, alpha)) {
          ctx.fillStyle = e.boss ? "#ef4444" : "#f97316";
          ctx.beginPath();
          ctx.arc(e.x, e.y - hop, e.r, 0, Math.PI * 2);
          ctx.fill();
        }

        if (e.hitFlash > 0) {
          ctx.save();
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          ctx.beginPath();
          ctx.arc(e.x, e.y - hop - 4, e.r * 0.78, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // HP bar on damaged regular foes
        if (!e.boss && !e.decoy && e.hp < e.maxHp) {
          const bw = 34;
          ctx.fillStyle = "rgba(8, 12, 22, 0.85)";
          ctx.fillRect(e.x - bw / 2, e.y - targetH * 0.55 - 8, bw, 5);
          ctx.fillStyle = "#fb7185";
          ctx.fillRect(
            e.x - bw / 2,
            e.y - targetH * 0.55 - 8,
            bw * (e.hp / e.maxHp),
            5
          );
        }
      },
    });
  }

  // Player draw (4-frame animated Venezuelan Runner!)
  drawQueue.push({
    y: run.player.y,
    render: () => {
      const p = run.player;
      const moveMag = Math.hypot(p.vx, p.vy);
      const isMoving = moveMag > 25;
      const blink = p.invuln > 0 && Math.floor(run.time * 18) % 2 === 0;
      const bob = reducedMotion
        ? 0
        : isMoving
          ? Math.abs(Math.sin(p.stride)) * 3.5
          : Math.sin(run.time * 4) * 1.3;
      const flip = p.facingX < 0;

      // Yare intimidating aura
      if (run.relics.includes("yare")) {
        ctx.save();
        ctx.strokeStyle = "rgba(239, 68, 68, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 160, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // María Lionza / Sorte shield halo
      if (p.shield > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(250, 204, 21, 0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 6, 25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Dash motion afterimage
      if (p.dash > 0 && !reducedMotion && b?.runnerFrames[3]) {
        drawSprite(
          ctx,
          b.runnerFrames[3],
          p.x - p.dashVx * 0.032,
          p.y - p.dashVy * 0.032 - 6,
          62,
          flip,
          0,
          0.35
        );
      }

      drawShadow(ctx, p.x, p.y + 18, 17, 0.48);

      // Select true multi-frame sprite index
      let frameIdx = 0;
      if (p.dash > 0 || p.recoil > 0.35) {
        frameIdx = 3; // lunge/blast pose
      } else if (isMoving) {
        const cycle = [1, 0, 2, 0];
        frameIdx = cycle[Math.floor(p.stride) % 4];
      }

      const frameImg = b?.runnerFrames[frameIdx];
      const tilt = isMoving && !reducedMotion ? p.vx * 0.00025 : 0;
      if (!drawSprite(ctx, frameImg, p.x, p.y - 6 - bob, 64, flip, tilt, blink ? 0.45 : 1)) {
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath();
        ctx.arc(p.x, p.y - bob, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  });

  drawQueue.sort((a, z) => a.y - z.y);
  for (const item of drawQueue) item.render();

  // 6. Barlovento pulse rings
  for (const ring of run.rings) {
    const p = clamp01(ring.t / ring.maxT);
    ctx.save();
    ctx.strokeStyle = ring.color;
    ctx.globalAlpha = 1 - p;
    ctx.lineWidth = 4 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.maxR * p, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Shots (energy tears & enemy projectiles)
  for (const s of run.shots) {
    ctx.save();
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. Particles & Floating Combat Text
  for (const pt of run.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const ft of run.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - ft.t / ft.maxT);
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#090d16";
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // 9. Room slide transition veil (brief directional flash)
  if (run.roomTransitionT > 0 && !reducedMotion) {
    ctx.save();
    ctx.fillStyle = `rgba(5, 8, 16, ${clamp01(run.roomTransitionT / 0.24) * 0.42})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  ctx.restore(); // End camera shake

  // 10. Top HUD: Hearts, Chavitos, Score, Multiplier & Mini-Map
  const p = run.player;
  const heartSlots = Math.ceil(p.maxHp / 2);
  for (let i = 0; i < heartSlots; i++) {
    const seg = p.hp - i * 2;
    const fill = seg >= 2 ? "full" : seg === 1 ? "half" : "empty";
    drawHeart(ctx, 26 + i * 24, 24, fill);
  }
  for (let s = 0; s < p.shield; s++) {
    drawHeart(ctx, 26 + (heartSlots + s) * 24, 24, "shield");
  }

  // Chavitos Coin Pill
  ctx.save();
  ctx.fillStyle = "rgba(8, 12, 22, 0.8)";
  ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(16, 40, 88, 22, 999);
  ctx.fill();
  ctx.stroke();
  drawSprite(ctx, b?.pickups.chavito, 30, 51, 16);
  ctx.fillStyle = "#fde047";
  ctx.font = "bold 12px ui-monospace, monospace";
  ctx.fillText(`${p.coins}`, 45, 55);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "10px system-ui, sans-serif";
  ctx.fillText("Chavitos", 62, 55);
  ctx.restore();

  // Score & Region pill top center
  ctx.save();
  ctx.fillStyle = "rgba(8, 12, 22, 0.82)";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
  ctx.beginPath();
  ctx.roundRect(WIDTH / 2 - 148, 10, 296, 28, 999);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "bold 12px ui-monospace, monospace";
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(
    `PISO ${run.region}/5 · ${reg.mult}× · ${run.score} PTS`,
    WIDTH / 2,
    28
  );
  ctx.restore();

  // Top-right 2D Isaac dungeon mini-map
  drawMiniMap(ctx, run);

  // Boss HP Bar at bottom when facing boss
  const activeBoss = room.enemies.find((e) => e.boss && !e.decoy && e.hp > 0);
  if (activeBoss) {
    const bw = 280;
    const bx = WIDTH / 2 - bw / 2;
    const by = HEIGHT - 32;
    ctx.save();
    ctx.fillStyle = "rgba(8, 12, 22, 0.9)";
    ctx.strokeStyle = "rgba(251, 113, 133, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 14, bw + 12, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fda4af";
    ctx.font = "bold 10px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(activeBoss.name.toUpperCase(), WIDTH / 2, by - 2);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(bx, by + 2, bw, 6);
    ctx.fillStyle = "#fb7185";
    ctx.fillRect(bx, by + 2, bw * Math.max(0, activeBoss.hp / activeBoss.maxHp), 6);
    ctx.restore();
  }

  // Banner Toast (bottom-center inside floor so it never covers North doors or Boss HP bar)
  if (run.bannerT > 0 && run.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, run.bannerT * 1.8);
    ctx.fillStyle = "rgba(6, 10, 20, 0.9)";
    ctx.strokeStyle = reg.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(WIDTH / 2 - 210, FLOOR_BOTTOM - 46, 420, 30, 999);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.fillText(run.banner, WIDTH / 2, FLOOR_BOTTOM - 27);
    ctx.restore();
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
