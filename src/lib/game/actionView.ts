import {
  attackRadius,
  echoes,
  EXTRACT_DOOR,
  FLOOR_BOTTOM,
  FLOOR_LEFT,
  FLOOR_RIGHT,
  FLOOR_TOP,
  getOrbitalPos,
  getRelicDef,
  hasRelic,
  HEIGHT,
  NEXT_DOOR,
  rooms,
  WALL,
  WIDTH,
  type Fighter,
  type Obstacle,
  type Point,
  type RelicId,
  type Run,
} from "./action";

export const VIEW_WIDTH = WIDTH;
export const VIEW_HEIGHT = HEIGHT;
export const ARENA_ART = ["chacaito", "sayona", "sorte", "catatumbo", "silbon"];

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawRoomShell(ctx: CanvasRenderingContext2D, run: Run) {
  const room = rooms[run.room];

  // Outer wall bevel (Isaac thick dungeon frame)
  ctx.fillStyle = "#0e0c14";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = room.wall;
  ctx.fillRect(10, 10, WIDTH - 20, HEIGHT - 20);

  // Subtle brick / plank wall texture lines
  ctx.strokeStyle = "#00000038";
  ctx.lineWidth = 2;
  for (let x = 24; x < WIDTH - 24; x += 68) {
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x, FLOOR_TOP);
    ctx.moveTo(x + 24, FLOOR_BOTTOM);
    ctx.lineTo(x + 24, HEIGHT - 10);
    ctx.stroke();
  }
  for (let y = 24; y < HEIGHT - 24; y += 64) {
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(FLOOR_LEFT, y);
    ctx.moveTo(FLOOR_RIGHT, y + 18);
    ctx.lineTo(WIDTH - 10, y + 18);
    ctx.stroke();
  }

  // Inner wall bevel rim
  ctx.strokeStyle = room.wallTrim + "55";
  ctx.lineWidth = 3;
  ctx.strokeRect(FLOOR_LEFT - 2, FLOOR_TOP - 2, FLOOR_RIGHT - FLOOR_LEFT + 4, FLOOR_BOTTOM - FLOOR_TOP + 4);

  // Floor base + subtle checker tiles (handcrafted Isaac feel)
  ctx.fillStyle = room.floor;
  ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);

  const tileSize = 46;
  ctx.fillStyle = room.floorAlt;
  for (let y = FLOOR_TOP; y < FLOOR_BOTTOM; y += tileSize) {
    for (let x = FLOOR_LEFT; x < FLOOR_RIGHT; x += tileSize) {
      if (((Math.floor(x / tileSize) + Math.floor(y / tileSize)) & 1) === 0) {
        ctx.fillRect(
          x,
          y,
          Math.min(tileSize, FLOOR_RIGHT - x),
          Math.min(tileSize, FLOOR_BOTTOM - y)
        );
      }
    }
  }

  // Regional floor details (subtle, readable, never noisy)
  ctx.save();
  ctx.beginPath();
  ctx.rect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
  ctx.clip();

  if (run.room === 0) {
    // Chacaíto warm market stall awning stripes on side edges + subtle tricolor line
    ctx.fillStyle = "#facc1518";
    ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, 16, FLOOR_BOTTOM - FLOOR_TOP);
    ctx.fillStyle = "#ef444418";
    ctx.fillRect(FLOOR_RIGHT - 16, FLOOR_TOP, 16, FLOOR_BOTTOM - FLOOR_TOP);
  } else if (run.room === 1) {
    // Sayona eerie violet moon mist at top
    const mist = ctx.createRadialGradient(WIDTH / 2, FLOOR_TOP + 20, 20, WIDTH / 2, FLOOR_TOP + 60, 290);
    mist.addColorStop(0, "rgba(192, 132, 252, 0.16)");
    mist.addColorStop(1, "rgba(192, 132, 252, 0)");
    ctx.fillStyle = mist;
    ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
  } else if (run.room === 2) {
    // Sorte sacred green sanctuary circle in center
    ctx.strokeStyle = "rgba(74, 222, 128, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(WIDTH / 2, HEIGHT / 2 + 8, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(WIDTH / 2, HEIGHT / 2 + 8, 62, 0, Math.PI * 2);
    ctx.stroke();
  } else if (run.room === 3) {
    // Catatumbo lake plank seams + electric water shimmer around edges
    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.lineWidth = 2;
    for (let y = FLOOR_TOP + 28; y < FLOOR_BOTTOM; y += 34) {
      ctx.beginPath();
      ctx.moveTo(FLOOR_LEFT, y);
      ctx.lineTo(FLOOR_RIGHT, y);
      ctx.stroke();
    }
  } else if (run.room === 4) {
    // El Silbón cracked sunset llanos earth + tepuy emblem center
    const glow = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 30, WIDTH / 2, HEIGHT / 2, 340);
    glow.addColorStop(0, "rgba(251, 146, 60, 0.12)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0.22)");
    ctx.fillStyle = glow;
    ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
  }

  // Subtle floor instruction chalk-drawing on Room 0 (authentic Isaac starting room touch!)
  if (run.room === 0) {
    ctx.fillStyle = "rgba(255, 242, 207, 0.14)";
    ctx.font = "bold 12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText("WASD: MOVERSE   ·   FLECHAS / CLIC: DISPARAR   ·   SHIFT: ESQUIVAR", WIDTH / 2, FLOOR_BOTTOM - 22);
    ctx.textAlign = "start";
  }

  // Soft interior shadow along walls (depth!)
  const topShadow = ctx.createLinearGradient(0, FLOOR_TOP, 0, FLOOR_TOP + 26);
  topShadow.addColorStop(0, "rgba(0,0,0,0.48)");
  topShadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topShadow;
  ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, 26);

  ctx.restore();

  // Corner torches / warm streetlamps
  const corners: Point[] = [
    { x: FLOOR_LEFT - 14, y: FLOOR_TOP - 14 },
    { x: FLOOR_RIGHT + 14, y: FLOOR_TOP - 14 },
    { x: FLOOR_LEFT - 14, y: FLOOR_BOTTOM + 14 },
    { x: FLOOR_RIGHT + 14, y: FLOOR_BOTTOM + 14 },
  ];
  for (const c of corners) {
    const pulse = 26 + Math.sin(run.time * 6 + c.x) * 4;
    const lg = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, pulse);
    lg.addColorStop(0, room.color + "aa");
    lg.addColorStop(1, room.color + "00");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(c.x, c.y, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff7ed";
    ctx.beginPath();
    ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDoors(ctx: CanvasRenderingContext2D, run: Run) {
  const open = run.phase === "choice";
  const nextRoom = rooms[run.room + 1];

  const drawSingleDoor = (
    cx: number,
    accent: string,
    label: string,
    sublabel: string,
    isFinalRoom: boolean
  ) => {
    if (isFinalRoom) return;
    const x = cx - EXTRACT_DOOR.w / 2;
    const y = 14;
    const w = EXTRACT_DOOR.w;
    const h = WALL - 12;

    // Frame
    ctx.fillStyle = "#16131f";
    drawRoundRect(ctx, x - 6, y - 4, w + 12, h + 6, 10);
    ctx.fill();
    ctx.strokeStyle = open ? accent : "#475569";
    ctx.lineWidth = open ? 3 : 2;
    ctx.stroke();

    // Opening
    if (open) {
      const grad = ctx.createLinearGradient(cx, y, cx, y + h);
      grad.addColorStop(0, accent);
      grad.addColorStop(1, "#090812");
      ctx.fillStyle = grad;
      drawRoundRect(ctx, x, y + 4, w, h - 2, 6);
      ctx.fill();

      // Light cone onto floor!
      const cone = ctx.createLinearGradient(cx, FLOOR_TOP, cx, FLOOR_TOP + 58);
      cone.addColorStop(0, accent + "48");
      cone.addColorStop(1, accent + "00");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(x + 4, FLOOR_TOP);
      ctx.lineTo(x + w - 4, FLOOR_TOP);
      ctx.lineTo(x + w + 18, FLOOR_TOP + 58);
      ctx.lineTo(x - 18, FLOOR_TOP + 58);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "#1f1b2b";
      drawRoundRect(ctx, x, y + 4, w, h - 2, 6);
      ctx.fill();
      // Iron lock bars
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 3;
      for (let bx = x + 16; bx < x + w - 8; bx += 16) {
        ctx.beginPath();
        ctx.moveTo(bx, y + 6);
        ctx.lineTo(bx, y + h);
        ctx.stroke();
      }
    }

    // Crisp sign above/below door
    ctx.textAlign = "center";
    ctx.font = "bold 10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = open ? "#fffbeb" : "#64748b";
    ctx.fillText(label, cx, y + 24);
    ctx.font = "bold 9px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = open ? accent : "#475569";
    ctx.fillText(sublabel, cx, y + 38);
    ctx.textAlign = "start";
  };

  drawSingleDoor(
    EXTRACT_DOOR.x,
    "#4ade80",
    "EXTRAER",
    open ? `${run.score} PTS` : "CERRADA",
    run.room === rooms.length - 1
  );
  drawSingleDoor(
    NEXT_DOOR.x,
    nextRoom ? nextRoom.color : "#fb7185",
    nextRoom ? `SEGUIR · ${nextRoom.multiplier}×` : "FINAL",
    open && nextRoom ? nextRoom.region.toUpperCase() : "CERRADA",
    run.room === rooms.length - 1
  );
}

function drawObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle, time: number) {
  // Ground drop shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  drawRoundRect(ctx, obs.x + 4, obs.y + 8, obs.w, obs.h, 8);
  ctx.fill();

  if (obs.kind === "crate") {
    // Chacaíto market wooden crate / arepa cart
    ctx.fillStyle = "#78350f";
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 7);
    ctx.fill();
    ctx.fillStyle = "#b45309";
    drawRoundRect(ctx, obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 10, 5);
    ctx.fill();
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 7);
    ctx.stroke();
    // Awning cloth stripes
    ctx.fillStyle = "#facc15";
    ctx.fillRect(obs.x + 8, obs.y + 7, 10, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(obs.x + 24, obs.y + 7, 10, 7);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(obs.x + 40, obs.y + 7, 10, 7);
  } else if (obs.kind === "rock") {
    // Llanos / Tepuy weathered boulder
    ctx.fillStyle = "#334155";
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 12);
    ctx.fill();
    ctx.fillStyle = "#475569";
    drawRoundRect(ctx, obs.x + 4, obs.y + 3, obs.w - 10, obs.h - 14, 9);
    ctx.fill();
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 12);
    ctx.stroke();
  } else if (obs.kind === "candle") {
    // Sorte mossy stone altar with flickering candles
    ctx.fillStyle = "#1e3a2f";
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 10);
    ctx.fill();
    ctx.fillStyle = "#2d5242";
    drawRoundRect(ctx, obs.x + 4, obs.y + 4, obs.w - 8, obs.h - 12, 7);
    ctx.fill();
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 10);
    ctx.stroke();
    // Lit candles
    const cx = obs.x + obs.w / 2;
    const cy = obs.y + obs.h / 2 - 2;
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(cx - 10, cy - 2, 6, 12);
    ctx.fillRect(cx + 4, cy + 1, 6, 10);
    const flk = Math.sin(time * 14 + obs.x) * 1.4;
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 5 + flk * 0.4, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy - 2 - flk * 0.4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Catatumbo lake pylon with glowing electric coil
    ctx.fillStyle = "#3f2e21";
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 8);
    ctx.fill();
    ctx.fillStyle = "#5c4028";
    drawRoundRect(ctx, obs.x + 4, obs.y + 3, obs.w - 8, obs.h - 12, 6);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(obs.x + 10, obs.y + 12, obs.w - 20, obs.h - 24);
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 8);
    ctx.stroke();
  }
}

