type SfxName =
  | "move"
  | "hit"
  | "shield"
  | "scan"
  | "vault"
  | "rug"
  | "clear"
  | "extract"
  | "whistle"
  | "whistle_near"
  | "pickup"
  | "door"
  | "shoot"
  | "dash"
  | "dead";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "square",
  gainValue = 0.05,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration);
}

export function playSfx(name: SfxName, enabled: boolean, volume = 1): void {
  const level = Math.min(1, Math.max(0, volume));
  if (!enabled || level <= 0) return;
  const tone = (
    freq: number,
    duration: number,
    type: OscillatorType = "square",
    gainValue = 0.05,
    delay = 0
  ) => playTone(freq, duration, type, gainValue * level, delay);
  try {
    switch (name) {
      case "whistle":
        // Silbido lejano (suave y agudo -> ¡está cerca!)
        tone(1280, 0.28, "sine", 0.032);
        tone(1720, 0.34, "sine", 0.028, 0.24);
        break;
      case "whistle_near":
        // Silbido fuerte/grave (suena cerca -> ataca a distancia)
        tone(680, 0.22, "triangle", 0.065);
        tone(940, 0.28, "triangle", 0.06, 0.2);
        break;
      case "shoot":
        tone(520, 0.045, "triangle", 0.025);
        tone(340, 0.04, "sine", 0.018, 0.02);
        break;
      case "dash":
        tone(220, 0.07, "sine", 0.035);
        tone(420, 0.07, "triangle", 0.028, 0.03);
        break;
      case "pickup":
        tone(523, 0.08, "triangle", 0.055);
        tone(659, 0.08, "triangle", 0.055, 0.07);
        tone(784, 0.09, "triangle", 0.055, 0.14);
        tone(1046, 0.22, "triangle", 0.065, 0.22);
        break;
      case "door":
        tone(110, 0.14, "sawtooth", 0.055);
        tone(165, 0.16, "triangle", 0.05, 0.09);
        break;
      case "move":
        tone(320, 0.05, "triangle", 0.035);
        break;
      case "hit":
        tone(180, 0.08, "sawtooth", 0.06);
        tone(110, 0.1, "square", 0.05, 0.04);
        break;
      case "shield":
        tone(440, 0.08, "sine", 0.05);
        tone(660, 0.12, "sine", 0.05, 0.06);
        break;
      case "scan":
        tone(580, 0.06, "sine", 0.04);
        tone(880, 0.1, "sine", 0.04, 0.06);
        break;
      case "vault":
        tone(523, 0.08, "triangle", 0.06);
        tone(784, 0.14, "triangle", 0.06, 0.07);
        break;
      case "rug":
        tone(95, 0.18, "sawtooth", 0.08);
        tone(65, 0.24, "square", 0.07, 0.08);
        break;
      case "clear":
        tone(440, 0.09, "triangle", 0.06);
        tone(554, 0.09, "triangle", 0.06, 0.08);
        tone(659, 0.18, "triangle", 0.07, 0.16);
        break;
      case "extract":
        tone(523, 0.09, "triangle", 0.06);
        tone(659, 0.09, "triangle", 0.06, 0.08);
        tone(784, 0.1, "triangle", 0.06, 0.16);
        tone(1046, 0.25, "triangle", 0.07, 0.24);
        break;
      case "dead":
        tone(220, 0.14, "sawtooth", 0.06);
        tone(146, 0.22, "sawtooth", 0.06, 0.12);
        break;
    }
  } catch {
    // Ignore Web Audio errors in headless/restricted environments
  }
}
