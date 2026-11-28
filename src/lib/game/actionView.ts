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
  WIDTH,
  type EnemyKind,
  type Fighter,
  type Obstacle,
  type ObstacleKind,
  type RelicId,
  type Run,
} from "./action";

export const VIEW_WIDTH = WIDTH;
export const VIEW_HEIGHT = HEIGHT;
export const ARENA_ART = ["chacaito", "sayona", "sorte", "catatumbo", "silbon"];

interface ArtBank {
  arenas: HTMLImageElement[];
  runner: HTMLImageElement;
  enemies: Record<EnemyKind, HTMLImageElement>;
  props: Record<ObstacleKind, HTMLImageElement>;
  doorExtract: HTMLImageElement;
  doorNext: HTMLImageElement;
}

let cachedBank: ArtBank | null = null;

function img(name: string): HTMLImageElement {
  const el = new Image();
  el.src = `/art/${name}.webp`;
  return el;
}

function getArt(): ArtBank | null {
  if (typeof window === "undefined") return null;
  if (!cachedBank) {
    cachedBank = {
      arenas: ARENA_ART.map(img),
      runner: img("runner"),
      enemies: {
        rider: img("rider"),
        buhonero: img("enemy-buhonero"),
        sayona: img("ghost"),
        guardian: img("guardian"),
        wisp: img("enemy-anima"),
        sentry: img("sentry"),
        silbon: img("whistler"),
      },
      props: {
        crate: img("prop-arepera"),
        rock: img("prop-tepuy"),
        candle: img("prop-altar-sorte"),
        pylon: img("prop-palafito"),
      },
      doorExtract: img("prop-teleferico"),
      doorNext: img("prop-portal-vzla"),
    };
  }
  return cachedBank;
}

function ready(image: HTMLImageElement | undefined): image is HTMLImageElement {
  return Boolean(image && image.complete && image.naturalWidth > 0);
}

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

function drawRoomBackdrop(ctx: CanvasRenderingContext2D, run: Run, bank: ArtBank | null) {
  const room = rooms[run.room];
  const arenaImg = bank?.arenas[run.room];

  if (ready(arenaImg)) {
    ctx.drawImage(arenaImg, 0, 0, WIDTH, HEIGHT);
    // Soft darkening around the 76px outer wall perimeter so playable Isaac bounds & doors pop cleanly!
    ctx.fillStyle = "rgba(8, 7, 14, 0.56)";
    ctx.fillRect(0, 0, WIDTH, FLOOR_TOP);
    ctx.fillRect(0, FLOOR_BOTTOM, WIDTH, HEIGHT - FLOOR_BOTTOM);
    ctx.fillRect(0, FLOOR_TOP, FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
    ctx.fillRect(FLOOR_RIGHT, FLOOR_TOP, WIDTH - FLOOR_RIGHT, FLOOR_BOTTOM - FLOOR_TOP);
    // Slight readability glaze over playable floor
    ctx.fillStyle = "rgba(8, 7, 14, 0.16)";
    ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
  } else {
    ctx.fillStyle = room.wall;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = room.floor;
    ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
  }

  // Crisp Isaac playable room boundary border
  ctx.strokeStyle = room.wallTrim + "66";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(
    FLOOR_LEFT,
    FLOOR_TOP,
    FLOOR_RIGHT - FLOOR_LEFT,
    FLOOR_BOTTOM - FLOOR_TOP
  );

  // Subtle Venezuelan tricolor ribbon along very top edge
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 0, WIDTH / 3, 3);
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(WIDTH / 3, 0, WIDTH / 3, 3);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect((WIDTH / 3) * 2, 0, WIDTH / 3, 3);

  // Subtle floor instruction chalk-drawing on Room 0 (Mercado de Chacaíto)
  if (run.room === 0) {
    ctx.fillStyle = "rgba(255, 245, 220, 0.24)";
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      "WASD: MOVERSE   ·   FLECHAS / CLIC: DISPARAR   ·   SHIFT: ESQUIVAR",
      WIDTH / 2,
      FLOOR_BOTTOM - 16
    );
    ctx.textAlign = "start";
  }
}

