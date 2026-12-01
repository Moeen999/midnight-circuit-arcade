// Generates all game SFX as small 16-bit mono WAVs (assets/sfx/*.wav).
// Pure Node, no dependencies. Run: node scripts/generate-sfx.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SR = 44100;
const OUT = join(process.cwd(), 'assets', 'sfx');
mkdirSync(OUT, { recursive: true });

function wav(name, samples) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE((v * 32767) | 0, 44 + i * 2);
  }
  writeFileSync(join(OUT, `${name}.wav`), buf);
}

const sec = (ms) => Math.floor((SR * ms) / 1000);

function tone({ freq, ms, type = 'sine', gain = 0.8, decay = 6, sweep = 0, delay = 0, dur }) {
  const len = sec(dur ?? ms);
  const out = new Float32Array(len);
  const start = sec(delay);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = Math.max(20, freq + sweep * t);
    phase += (2 * Math.PI * f) / SR;
    const env = Math.exp(-decay * (i / len)) * gain * (i < start ? 0 : 1);
    if (i < start) continue;
    let v;
    switch (type) {
      case 'square': v = Math.sin(phase) >= 0 ? 1 : -1; break;
      case 'saw': v = 2 * (((phase / (2 * Math.PI)) % 1) - 0.5); break;
      case 'tri': v = 2 * Math.abs(2 * (((phase / (2 * Math.PI)) % 1) - 0.5)) - 1; break;
      default: v = Math.sin(phase);
    }
    out[i] = v * env;
  }
  return out;
}

function noise({ ms, gain = 0.5, decay = 10, lp = 0.5, delay = 0 }) {
  const len = sec(ms);
  const out = new Float32Array(len);
  const start = sec(delay);
  let last = 0;
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed / 0x3fffffff) - 1;
  };
  for (let i = 0; i < len; i++) {
    if (i < start) continue;
    const env = Math.exp(-decay * ((i - start) / len)) * gain;
    last = last + lp * (rnd() - last);
    out[i] = last * env;
  }
  return out;
}

function mix(...parts) {
  const len = Math.max(...parts.map((p) => p.length));
  const out = new Float32Array(len);
  for (const p of parts) for (let i = 0; i < p.length; i++) out[i] += p[i];
  return out;
}

// --- Effects ---------------------------------------------------------------
wav('brick', tone({ freq: 520, ms: 70, type: 'square', gain: 0.5, decay: 9 }));
wav('brick_break', mix(noise({ ms: 110, gain: 0.5, decay: 8, lp: 0.35 }), tone({ freq: 640, ms: 90, type: 'square', gain: 0.4, decay: 10, sweep: -320 })));
wav('paddle', mix(tone({ freq: 230, ms: 70, gain: 0.55, decay: 9 }), tone({ freq: 345, ms: 60, gain: 0.3, decay: 10, delay: 0.02 })));
wav('wall', tone({ freq: 190, ms: 50, gain: 0.35, decay: 12 }));
wav('powerup', mix(
  tone({ freq: 660, ms: 90, type: 'square', gain: 0.35, decay: 4 }),
  tone({ freq: 880, ms: 90, type: 'square', gain: 0.35, decay: 4, delay: 0.07 }),
  tone({ freq: 1320, ms: 140, type: 'square', gain: 0.35, decay: 4, delay: 0.14 }),
));
wav('multiball', mix(
  tone({ freq: 440, ms: 80, type: 'tri', gain: 0.4, decay: 5 }),
  tone({ freq: 587, ms: 80, type: 'tri', gain: 0.4, decay: 5, delay: 0.06 }),
  tone({ freq: 880, ms: 160, type: 'tri', gain: 0.4, decay: 4, delay: 0.12 }),
));
wav('extra_life', mix(
  tone({ freq: 523, ms: 110, gain: 0.4, decay: 4 }),
  tone({ freq: 659, ms: 110, gain: 0.4, decay: 4, delay: 0.09 }),
  tone({ freq: 784, ms: 110, gain: 0.4, decay: 4, delay: 0.18 }),
  tone({ freq: 1046, ms: 200, gain: 0.4, decay: 3, delay: 0.27 }),
));
wav('ball_lost', mix(tone({ freq: 320, ms: 220, type: 'saw', gain: 0.35, decay: 5, sweep: -170 }), noise({ ms: 160, gain: 0.12, decay: 7, lp: 0.2 })));
wav('lose_life', mix(
  tone({ freq: 160, ms: 140, type: 'square', gain: 0.4, decay: 5 }),
  tone({ freq: 120, ms: 220, type: 'square', gain: 0.4, decay: 4, delay: 0.16 }),
));
wav('level_complete', mix(
  tone({ freq: 523, ms: 130, type: 'square', gain: 0.3, decay: 3.2 }),
  tone({ freq: 659, ms: 130, type: 'square', gain: 0.3, decay: 3.2, delay: 0.11 }),
  tone({ freq: 784, ms: 130, type: 'square', gain: 0.3, decay: 3.2, delay: 0.22 }),
  tone({ freq: 1046, ms: 260, type: 'square', gain: 0.32, decay: 2.6, delay: 0.33 }),
  tone({ freq: 1318, ms: 420, type: 'tri', gain: 0.3, decay: 2, delay: 0.44 }),
));
wav('game_over', mix(
  tone({ freq: 392, ms: 200, type: 'tri', gain: 0.4, decay: 3 }),
  tone({ freq: 311, ms: 200, type: 'tri', gain: 0.4, decay: 3, delay: 0.2 }),
  tone({ freq: 233, ms: 200, type: 'tri', gain: 0.4, decay: 3, delay: 0.4 }),
  tone({ freq: 174, ms: 520, type: 'tri', gain: 0.42, decay: 1.8, delay: 0.6 }),
));
wav('launch', mix(noise({ ms: 90, gain: 0.28, decay: 6, lp: 0.6 }), tone({ freq: 260, ms: 110, gain: 0.35, decay: 6, sweep: 480 })));
wav('click', tone({ freq: 900, ms: 26, type: 'square', gain: 0.28, decay: 14 }));
wav('star', mix(tone({ freq: 1200, ms: 90, gain: 0.35, decay: 6, sweep: 500 }), tone({ freq: 1800, ms: 70, gain: 0.25, decay: 7, delay: 0.05 })));
console.log('SFX written to assets/sfx');