function drawRelicIcon(ctx: CanvasRenderingContext2D, id: RelicId, x: number, y: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#0e0b14";
  ctx.lineWidth = 2;

  switch (id) {
    case "arepa":
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(-5, -3, 3, 2);
      ctx.fillRect(2, 1, 3, 2);
      break;
    case "catara":
      ctx.fillStyle = "#ea580c";
      ctx.beginPath();
      ctx.ellipse(0, 1, 7, 11, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(-2, -12, 4, 4);
      break;
    case "guayoyo":
      ctx.fillStyle = "#f5f5f4";
      drawRoundRect(ctx, -8, -6, 16, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#451a03";
      ctx.fillRect(-5, -4, 10, 4);
      break;
    case "catatumbo":
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(3, -12);
      ctx.lineTo(-7, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-3, 12);
      ctx.lineTo(7, -1);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "marialionza":
      ctx.fillStyle = "#c084fc";
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "roraima":
      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(9, -3);
      ctx.lineTo(6, 11);
      ctx.lineTo(-6, 11);
      ctx.lineTo(-9, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "perla":
      ctx.fillStyle = "#ecfeff";
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#67e8f9";
      ctx.beginPath();
      ctx.arc(-3, -3, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "cuatro":
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.arc(0, 4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-2, -13, 4, 12);
      ctx.strokeRect(-2, -13, 4, 12);
      break;
    default:
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
  }
  ctx.restore();
}

function drawPedestals(ctx: CanvasRenderingContext2D, run: Run, reducedMotion: boolean) {
  for (const ped of run.pedestals) {
    const def = getRelicDef(ped.relicId);
    const bob = reducedMotion ? 0 : Math.sin(run.time * 4.5 + ped.x) * 4;

    // Aura beam
    const aura = ctx.createRadialGradient(ped.x, ped.y - 6, 4, ped.x, ped.y - 6, 48);
    aura.addColorStop(0, def.color + "55");
    aura.addColorStop(1, def.color + "00");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(ped.x, ped.y - 6, 48, 0, Math.PI * 2);
    ctx.fill();

    // Isaac stone pedestal
    ctx.fillStyle = "#334155";
    drawRoundRect(ctx, ped.x - 18, ped.y + 2, 36, 16, 4);
    ctx.fill();
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    ctx.fillRect(ped.x - 14, ped.y + 4, 28, 5);

    // Floating relic icon
    drawRelicIcon(ctx, ped.relicId, ped.x, ped.y - 16 + bob, def.color);

    // Clear label beneath pedestal
    ctx.textAlign = "center";
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#fffbeb";
    ctx.fillText(def.name, ped.x, ped.y + 33);
    ctx.font = "10px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = def.color;
    ctx.fillText(`${def.region} · ${def.effect}`, ped.x, ped.y + 46);
    ctx.textAlign = "start";
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, run: Run, reducedMotion: boolean) {
  const { x, y } = run.player;
  const speed = Math.hypot(run.playerVel.x, run.playerVel.y);
  const walking = speed > 22 && !reducedMotion;
  const legSwing = walking ? Math.sin(run.stride * 2.2) * 5.5 : 0;
  const bodyBob = walking ? Math.abs(Math.sin(run.stride * 2.2)) * -2.8 : 0;
  const tilt = reducedMotion ? 0 : Math.max(-0.14, Math.min(0.14, run.playerVel.x * 0.00045));

  // Dash afterimage trail
  for (const t of run.dashTrail) {
    ctx.fillStyle = `rgba(94, 234, 212, ${t.alpha * 0.38})`;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y - 8, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);

  // Blink during invulnerability
  if (run.invulnerable > 0 && !reducedMotion && Math.floor(run.time * 20) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  // Perla de Margarita shield halo
  if (run.shield > 0) {
    ctx.strokeStyle = "rgba(103, 232, 249, 0.78)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -10, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  // María Lionza violet aura
  if (hasRelic(run, "marialionza")) {
    ctx.strokeStyle = "rgba(192, 132, 252, 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -10, 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.beginPath();
  ctx.ellipse(0, 11, 15, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(tilt);

  // Animated boots (Isaac pumping legs!)
  ctx.fillStyle = "#27272a";
  ctx.strokeStyle = "#0e0b14";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-6, 8 + legSwing * 0.65, 5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(6, 8 - legSwing * 0.65, 5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flowing orange scarf trailing behind movement
  ctx.strokeStyle = "#f97316";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -5 + bodyBob);
  ctx.quadraticCurveTo(
    -run.playerVel.x * 0.035,
    -2 + bodyBob,
    -run.playerVel.x * 0.065 - run.facing.x * 8,
    3 + bodyBob + Math.sin(run.time * 12) * 2
  );
  ctx.stroke();

  // Torso (Cyan-teal criollo runner jacket)
  ctx.fillStyle = "#0f766e";
  drawRoundRect(ctx, -10, -8 + bodyBob, 20, 15, 5);
  ctx.fill();
  ctx.strokeStyle = "#0e0b14";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tiny Venezuelan tricolor patch on jacket chest/sleeve
  ctx.fillStyle = "#facc15";
  ctx.fillRect(-7, -4 + bodyBob, 5, 2);
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(-7, -2 + bodyBob, 5, 2);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-7, 0 + bodyBob, 5, 2);

  // Isaac-proportioned expressive head turning toward aimDir!
  const recoilOffset = run.recoil > 0 ? -run.aimDir.x * 2.5 : 0;
  const recoilY = run.recoil > 0 ? -run.aimDir.y * 2.5 : 0;
  const headX = recoilOffset;
  const headY = -17 + bodyBob + recoilY;

  ctx.fillStyle = "#e0a97b";
  ctx.beginPath();
  ctx.arc(headX, headY, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0e0b14";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Hair cap (dark tousled hair)
  ctx.fillStyle = "#18181b";
  ctx.beginPath();
  ctx.arc(headX, headY - 3, 12.6, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(headX + 10, headY - 5);
  ctx.lineTo(headX + 4, headY - 9);
  ctx.lineTo(headX - 3, headY - 6);
  ctx.lineTo(headX - 11, headY - 5);
  ctx.closePath();
  ctx.fill();

  // Eyes looking in aimDir (classic Isaac readability!)
  const lookX = run.aimDir.x * 3.4;
  const lookY = run.aimDir.y * 2.4;
  if (run.aimDir.y > -0.75) {
    ctx.fillStyle = "#0e0b14";
    ctx.beginPath();
    ctx.arc(headX - 4 + lookX, headY + 1 + lookY, 2.3, 0, Math.PI * 2);
    ctx.arc(headX + 4 + lookX, headY + 1 + lookY, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(headX - 4.7 + lookX, headY + 0.3 + lookY, 0.9, 0, Math.PI * 2);
    ctx.arc(headX + 3.3 + lookX, headY + 0.3 + lookY, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Energy blaster pointed along aimDir
  const gunAngle = Math.atan2(run.aimDir.y, run.aimDir.x);
  ctx.save();
  ctx.translate(run.aimDir.x * 11, -3 + bodyBob + run.aimDir.y * 8);
  ctx.rotate(gunAngle);
  ctx.fillStyle = "#334155";
  drawRoundRect(ctx, -2, -3.5, 14, 7, 2);
  ctx.fill();
  ctx.strokeStyle = "#0e0b14";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "#5eead4";
  ctx.fillRect(8, -2, 3, 4);
  if (run.muzzleFlash > 0) {
    ctx.fillStyle = "rgba(125, 248, 203, 0.85)";
    ctx.beginPath();
    ctx.arc(15, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();

  // Cristal del Roraima spinning orbital
  if (hasRelic(run, "roraima")) {
    const orb = getOrbitalPos(run);
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.rotate(run.orbitalAngle * 1.6);
    ctx.fillStyle = "#34d399";
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawEnemy(ctx: CanvasRenderingContext2D, run: Run, enemy: Fighter, reducedMotion: boolean) {
  const { x, y } = enemy;
  const hit = enemy.hitFlash > 0;
  const enragedSilbon = enemy.kind === "silbon" && enemy.hp <= enemy.maxHp / 2;
  const bob = reducedMotion ? 0 : Math.sin(enemy.stride) * 2.6;

  // Ground shadow (Real Sayona ALWAYS has a shadow; her decoys do NOT!)
  ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
  ctx.beginPath();
  ctx.ellipse(x, y + enemy.radius * 0.65, enemy.radius * 0.95, enemy.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  if (hit && !reducedMotion) {
    ctx.translate(Math.sin(run.time * 110) * 3, -2);
  }

  if (enragedSilbon) {
    ctx.fillStyle = "rgba(255, 86, 48, 0.25)";
    ctx.beginPath();
    ctx.arc(0, -8, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  if (enemy.poison > 0) {
    ctx.strokeStyle = "#fb923c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -4, enemy.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = "#0e0b14";
  ctx.lineWidth = 2.2;

  if (enemy.kind === "rider") {
    // Moto-Pirata biker with glowing amber visor
    ctx.fillStyle = hit ? "#ffffff" : "#991b1b";
    drawRoundRect(ctx, -13, -10 + bob, 26, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hit ? "#ffffff" : "#1f2937";
    ctx.beginPath();
    ctx.arc(0, -14 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = enemy.windup > 0 || enemy.charging > 0 ? "#fef08a" : "#fbbf24";
    drawRoundRect(ctx, -7, -17 + bob, 14, 5, 2);
    ctx.fill();
  } else if (enemy.kind === "buhonero") {
    // Dron de Alcabala (hovering armored sphere with glowing eye)
    ctx.fillStyle = hit ? "#ffffff" : "#475569";
    ctx.beginPath();
    ctx.arc(0, -6 + bob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = enemy.windup > 0 ? "#fde047" : "#f43f5e";
    ctx.beginPath();
    ctx.arc(0, -6 + bob, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Rotor wings
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-20, -12 + bob, 8, 4);
    ctx.fillRect(12, -12 + bob, 8, 4);
  } else if (enemy.kind === "sayona") {
    // La Sayona: flowing tattered colonial dress + long swaying hair + piercing eyes
    ctx.fillStyle = hit ? "#ffffff" : "#f3e8ff";
    ctx.beginPath();
    ctx.moveTo(-18, 12 + bob);
    ctx.lineTo(-10, -18 + bob);
    ctx.lineTo(10, -18 + bob);
    ctx.lineTo(18, 12 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Long dark hair
    ctx.fillStyle = hit ? "#ffffff" : "#1e1b2e";
    ctx.beginPath();
    ctx.arc(0, -24 + bob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pale face + glowing violet eyes
    ctx.fillStyle = "#e9d5ff";
    ctx.beginPath();
    ctx.arc(0, -22 + bob, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c026d3";
    ctx.beginPath();
    ctx.arc(-3.2, -23 + bob, 2.2, 0, Math.PI * 2);
    ctx.arc(3.2, -23 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === "guardian") {
    // Custodio de Sorte (hooded emerald mountain spirit)
    ctx.fillStyle = hit ? "#ffffff" : "#15803d";
    ctx.beginPath();
    ctx.moveTo(-15, 10 + bob);
    ctx.lineTo(0, -26 + bob);
    ctx.lineTo(15, 10 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(-4, -9 + bob, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -9 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === "wisp") {
    // Ánima Errante (glowing floating flame spirit)
    ctx.fillStyle = hit ? "#ffffff" : "#22d3ee";
    ctx.beginPath();
    ctx.arc(0, -8 + bob * 1.4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, -10 + bob * 1.4, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === "sentry") {
    // Centinela del Catatumbo (electric lightning obelisk)
    ctx.fillStyle = hit ? "#ffffff" : "#1d4ed8";
    ctx.beginPath();
    ctx.moveTo(0, -24 + bob);
    ctx.lineTo(14, 10 + bob);
    ctx.lineTo(-14, 10 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(0, -6 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // EL SILBÓN — Tall lanky legend with wide sombrero pelo'e guama + sack of bones!
    // Sack of bones on back
    ctx.fillStyle = hit ? "#ffffff" : "#92400e";
    ctx.beginPath();
    ctx.ellipse(15, -10 + bob, 11, 14, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little skull peeking from sack
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(17, -20 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tattered llanero shirt
    ctx.fillStyle = hit ? "#ffffff" : "#d6d3d1";
    drawRoundRect(ctx, -11, -18 + bob, 22, 28, 5);
    ctx.fill();
    ctx.stroke();

    // Red neckerchief
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(-7, -17 + bob);
    ctx.lineTo(7, -17 + bob);
    ctx.lineTo(0, -7 + bob);
    ctx.closePath();
    ctx.fill();

    // Shadowy head + glowing orange-red eyes
    ctx.fillStyle = "#1c1917";
    ctx.beginPath();
    ctx.arc(0, -25 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enragedSilbon ? "#ff4500" : "#fbbf24";
    ctx.beginPath();
    ctx.arc(-4, -25 + bob, 2.6, 0, Math.PI * 2);
    ctx.arc(4, -25 + bob, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Wide-brimmed sombrero pelo'e guama!
    ctx.fillStyle = hit ? "#ffffff" : "#ca8a04";
    ctx.beginPath();
    ctx.ellipse(0, -31 + bob, 25, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-11, -32 + bob);
    ctx.lineTo(-7, -45 + bob);
    ctx.lineTo(7, -45 + bob);
    ctx.lineTo(11, -32 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Mini HP bar above damaged non-boss enemies
  const isBoss = enemy.kind === "sayona" || enemy.kind === "silbon";
  if (!isBoss && enemy.hp < enemy.maxHp) {
    const bw = 32;
    ctx.fillStyle = "#0e0b14cc";
    ctx.fillRect(x - bw / 2, y - enemy.radius - 16, bw, 5);
    ctx.fillStyle = rooms[run.room].color;
    ctx.fillRect(x - bw / 2, y - enemy.radius - 16, bw * Math.max(0, enemy.hp / enemy.maxHp), 5);
  }
}

function drawInCanvasHud(ctx: CanvasRenderingContext2D, run: Run) {
  // Top-left: Isaac Hearts + Perla Shield
  const startX = 18;
  const startY = 20;
  for (let i = 0; i < run.maxHp; i++) {
    const hx = startX + i * 20;
    const filled = i < run.hp;
    ctx.fillStyle = filled ? "#f43f5e" : "#3f2e36";
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(hx + 5, startY + 5, 4.5, 0, Math.PI * 2);
    ctx.arc(hx + 11, startY + 5, 4.5, 0, Math.PI * 2);
    ctx.moveTo(hx + 1, startY + 7);
    ctx.lineTo(hx + 8, startY + 15);
    ctx.lineTo(hx + 15, startY + 7);
    ctx.fill();
    ctx.stroke();
  }
  if (run.shield > 0) {
    const sx = startX + run.maxHp * 20 + 6;
    ctx.fillStyle = "#67e8f9";
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx + 6, startY + 8, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Score & Region pill below hearts
  ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = "#fef08a";
  ctx.fillText(
    `${run.score.toLocaleString()} PTS · ${rooms[run.room].multiplier}×`,
    18,
    56
  );

  // Top-right: Isaac 5-Room Mini-Map
  const mapX = WIDTH - 146;
  const mapY = 18;
  ctx.fillStyle = "#0e0c14cc";
  drawRoundRect(ctx, mapX - 6, mapY - 6, 134, 44, 6);
  ctx.fill();
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = "bold 8px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("MAPA DE VENEZUELA", mapX, mapY + 5);

  for (let i = 0; i < rooms.length; i++) {
    const rx = mapX + i * 25;
    const ry = mapY + 12;
    const isCurrent = i === run.room;
    const isCleared = i < run.room || (isCurrent && run.phase !== "fight");
    ctx.fillStyle = isCurrent
      ? rooms[i].color
      : isCleared
        ? "#22c55e88"
        : "#1e293b";
    drawRoundRect(ctx, rx, ry, 20, 18, 3);
    ctx.fill();
    ctx.strokeStyle = isCurrent ? "#ffffff" : "#475569";
    ctx.lineWidth = isCurrent ? 1.8 : 1;
    ctx.stroke();
    ctx.font = "bold 8px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = isCurrent ? "#0e0b14" : "#cbd5e1";
    ctx.textAlign = "center";
    ctx.fillText(`${i + 1}`, rx + 10, ry + 12);
    ctx.textAlign = "start";
  }

  // Boss HP Bar at bottom-center of wall for La Sayona (1) and El Silbón (4)
  if ((run.room === 1 || run.room === 4) && run.enemies.length > 0 && run.phase === "fight") {
    const boss = run.enemies[0];
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    const bw = 300;
    const bx = (WIDTH - bw) / 2;
    const by = HEIGHT - 54;
    const enraged = boss.kind === "silbon" && boss.hp <= boss.maxHp / 2;
    ctx.fillStyle = "#0e0c14e6";
    drawRoundRect(ctx, bx - 10, by - 6, bw + 20, 36, 6);
    ctx.fill();
    ctx.strokeStyle = enraged ? "#fb7185" : rooms[run.room].color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#fffbeb";
    ctx.textAlign = "center";
    ctx.fillText(
      boss.kind === "silbon"
        ? `EL SILBÓN · ${enraged ? "FASE 2 ENFURECIDO" : "LLANO DE LOS HUESOS"} (${boss.hp}/${boss.maxHp})`
        : `LA SAYONA · SOLO LA REAL TIENE SOMBRA (${boss.hp}/${boss.maxHp})`,
      WIDTH / 2,
      by + 8
    );
    ctx.fillStyle = "#271c2b";
    ctx.fillRect(bx, by + 15, bw, 8);
    ctx.fillStyle = enraged ? "#f43f5e" : rooms[run.room].color;
    ctx.fillRect(bx, by + 15, bw * ratio, 8);
    ctx.textAlign = "start";
  }

  // Iconic Isaac Relic / Region Banner
  if (run.banner) {
    const alpha = Math.min(1, run.banner.timer * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = 440;
    const bx = (WIDTH - bw) / 2;
    const by = FLOOR_TOP + 18;
    ctx.fillStyle = "rgba(12, 10, 19, 0.88)";
    drawRoundRect(ctx, bx, by, bw, 50, 8);
    ctx.fill();
    ctx.strokeStyle = run.banner.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = "900 15px Georgia, serif";
    ctx.fillStyle = "#fffbeb";
    ctx.fillText(run.banner.title, WIDTH / 2, by + 22);
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = run.banner.color;
    ctx.fillText(run.banner.subtitle, WIDTH / 2, by + 39);
    ctx.textAlign = "start";
    ctx.restore();
  }
}

export function paint(
  ctx: CanvasRenderingContext2D,
  run: Run,
  _angled = false,
  reducedMotion = false
) {
  ctx.save();

  // Micro camera shake on hit / hurt (respects reducedMotion!)
  if (!reducedMotion && (run.impact > 0 || run.hurtFlash > 0)) {
    const mag = run.hurtFlash > 0 ? 5.5 : 2.5;
    ctx.translate(
      Math.sin(run.time * 130) * mag,
      Math.cos(run.time * 105) * mag * 0.7
    );
  }

  // 1. Handcrafted Room Walls, Floor & Physical Doors
  drawRoomShell(ctx, run);
  drawDoors(ctx, run);

  // 2. Permanent room battle decals
  for (const d of run.decals) {
    ctx.fillStyle = d.color;
    ctx.globalAlpha = d.alpha;
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, d.radius, d.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 3. Telegraph attack zones & Sayona shadowless echoes
  for (const enemy of run.enemies) {
    if (enemy.windup <= 0) continue;

    if (enemy.kind === "rider") {
      const dx = enemy.target.x - enemy.x;
      const dy = enemy.target.y - enemy.y;
      const len = Math.hypot(dx, dy) || 1;
      ctx.strokeStyle = "rgba(251, 113, 133, 0.55)";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(enemy.x + (dx / len) * 165, enemy.y + (dy / len) * 165);
      ctx.stroke();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (enemy.kind === "sayona") {
      for (const echo of echoes(enemy)) {
        // Deliberately NO ground shadow — that's how you tell copies from the real Sayona!
        ctx.save();
        ctx.globalAlpha = 0.52;
        ctx.translate(echo.x, echo.y);
        ctx.fillStyle = "#e9d5ff";
        ctx.beginPath();
        ctx.moveTo(-16, 10);
        ctx.lineTo(-9, -16);
        ctx.lineTo(9, -16);
        ctx.lineTo(16, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#3b0764";
        ctx.beginPath();
        ctx.arc(0, -22, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (enemy.kind === "silbon") {
      const r = attackRadius(run.room, enemy);
      const isAmbush = enemy.attackMode === 0;
      if (isAmbush) {
        ctx.fillStyle = "rgba(244, 63, 94, 0.24)";
        ctx.strokeStyle = "#fda4af";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(enemy.target.x, enemy.target.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Expanding whistle soundwave rings around El Silbón!
      const wave = (1 - Math.min(1, enemy.windup)) * 56 + 16;
      ctx.strokeStyle = isAmbush ? "#facc15" : "#fb923c";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y - 22, wave, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 4. Catatumbo sky-lightning target zones
  for (const s of run.strikes) {
    const progress = 1 - s.timer / s.maxTimer;
    ctx.fillStyle = `rgba(56, 189, 248, ${0.15 + progress * 0.28})`;
    ctx.strokeStyle = "#bae6fd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius * progress, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Physical obstacles & Relic Pedestals
  for (const obs of rooms[run.room].obstacles) {
    drawObstacle(ctx, obs, run.time);
  }
  drawPedestals(ctx, run, reducedMotion);

  // 6. Depth-sorted actors (Player + Enemies)
  type DrawEntry = { y: number; draw: () => void };
  const queue: DrawEntry[] = [
    { y: run.player.y, draw: () => drawPlayer(ctx, run, reducedMotion) },
    ...run.enemies.map((e) => ({
      y: e.y,
      draw: () => drawEnemy(ctx, run, e, reducedMotion),
    })),
  ];
  queue.sort((a, b) => a.y - b.y);
  for (const item of queue) item.draw();

  // 7. Player shots (Isaac tears / energy orbs with shadows!)
  for (const shot of run.shots) {
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(shot.x, shot.y + 10, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = shot.color;
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.damage > 1 ? 7 : 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(shot.x - 1.8, shot.y - 1.8, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Enemy shots (distinct glowing crimson/violet/bone projectiles)
  for (const es of run.enemyShots) {
    ctx.save();
    ctx.translate(es.x, es.y);
    if (es.bone) {
      ctx.rotate(run.time * 12);
      ctx.fillStyle = "#fef3c7";
      ctx.strokeStyle = "#0e0b14";
      ctx.lineWidth = 1.6;
      drawRoundRect(ctx, -7, -2.5, 14, 5, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = es.color;
      ctx.strokeStyle = "#0e0b14";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, es.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-1.8, -1.8, es.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Particles
  for (const p of run.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 10. Jagged Catatumbo lightning bolt from sky
  if (run.lightning > 0 && run.lastStrike) {
    const s = run.lastStrike;
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(s.x - 18, 0);
    ctx.lineTo(s.x + 15, s.y * 0.35);
    ctx.lineTo(s.x - 11, s.y * 0.68);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
    if (!reducedMotion) {
      ctx.fillStyle = `rgba(125, 211, 252, ${run.lightning * 0.55})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }

  // 11. Hurt red border pulse
  if (run.hurtFlash > 0) {
    ctx.strokeStyle = `rgba(244, 63, 94, ${Math.min(0.65, run.hurtFlash * (reducedMotion ? 1.4 : 2.5))})`;
    ctx.lineWidth = 16;
    ctx.strokeRect(0, 0, WIDTH, HEIGHT);
  }

  // 12. In-canvas Isaac HUD (Hearts, Mini-Map, Boss HP Bar, Relic Banner)
  drawInCanvasHud(ctx, run);

  ctx.restore();
}
