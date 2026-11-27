// Gobble Dash — tiny synthesized sound effects (WebAudio, no audio files).
// Every sound is built from oscillators at runtime; nothing is fetched.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freqStart, freqEnd, duration, type, volume, delay = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function noiseBurst(duration, volume, delay = 0) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * duration);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  // Quick rising chirp when the turkey jumps.
  jump() {
    tone(280, 620, 0.14, 'square', 0.08);
  },
  // Two-note pluck for a corn cob.
  corn() {
    tone(660, 660, 0.07, 'triangle', 0.12);
    tone(990, 990, 0.1, 'triangle', 0.12, 0.07);
  },
  // Bright arpeggio for a drumstick.
  drumstick() {
    tone(523, 523, 0.08, 'triangle', 0.12);
    tone(659, 659, 0.08, 'triangle', 0.12, 0.08);
    tone(784, 784, 0.14, 'triangle', 0.12, 0.16);
  },
  // Low thud + rustle when the turkey smacks an obstacle.
  hit() {
    tone(160, 55, 0.22, 'sawtooth', 0.16);
    noiseBurst(0.18, 0.14);
  },
  // The farmer's angry shout: a short descending buzz.
  shout() {
    tone(220, 110, 0.3, 'sawtooth', 0.1);
  },
  // A wobbly gobble: three fast descending warbles.
  gobble() {
    for (let i = 0; i < 3; i++) {
      tone(420 - i * 40, 180, 0.16, 'square', 0.09, i * 0.17);
      tone(520 - i * 40, 240, 0.12, 'square', 0.06, i * 0.17 + 0.06);
    }
  },
  // Sad slide-whistle down for getting caught.
  caught() {
    tone(500, 90, 0.7, 'triangle', 0.14);
  },
  // Little click for buttons.
  click() {
    tone(880, 880, 0.05, 'sine', 0.08);
  },
};
