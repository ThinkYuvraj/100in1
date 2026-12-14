export type SoundEffect =
  | 'click'
  | 'move'
  | 'score'
  | 'win'
  | 'lose'
  | 'flip'
  | 'shoot'
  | 'hit'
  | 'tone1'
  | 'tone2'
  | 'tone3'
  | 'tone4';

let audioCtx: AudioContext | null = null;
let muted = false;

try {
  muted = localStorage.getItem('centurion100_muted') === '1';
} catch {
  muted = false;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  return muted;
}

export function setSoundMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem('centurion100_muted', next ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function playTone(freq: number, duration = 0.09, type: OscillatorType = 'sine', gainLevel = 0.08): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // ignore audio errors
  }
}

export function playSound(effect: SoundEffect): void {
  if (muted) return;
  switch (effect) {
    case 'click':
      playTone(520, 0.045, 'triangle', 0.05);
      break;
    case 'move':
      playTone(340, 0.05, 'sine', 0.04);
      break;
    case 'flip':
      playTone(620, 0.06, 'sine', 0.05);
      break;
    case 'shoot':
      playTone(760, 0.07, 'square', 0.035);
      break;
    case 'hit':
      playTone(180, 0.11, 'sawtooth', 0.06);
      break;
    case 'score':
      playTone(587.33, 0.08, 'triangle', 0.07);
      setTimeout(() => playTone(880, 0.12, 'triangle', 0.07), 60);
      break;
    case 'win':
      playTone(523.25, 0.1, 'triangle', 0.08);
      setTimeout(() => playTone(659.25, 0.1, 'triangle', 0.08), 85);
      setTimeout(() => playTone(783.99, 0.12, 'triangle', 0.08), 170);
      setTimeout(() => playTone(1046.5, 0.22, 'triangle', 0.09), 260);
      break;
    case 'lose':
      playTone(320, 0.12, 'sawtooth', 0.06);
      setTimeout(() => playTone(210, 0.24, 'sawtooth', 0.07), 110);
      break;
    case 'tone1':
      playTone(329.63, 0.24, 'sine', 0.1);
      break;
    case 'tone2':
      playTone(440, 0.24, 'sine', 0.1);
      break;
    case 'tone3':
      playTone(554.37, 0.24, 'sine', 0.1);
      break;
    case 'tone4':
      playTone(659.25, 0.24, 'sine', 0.1);
      break;
  }
}
