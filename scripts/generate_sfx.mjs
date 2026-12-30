import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const OUT_DIR = path.resolve(process.cwd(), 'public', 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

function writeWav(filename, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  const norm = peak > 0.92 ? 0.92 / peak : 1.0;

  for (let i = 0; i < numSamples; i++) {
    const v = Math.max(-1, Math.min(1, samples[i] * norm));
    buffer.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
}

// Deterministic PRNG for repeatable rich noise synthesis
let seed = 1337;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
function white() {
  return rand() * 2 - 1;
}

function lowpass(input, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const a = dt / (rc + dt);
  const out = new Float32Array(input.length);
  out[0] = input[0];
  for (let i = 1; i < input.length; i++) {
    out[i] = out[i - 1] + a * (input[i] - out[i - 1]);
  }
  return out;
}

function highpass(input, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const a = rc / (rc + dt);
  const out = new Float32Array(input.length);
  out[0] = input[0];
  for (let i = 1; i < input.length; i++) {
    out[i] = a * (out[i - 1] + input[i] - input[i - 1]);
  }
  return out;
}

function makeCrossfadeLoop(samples, fadeSamples = 4410) {
  const n = samples.length - fadeSamples;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = samples[i];
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    out[i] = out[i] * t + samples[n + i] * (1 - t);
  }
  return out;
}

const manifestClips = [];

function saveClip(key, samples) {
  writeWav(`${key}.wav`, samples);
  manifestClips.push(key);
}

// 1. Seamless Rushing Flight Wind Loop (2.5s pink-filtered airy howl)
{
  const dur = 2.6;
  const raw = new Float32Array(Math.floor(SAMPLE_RATE * dur));
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < raw.length; i++) {
    const w = white();
    b0 = 0.997 * b0 + w * 0.029;
    b1 = 0.985 * b1 + w * 0.032;
    b2 = 0.950 * b2 + w * 0.048;
    const t = i / SAMPLE_RATE;
    const gust = 0.78 + 0.22 * Math.sin(2 * Math.PI * 1.2 * t);
    const whistle = Math.sin(2 * Math.PI * (340 + 45 * Math.sin(2 * Math.PI * 0.8 * t)) * t) * 0.06;
    raw[i] = ((b0 + b1 + b2) * 2.2 + whistle) * gust;
  }
  saveClip('flight_wind_loop', makeCrossfadeLoop(lowpass(raw, 1400), 6000));
}

// 2. Seamless Island Ambience Breeze Loop (3.5s)
{
  const dur = 3.6;
  const raw = new Float32Array(Math.floor(SAMPLE_RATE * dur));
  for (let i = 0; i < raw.length; i++) {
    const t = i / SAMPLE_RATE;
    const swell = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.35 * t);
    raw[i] = white() * 0.14 * swell;
  }
  saveClip('island_ambience_loop', makeCrossfadeLoop(lowpass(raw, 480), 8000));
}

// 3. Slingshot Release (punchy leather twang + air whoosh)
{
  const n = Math.floor(SAMPLE_RATE * 0.34);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 14);
    const freq = 125 + 290 * Math.exp(-t * 16) + 35 * Math.sin(2 * Math.PI * 45 * t);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const twang = (Math.sin(phase) * 0.65 + Math.sin(phase * 2) * 0.25) * env;
    const whooshEnv = Math.sin(Math.min(1, t / 0.22) * Math.PI);
    const whoosh = white() * 0.35 * whooshEnv;
    out[i] = twang + whoosh * 0.55;
  }
  saveClip('sling_release', lowpass(out, 2600));
}

// 4. Expressive Bird Launch Battle Cry
{
  const n = Math.floor(SAMPLE_RATE * 0.42);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.sin(Math.min(1, t / 0.04) * (Math.PI / 2)) * Math.exp(-Math.max(0, t - 0.08) * 6.5);
    const vib = Math.sin(2 * Math.PI * 38 * t) * 45;
    const freq = (t < 0.16 ? 560 + t * 2600 : 980 - (t - 0.16) * 1400) + vib;
    phase += (2 * Math.PI * Math.max(220, freq)) / SAMPLE_RATE;
    out[i] = (Math.sin(phase) * 0.65 + Math.sin(phase * 2) * 0.25 + Math.sin(phase * 3) * 0.1) * env;
  }
  saveClip('bird_launch_1', out);
}

// 5. Wood Hit & Wood Break (hollow plank knock + splinter bursts)
{
  const n = Math.floor(SAMPLE_RATE * 0.18);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 36);
    out[i] =
      (Math.sin(2 * Math.PI * 235 * t) * 0.55 +
        Math.sin(2 * Math.PI * 410 * t) * 0.3 +
        white() * 0.35 * Math.exp(-t * 55)) *
      env;
  }
  saveClip('wood_hit', lowpass(out, 2200));

  const nb = Math.floor(SAMPLE_RATE * 0.38);
  const brk = new Float32Array(nb);
  const cracks = [0, 0.045, 0.095, 0.16];
  for (let i = 0; i < nb; i++) {
    const t = i / SAMPLE_RATE;
    let sum = Math.sin(2 * Math.PI * 195 * t) * Math.exp(-t * 18) * 0.45;
    for (const c of cracks) {
      if (t >= c) {
        const dt = t - c;
        sum += (white() * 0.7 + Math.sin(2 * Math.PI * (340 + c * 900) * dt) * 0.4) * Math.exp(-dt * 48);
      }
    }
    brk[i] = sum;
  }
  saveClip('wood_break', lowpass(brk, 3200));
}

