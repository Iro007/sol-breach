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

export function playSfx(name: SfxName, enabled: boolean): void {
  if (!enabled) return;
  try {
    switch (name) {
      case "whistle":
        playTone(1270, 0.24, "sine", 0.04);
        playTone(1640, 0.27, "sine", 0.035, 0.23);
        break;
      case "move":
        playTone(320, 0.05, "triangle", 0.035);
        break;
      case "hit":
        playTone(180, 0.08, "sawtooth", 0.06);
        playTone(110, 0.1, "square", 0.05, 0.04);
        break;
      case "shield":
        playTone(440, 0.08, "sine", 0.05);
        playTone(660, 0.12, "sine", 0.05, 0.06);
        break;
      case "scan":
        playTone(580, 0.06, "sine", 0.04);
        playTone(880, 0.1, "sine", 0.04, 0.06);
        break;
      case "vault":
        playTone(523, 0.08, "triangle", 0.06);
        playTone(784, 0.14, "triangle", 0.06, 0.07);
        break;
      case "rug":
        playTone(95, 0.18, "sawtooth", 0.08);
        playTone(65, 0.24, "square", 0.07, 0.08);
        break;
      case "clear":
        playTone(440, 0.09, "triangle", 0.06);
        playTone(554, 0.09, "triangle", 0.06, 0.08);
        playTone(659, 0.18, "triangle", 0.07, 0.16);
        break;
      case "extract":
        playTone(523, 0.09, "triangle", 0.06);
        playTone(659, 0.09, "triangle", 0.06, 0.08);
        playTone(784, 0.1, "triangle", 0.06, 0.16);
        playTone(1046, 0.25, "triangle", 0.07, 0.24);
        break;
      case "dead":
        playTone(220, 0.14, "sawtooth", 0.06);
        playTone(146, 0.22, "sawtooth", 0.06, 0.12);
        break;
    }
  } catch {
    // Ignore Web Audio errors in headless/restricted environments
  }
}