function drawVenezuelanDoors(ctx: CanvasRenderingContext2D, run: Run, bank: ArtBank | null) {
  if (run.room === rooms.length - 1) return;
  const open = run.phase === "choice";
  const nextRoom = rooms[run.room + 1];

  const drawDoor = (
    cx: number,
    sprite: HTMLImageElement | undefined,
    accent: string,
    title: string,
    subtitle: string
  ) => {
    const dw = 96;
    const dh = 92;
    const dx = cx - dw / 2;
    const dy = 2;

    if (open) {
      // Glowing portal floor spill inviting player to walk through!
      const cone = ctx.createLinearGradient(cx, FLOOR_TOP - 8, cx, FLOOR_TOP + 62);
      cone.addColorStop(0, accent + "66");
      cone.addColorStop(1, accent + "00");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx - 32, FLOOR_TOP);
      ctx.lineTo(cx + 32, FLOOR_TOP);
      ctx.lineTo(cx + 56, FLOOR_TOP + 62);
      ctx.lineTo(cx - 56, FLOOR_TOP + 62);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    if (!open) {
      ctx.globalAlpha = 0.55;
      ctx.filter = "grayscale(70%) brightness(65%)";
    } else {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 16;
    }

    if (ready(sprite)) {
      ctx.drawImage(sprite, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = open ? accent + "44" : "#1e293b";
      drawRoundRect(ctx, cx - 40, 12, 80, 64, 10);
      ctx.fill();
      ctx.strokeStyle = open ? accent : "#64748b";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();

    if (!open) {
      // Iron lock bars while enemies are alive
      ctx.strokeStyle = "#94a3b8aa";
      ctx.lineWidth = 2.5;
      for (let bx = cx - 22; bx <= cx + 22; bx += 11) {
        ctx.beginPath();
        ctx.moveTo(bx, 24);
        ctx.lineTo(bx, FLOOR_TOP + 2);
        ctx.stroke();
      }
    }

    // Crisp sign badge below doorway arch
    const pillW = 122;
    ctx.fillStyle = "rgba(10, 9, 16, 0.86)";
    drawRoundRect(ctx, cx - pillW / 2, FLOOR_TOP - 2, pillW, 24, 5);
    ctx.fill();
    ctx.strokeStyle = open ? accent : "#475569";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "bold 9px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = open ? "#fffbeb" : "#94a3b8";
    ctx.fillText(title, cx, FLOOR_TOP + 9);
    ctx.font = "bold 8.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = open ? accent : "#64748b";
    ctx.fillText(subtitle, cx, FLOOR_TOP + 19);
    ctx.textAlign = "start";
  };

  drawDoor(
    EXTRACT_DOOR.x,
    bank?.doorExtract,
    "#4ade80",
    "TELEFÉRICO · EXTRAER",
    open ? `ASEGURAR ${run.score} PTS` : "BLOQUEADA"
  );
  drawDoor(
    NEXT_DOOR.x,
    bank?.doorNext,
    nextRoom ? nextRoom.color : "#fb7185",
    nextRoom ? `SEGUIR · ${nextRoom.multiplier}× PTS` : "FINAL",
    open && nextRoom ? nextRoom.region.toUpperCase() : "BLOQUEADA"
  );
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  bank: ArtBank | null,
  time: number
) {
  const cx = obs.x + obs.w / 2;
  const cy = obs.y + obs.h / 2;
  const sprite = bank?.props[obs.kind];

  // Soft ground shadow matching obstacle footprint
  ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
  ctx.beginPath();
  ctx.ellipse(cx, obs.y + obs.h - 2, obs.w * 0.56, obs.h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  if (ready(sprite)) {
    const drawW = obs.w * 1.42;
    const drawH = obs.h * 1.62;
    ctx.save();
    if (obs.kind === "candle") {
      // Subtle warm flickering candlelight aura on Montaña de Sorte!
      const glow = 34 + Math.sin(time * 9 + obs.x) * 4;
      const g = ctx.createRadialGradient(cx, cy - 10, 4, cx, cy - 10, glow);
      g.addColorStop(0, "rgba(250, 204, 21, 0.35)");
      g.addColorStop(1, "rgba(250, 204, 21, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy - 10, glow, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.kind === "pylon") {
      // Warm Maracaibo lantern glow + Catatumbo spark
      const glow = 30 + Math.sin(time * 11 + obs.y) * 4;
      const g = ctx.createRadialGradient(cx - 8, cy - 12, 4, cx - 8, cy - 12, glow);
      g.addColorStop(0, "rgba(251, 191, 36, 0.32)");
      g.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 12, glow, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.drawImage(sprite, cx - drawW / 2, obs.y + obs.h - drawH + 8, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle = "#334155";
    drawRoundRect(ctx, obs.x, obs.y, obs.w, obs.h, 8);
    ctx.fill();
  }
}

function drawRelicIcon(
  ctx: CanvasRenderingContext2D,
  id: RelicId,
  x: number,
  y: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#0e0b14";
  ctx.lineWidth = 2;

  switch (id) {
    case "arepa":
      // Arepa Reina Pepiada con relleno verde de aguacate!
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.arc(0, 1, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.ellipse(0, -1, 9, 4, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(-5, 3, 3, 2);
      ctx.fillRect(2, 4, 3, 2);
      break;
    case "catara":
      // Botella artesanal de Catara Amazónica con ají rojo
      ctx.fillStyle = "#9a3412";
      drawRoundRect(ctx, -6, -5, 12, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f97316";
      ctx.fillRect(-4, 1, 8, 7);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(-3, -11, 6, 6);
      ctx.strokeRect(-3, -11, 6, 6);
      break;
    case "guayoyo":
      // Pocillo de peltre venezolano blanco con borde azul y café negro
      ctx.fillStyle = "#f8fafc";
      drawRoundRect(ctx, -9, -6, 17, 15, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-9, -6);
      ctx.lineTo(8, -6);
      ctx.stroke();
      ctx.fillStyle = "#451a03";
      ctx.fillRect(-6, -3, 11, 4);
      break;
    case "catatumbo":
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(4, -13);
      ctx.lineTo(-7, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-4, 13);
      ctx.lineTo(7, -1);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "marialionza":
      // Orquídea Flor de Mayo + gema de Sorte
      ctx.fillStyle = "#c084fc";
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 6, 5.5, 3.5, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "roraima":
      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, -2);
      ctx.lineTo(6, 12);
      ctx.lineTo(-6, 12);
      ctx.lineTo(-10, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "perla":
      // Ostra caribeña abierta con Perla de Margarita
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.ellipse(0, 4, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ecfeff";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#67e8f9";
      ctx.beginPath();
      ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "cuatro":
      // Cuatro venezolano de madera con roseta
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.arc(0, 5, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.arc(0, 5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-2.2, -14, 4.4, 13);
      ctx.strokeRect(-2.2, -14, 4.4, 13);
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
    const bob = reducedMotion ? 0 : Math.sin(run.time * 4.5 + ped.x) * 4.5;

    // Sacred golden/regional light column
    const aura = ctx.createRadialGradient(ped.x, ped.y - 8, 4, ped.x, ped.y - 8, 54);
    aura.addColorStop(0, def.color + "70");
    aura.addColorStop(1, def.color + "00");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(ped.x, ped.y - 8, 54, 0, Math.PI * 2);
    ctx.fill();

    // Stone altar pedestal
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(ped.x, ped.y + 16, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#292524";
    drawRoundRect(ctx, ped.x - 20, ped.y, 40, 17, 5);
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#57534e";
    ctx.fillRect(ped.x - 15, ped.y + 3, 30, 5);

    drawRelicIcon(ctx, ped.relicId, ped.x, ped.y - 18 + bob, def.color);

    // Readable dark card label under pedestal
    ctx.fillStyle = "rgba(10, 9, 16, 0.85)";
    drawRoundRect(ctx, ped.x - 95, ped.y + 22, 190, 32, 6);
    ctx.fill();
    ctx.strokeStyle = def.color + "88";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "bold 10.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#fffbeb";
    ctx.fillText(def.name, ped.x, ped.y + 35);
    ctx.font = "9.5px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = def.color;
    ctx.fillText(`${def.region} · ${def.effect}`, ped.x, ped.y + 48);
    ctx.textAlign = "start";
  }
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  run: Run,
  bank: ArtBank | null,
  reducedMotion: boolean
) {
  const { x, y } = run.player;
  const speed = Math.hypot(run.playerVel.x, run.playerVel.y);
  const walking = speed > 22 && !reducedMotion;
  const bounce = walking ? Math.abs(Math.sin(run.stride * 2.2)) * -5.5 : 0;
  const squashX = walking ? 1 + Math.sin(run.stride * 4.4) * 0.06 : 1;
  const squashY = walking ? 1 - Math.sin(run.stride * 4.4) * 0.06 : 1;
  const tilt = reducedMotion
    ? 0
    : Math.max(-0.14, Math.min(0.14, run.playerVel.x * 0.00045));
  const flipX = run.aimDir.x < -0.15 ? -1 : 1;
  const runnerImg = bank?.runner;

  // Dash afterimage trail using the real illustrated Venezuelan runner!
  for (const t of run.dashTrail) {
    ctx.save();
    ctx.globalAlpha = t.alpha * 0.45;
    ctx.translate(t.x, t.y);
    if (ready(runnerImg)) {
      ctx.scale(flipX, 1);
      ctx.filter = "hue-rotate(120deg) brightness(150%)";
      ctx.drawImage(runnerImg, -38, -68, 76, 76);
    } else {
      ctx.fillStyle = "#5eead4";
      ctx.beginPath();
      ctx.ellipse(0, -14, 15, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);

  if (run.invulnerable > 0 && !reducedMotion && Math.floor(run.time * 20) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  // Perla de Margarita shield halo
  if (run.shield > 0) {
    ctx.strokeStyle = "rgba(103, 232, 249, 0.85)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -22, 32, 0, Math.PI * 2);
    ctx.stroke();
  }

  // María Lionza violet aura
  if (hasRelic(run, "marialionza")) {
    ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -22, 27, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow that squashes as runner hops!
  const shadowScale = 1 + bounce * 0.025;
  ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
  ctx.beginPath();
  ctx.ellipse(0, 8, 19 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Recoil kickback opposite to aimDir
  const rx = run.recoil > 0 ? -run.aimDir.x * 3.5 : 0;
  const ry = run.recoil > 0 ? -run.aimDir.y * 3.5 : 0;

  ctx.save();
  ctx.translate(rx, ry + bounce);
  ctx.rotate(tilt);
  ctx.scale(flipX * squashX, squashY);

  if (ready(runnerImg)) {
    const w = 78;
    ctx.drawImage(runnerImg, -w / 2, 10 - w, w, w);
  } else {
    ctx.fillStyle = "#14f195";
    ctx.beginPath();
    ctx.arc(0, -16, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Directional aim indicator + muzzle flash
  const tipX = run.aimDir.x * 24;
  const tipY = -20 + run.aimDir.y * 18;
  if (run.muzzleFlash > 0) {
    ctx.fillStyle = "rgba(125, 248, 203, 0.85)";
    ctx.beginPath();
    ctx.arc(tipX, tipY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Cristal del Roraima orbiting emerald-gold crystal
  if (hasRelic(run, "roraima")) {
    const orb = getOrbitalPos(run);
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.rotate(run.orbitalAngle * 1.6);
    ctx.shadowColor = "#34d399";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#34d399";
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  run: Run,
  enemy: Fighter,
  bank: ArtBank | null,
  reducedMotion: boolean
) {
  const { x, y } = enemy;
  const hit = enemy.hitFlash > 0;
  const isBoss = enemy.kind === "sayona" || enemy.kind === "silbon";
  const enragedSilbon = enemy.kind === "silbon" && enemy.hp <= enemy.maxHp / 2;
  const bounce = reducedMotion ? 0 : Math.abs(Math.sin(enemy.stride)) * -4.5;
  const squashX = reducedMotion ? 1 : 1 + Math.sin(enemy.stride * 2) * 0.05;
  const squashY = reducedMotion ? 1 : 1 - Math.sin(enemy.stride * 2) * 0.05;
  const flipX = run.player.x < enemy.x ? -1 : 1;
  const sprite = bank?.enemies[enemy.kind];

  // Ground shadow (Real La Sayona ALWAYS casts a crisp dark shadow; echoes have NONE!)
  ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
  ctx.beginPath();
  ctx.ellipse(
    x,
    y + 9,
    enemy.radius * (isBoss ? 1.15 : 1.05),
    enemy.radius * 0.44,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  if (hit && !reducedMotion) {
    ctx.translate(Math.sin(run.time * 115) * 4, -2);
  }

  if (enragedSilbon) {
    ctx.fillStyle = "rgba(255, 86, 48, 0.3)";
    ctx.beginPath();
    ctx.arc(0, -28, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  if (enemy.poison > 0) {
    ctx.strokeStyle = "#fb923c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -18, enemy.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  const size =
    enemy.kind === "silbon"
      ? 112
      : enemy.kind === "sayona"
        ? 98
        : enemy.kind === "guardian" || enemy.kind === "sentry"
          ? 84
          : 74;

  ctx.save();
  ctx.translate(0, bounce);
  ctx.scale(flipX * squashX, squashY);

  if (ready(sprite)) {
    if (hit) {
      ctx.filter = "brightness(240%) saturate(40%)";
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 16;
    } else if (enemy.windup > 0 || enragedSilbon) {
      ctx.shadowColor = enragedSilbon ? "#ff4d2e" : rooms[run.room].color;
      ctx.shadowBlur = 16;
    }
    ctx.drawImage(sprite, -size / 2, 12 - size, size, size);
  } else {
    ctx.fillStyle = hit ? "#ffffff" : rooms[run.room].color;
    ctx.beginPath();
    ctx.arc(0, -20, enemy.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Mini HP bar above damaged non-boss enemies
  if (!isBoss && enemy.hp < enemy.maxHp) {
    const bw = 38;
    ctx.fillStyle = "#0e0b14dd";
    ctx.fillRect(x - bw / 2, y - size + 6, bw, 5);
    ctx.fillStyle = rooms[run.room].color;
    ctx.fillRect(x - bw / 2, y - size + 6, bw * Math.max(0, enemy.hp / enemy.maxHp), 5);
  }
}

function drawInCanvasHud(ctx: CanvasRenderingContext2D, run: Run) {
  // Top-left: Isaac Hearts + Perla Shield + Score pill
  ctx.fillStyle = "rgba(10, 9, 16, 0.78)";
  drawRoundRect(ctx, 10, 10, 204, 52, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(250, 204, 21, 0.3)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const startX = 18;
  const startY = 18;
  for (let i = 0; i < run.maxHp; i++) {
    const hx = startX + i * 19;
    const filled = i < run.hp;
    ctx.fillStyle = filled ? "#f43f5e" : "#3f2e36";
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hx + 5, startY + 5, 4.3, 0, Math.PI * 2);
    ctx.arc(hx + 11, startY + 5, 4.3, 0, Math.PI * 2);
    ctx.moveTo(hx + 1, startY + 7);
    ctx.lineTo(hx + 8, startY + 14.5);
    ctx.lineTo(hx + 15, startY + 7);
    ctx.fill();
    ctx.stroke();
  }
  if (run.shield > 0) {
    const sx = startX + run.maxHp * 19 + 4;
    ctx.fillStyle = "#67e8f9";
    ctx.strokeStyle = "#0e0b14";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx + 6, startY + 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = "#fef08a";
  ctx.fillText(
    `${run.score.toLocaleString()} PTS · ${rooms[run.room].multiplier}×`,
    18,
    53
  );

  // Top-right: Isaac 5-State Mini-Map of Venezuela
  const mapX = WIDTH - 144;
  const mapY = 16;
  ctx.fillStyle = "rgba(10, 9, 16, 0.82)";
  drawRoundRect(ctx, mapX - 8, mapY - 6, 140, 48, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = "bold 8px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = "#fde68a";
  ctx.fillText("RUTA DE VENEZUELA", mapX, mapY + 6);

  for (let i = 0; i < rooms.length; i++) {
    const rx = mapX + i * 25;
    const ry = mapY + 13;
    const isCurrent = i === run.room;
    const isCleared = i < run.room || (isCurrent && run.phase !== "fight");
    ctx.fillStyle = isCurrent
      ? rooms[i].color
      : isCleared
        ? "#22c55e88"
        : "#1e293b";
    drawRoundRect(ctx, rx, ry, 20, 19, 3);
    ctx.fill();
    ctx.strokeStyle = isCurrent ? "#ffffff" : "#475569";
    ctx.lineWidth = isCurrent ? 1.8 : 1;
    ctx.stroke();
    ctx.font = "bold 8.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = isCurrent ? "#0e0b14" : "#cbd5e1";
    ctx.textAlign = "center";
    ctx.fillText(`${i + 1}`, rx + 10, ry + 13);
    ctx.textAlign = "start";
  }

  // Boss HP Bar for La Sayona (1) and El Silbón (4)
  if ((run.room === 1 || run.room === 4) && run.enemies.length > 0 && run.phase === "fight") {
    const boss = run.enemies[0];
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    const bw = 320;
    const bx = (WIDTH - bw) / 2;
    const by = HEIGHT - 54;
    const enraged = boss.kind === "silbon" && boss.hp <= boss.maxHp / 2;
    ctx.fillStyle = "rgba(10, 9, 16, 0.9)";
    drawRoundRect(ctx, bx - 10, by - 6, bw + 20, 36, 8);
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
        : `LA SAYONA · SOLO LA REAL PROYECTA SOMBRA (${boss.hp}/${boss.maxHp})`,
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
    const bw = 450;
    const bx = (WIDTH - bw) / 2;
    const by = FLOOR_TOP + 26;
    ctx.fillStyle = "rgba(10, 9, 16, 0.9)";
    drawRoundRect(ctx, bx, by, bw, 52, 9);
    ctx.fill();
    ctx.strokeStyle = run.banner.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = "900 15px Georgia, serif";
    ctx.fillStyle = "#fffbeb";
    ctx.fillText(run.banner.title, WIDTH / 2, by + 23);
    ctx.font = "bold 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = run.banner.color;
    ctx.fillText(run.banner.subtitle, WIDTH / 2, by + 40);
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
  const bank = getArt();
  ctx.save();

  if (!reducedMotion && (run.impact > 0 || run.hurtFlash > 0)) {
    const mag = run.hurtFlash > 0 ? 5.5 : 2.5;
    ctx.translate(
      Math.sin(run.time * 130) * mag,
      Math.cos(run.time * 105) * mag * 0.7
    );
  }

  // 1. Real Venezuelan illustrated arena + Isaac wall framing + Venezuelan doorway arches
  drawRoomBackdrop(ctx, run, bank);
  drawVenezuelanDoors(ctx, run, bank);

  // 2. Permanent combat decals
  for (const d of run.decals) {
    ctx.fillStyle = d.color;
    ctx.globalAlpha = d.alpha;
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, d.radius, d.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 3. Enemy attack telegraphs & Sayona shadowless illustrated echoes!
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
      const ghostSprite = bank?.enemies.sayona;
      for (const echo of echoes(enemy)) {
        // Deliberately NO ground shadow — players spot the real Sayona by her dark shadow!
        ctx.save();
        ctx.globalAlpha = 0.55;
        if (ready(ghostSprite)) {
          ctx.drawImage(ghostSprite, echo.x - 46, echo.y - 84, 92, 92);
        } else {
          ctx.fillStyle = "#e9d5ff";
          ctx.beginPath();
          ctx.arc(echo.x, echo.y - 20, 18, 0, Math.PI * 2);
          ctx.fill();
        }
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
      const wave = (1 - Math.min(1, enemy.windup)) * 62 + 18;
      ctx.strokeStyle = isAmbush ? "#facc15" : "#fb923c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y - 42, wave, 0, Math.PI * 2);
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

  // 5. Depth-sorted Obstacles, Pedestals, Player & Enemies so entities walk naturally behind/in front of Venezuelan props!
  type DepthEntry = { y: number; draw: () => void };
  const depthQueue: DepthEntry[] = [
    ...rooms[run.room].obstacles.map((obs) => ({
      y: obs.y + obs.h,
      draw: () => drawObstacle(ctx, obs, bank, run.time),
    })),
    ...run.pedestals.map((ped) => ({
      y: ped.y + 12,
      draw: () => drawPedestals(ctx, { ...run, pedestals: [ped] }, reducedMotion),
    })),
    { y: run.player.y + 8, draw: () => drawPlayer(ctx, run, bank, reducedMotion) },
    ...run.enemies.map((e) => ({
      y: e.y + 9,
      draw: () => drawEnemy(ctx, run, e, bank, reducedMotion),
    })),
  ];
  depthQueue.sort((a, b) => a.y - b.y);
  for (const item of depthQueue) item.draw();

  // 6. Player projectiles
  for (const shot of run.shots) {
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(shot.x, shot.y + 11, 5, 2.5, 0, 0, Math.PI * 2);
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

  // 7. Enemy projectiles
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

  // 8. Particles
  for (const p of run.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 9. Catatumbo sky lightning bolt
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

  // 10. Hurt border vignette
  if (run.hurtFlash > 0) {
    ctx.strokeStyle = `rgba(244, 63, 94, ${Math.min(0.65, run.hurtFlash * (reducedMotion ? 1.4 : 2.5))})`;
    ctx.lineWidth = 16;
    ctx.strokeRect(0, 0, WIDTH, HEIGHT);
  }

  // 11. In-canvas Isaac HUD
  drawInCanvasHud(ctx, run);

  ctx.restore();
}