// 6. Glass Hit & Glass Shatter (crystalline tinkles & cascading shards)
{
  const n = Math.floor(SAMPLE_RATE * 0.22);
  const out = new Float32Array(n);
  const freqs = [1840, 2790, 4120];
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 24);
    let s = 0;
    for (const f of freqs) s += Math.sin(2 * Math.PI * f * t) * 0.33;
    out[i] = (s + white() * 0.25 * Math.exp(-t * 60)) * env;
  }
  saveClip('glass_hit', highpass(out, 900));

  const ns = Math.floor(SAMPLE_RATE * 0.55);
  const sh = new Float32Array(ns);
  const shards = Array.from({ length: 14 }, (_, idx) => ({
    t0: idx * 0.026 + rand() * 0.015,
    f: 1600 + rand() * 4400,
    amp: 0.45 + rand() * 0.55,
  }));
  for (let i = 0; i < ns; i++) {
    const t = i / SAMPLE_RATE;
    let s = white() * 0.45 * Math.exp(-t * 22);
    for (const p of shards) {
      if (t >= p.t0) {
        const dt = t - p.t0;
        s += Math.sin(2 * Math.PI * p.f * dt) * Math.exp(-dt * 32) * p.amp * 0.32;
      }
    }
    sh[i] = s;
  }
  saveClip('glass_shatter', highpass(sh, 1100));
}

// 7. Stone Hit & Stone Break (heavy sub-bass thud + rock crumble)
{
  const n = Math.floor(SAMPLE_RATE * 0.24);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const thud = Math.sin(2 * Math.PI * (88 * Math.exp(-t * 9) + 34) * t) * Math.exp(-t * 16);
    const grit = white() * 0.45 * Math.exp(-t * 28);
    out[i] = thud * 0.8 + grit * 0.4;
  }
  saveClip('stone_hit', lowpass(out, 850));

  const nb = Math.floor(SAMPLE_RATE * 0.52);
  const brk = new Float32Array(nb);
  for (let i = 0; i < nb; i++) {
    const t = i / SAMPLE_RATE;
    const boom = Math.sin(2 * Math.PI * (75 * Math.exp(-t * 6) + 28) * t) * Math.exp(-t * 8.5);
    const rubble = white() * Math.exp(-t * 7.5) * (0.65 + 0.35 * Math.sin(2 * Math.PI * 22 * t));
    brk[i] = boom * 0.7 + rubble * 0.6;
  }
  saveClip('stone_break', lowpass(brk, 1200));
}

// 8. TNT / Bomb Explosion (massive sub punch + crackle tail)
{
  const n = Math.floor(SAMPLE_RATE * 0.95);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const sub = Math.sin(2 * Math.PI * (110 * Math.exp(-t * 7) + 28) * t) * Math.exp(-t * 4.5);
    const blast = white() * Math.exp(-t * 4.8);
    const punch = t < 0.03 ? (1 - t / 0.03) * white() : 0;
    out[i] = sub * 0.85 + blast * 0.7 + punch * 0.6;
  }
  saveClip('tnt_explode', lowpass(out, 1400));
  saveClip('power_bomb', lowpass(out, 1300));
}

// 9. Pig Oink, Pig Hit & Cartoon Pig Pop
{
  // Oink
  const no = Math.floor(SAMPLE_RATE * 0.24);
  const oink = new Float32Array(no);
  let ph = 0;
  for (let i = 0; i < no; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.sin(Math.min(1, t / 0.24) * Math.PI);
    const f = 145 + 115 * Math.sin((t / 0.24) * Math.PI);
    ph += (2 * Math.PI * f) / SAMPLE_RATE;
    oink[i] = (Math.sin(ph) * 0.6 + Math.sin(ph * 2.1) * 0.35 + Math.sin(ph * 3) * 0.15) * env;
  }
  saveClip('pig_oink', lowpass(oink, 1200));

  // Hit grunt
  const nh = Math.floor(SAMPLE_RATE * 0.22);
  const hit = new Float32Array(nh);
  let ph2 = 0;
  for (let i = 0; i < nh; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 10);
    ph2 += (2 * Math.PI * (240 - t * 420)) / SAMPLE_RATE;
    hit[i] = (Math.sin(ph2) * 0.7 + Math.sin(ph2 * 2) * 0.3) * env;
  }
  saveClip('pig_hit', lowpass(hit, 1500));

  // Cartoon Pop + bright reward chime
  const np = Math.floor(SAMPLE_RATE * 0.28);
  const pop = new Float32Array(np);
  let ph3 = 0;
  for (let i = 0; i < np; i++) {
    const t = i / SAMPLE_RATE;
    const popFreq = 220 + t * 4200;
    ph3 += (2 * Math.PI * popFreq) / SAMPLE_RATE;
    const bubble = Math.sin(ph3) * Math.exp(-t * 28);
    const puff = white() * 0.3 * Math.exp(-t * 34);
    const ding = t > 0.04 ? Math.sin(2 * Math.PI * 1046.5 * (t - 0.04)) * Math.exp(-(t - 0.04) * 14) * 0.35 : 0;
    pop[i] = bubble * 0.8 + puff + ding;
  }
  saveClip('pig_pop', pop);
}

// 10. Signature Bird Powers (Sonic, Dash, Split, Egg, Vortex, Spring Bounce)
{
  // Sonic Push
  const ns = Math.floor(SAMPLE_RATE * 0.42);
  const sonic = new Float32Array(ns);
  let ph = 0;
  for (let i = 0; i < ns; i++) {
    const t = i / SAMPLE_RATE;
    const f = 220 * Math.exp(-t * 4.5) + 42;
    ph += (2 * Math.PI * f) / SAMPLE_RATE;
    sonic[i] = (Math.sin(ph) * 0.75 + Math.sin(ph * 3) * 0.2) * Math.exp(-t * 6.5);
  }
  saveClip('power_sonic', sonic);

  // Yellow Supersonic Dash
  const nd = Math.floor(SAMPLE_RATE * 0.35);
  const dash = new Float32Array(nd);
  let phd = 0;
  for (let i = 0; i < nd; i++) {
    const t = i / SAMPLE_RATE;
    phd += (2 * Math.PI * (340 + t * 2400)) / SAMPLE_RATE;
    dash[i] = (Math.sin(phd) * 0.45 + white() * 0.55) * Math.sin(Math.min(1, t / 0.35) * Math.PI);
  }
  saveClip('power_dash', dash);

  // Blue Triple Split
  const nsp = Math.floor(SAMPLE_RATE * 0.28);
  const split = new Float32Array(nsp);
  for (let i = 0; i < nsp; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;
    for (const [offset, base] of [[0, 620], [0.055, 810], [0.11, 1020]]) {
      if (t >= offset) {
        const dt = t - offset;
        s += Math.sin(2 * Math.PI * (base + dt * 1600) * dt) * Math.exp(-dt * 26) * 0.55;
      }
    }
    split[i] = s;
  }
  saveClip('power_split', split);

  // White Egg Drop Whistle
  const ne = Math.floor(SAMPLE_RATE * 0.4);
  const egg = new Float32Array(ne);
  let phe = 0;
  for (let i = 0; i < ne; i++) {
    const t = i / SAMPLE_RATE;
    phe += (2 * Math.PI * (1150 * Math.exp(-t * 3.8) + 220)) / SAMPLE_RATE;
    egg[i] = Math.sin(phe) * Math.exp(-t * 5.5) * 0.7;
  }
  saveClip('power_egg', egg);

  // Purple Gravity Vortex Hum
  const nv = Math.floor(SAMPLE_RATE * 1.35);
  const vtx = new Float32Array(nv);
  let phv = 0;
  for (let i = 0; i < nv; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.sin((t / 1.35) * Math.PI);
    const f = 95 + 240 * (t / 1.35) + 25 * Math.sin(2 * Math.PI * 14 * t);
    phv += (2 * Math.PI * f) / SAMPLE_RATE;
    vtx[i] = (Math.sin(phv) * 0.65 + Math.sin(phv * 1.5) * 0.3 + white() * 0.12) * env;
  }
  saveClip('power_vortex', lowpass(vtx, 1800));

  // Spring Pad Boing!
  const nbo = Math.floor(SAMPLE_RATE * 0.45);
  const boing = new Float32Array(nbo);
  let phb = 0;
  for (let i = 0; i < nbo; i++) {
    const t = i / SAMPLE_RATE;
    const wobble = Math.sin(2 * Math.PI * 18 * t) * 75 * Math.exp(-t * 5);
    const f = 190 + 260 * Math.min(1, t * 4) + wobble;
    phb += (2 * Math.PI * f) / SAMPLE_RATE;
    boing[i] = Math.sin(phb) * Math.exp(-t * 5.2);
  }
  saveClip('spring_boing', boing);
}

// 11. Victory Fanfare
{
  const n = Math.floor(SAMPLE_RATE * 1.15);
  const win = new Float32Array(n);
  const notes = [
    [0.0, 523.25],
    [0.12, 659.25],
    [0.24, 783.99],
    [0.38, 1046.5],
  ];
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;
    for (const [t0, f] of notes) {
      if (t >= t0) {
        const dt = t - t0;
        const env = Math.exp(-dt * 4.5);
        s += (Math.sin(2 * Math.PI * f * dt) * 0.5 + Math.sin(2 * Math.PI * f * 2 * dt) * 0.15) * env;
      }
    }
    win[i] = s * 0.6;
  }
  saveClip('level_win', win);
}

fs.writeFileSync(
  path.join(OUT_DIR, 'manifest.json'),
  JSON.stringify({ clips: manifestClips }, null, 2) + '\n',
);
console.log(`Generated ${manifestClips.length} real WAV audio clips in public/audio/`);
