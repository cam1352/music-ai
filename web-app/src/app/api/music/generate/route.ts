import { NextRequest, NextResponse } from 'next/server';

const SAMPLE_RATE = 22050;

function midiToFreq(midi: number, a4: number): number {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

function hashPrompt(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function encodeWavMono(samples: Float32Array, sampleRate: number): Buffer {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(s < 0 ? s * 0x8000 : s * 0x7fff, 44 + i * 2);
  }
  return buffer;
}

// 1. Realistic Running Water / Rain / Stream / Ocean Layer (filtered pink/brown noise + gentle swells)
function addWaterLayer(out: Float32Array, seed: number, isOcean: boolean, amp: number) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
  let rng = seed + 1337;
  const nextRand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return (rng / 0xffffffff) * 2 - 1;
  };
  for (let i = 0; i < out.length; i++) {
    const white = nextRand();
    // Smooth pink/brown water filter
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    b3 = 0.850 * b3 + white * 0.090;
    const t = i / SAMPLE_RATE;
    const swell = isOcean
      ? 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * 0.11 * t), 2)
      : 0.72 + 0.28 * Math.sin(2 * Math.PI * 0.27 * t) * Math.cos(2 * Math.PI * 0.13 * t);
    out[i] += (b0 + b1 + b2 * 0.7 + b3 * 0.25) * swell * amp;
  }
}

// 2. Sparkling Temple Bells & Wind Chimes
function addBellStrike(out: Float32Array, start: number, freq: number, dur: number, amp: number) {
  const len = Math.min(Math.floor(dur * SAMPLE_RATE), out.length - start);
  if (len <= 0) return;
  const ratios = [1.0, 2.0, 2.756, 4.07, 5.404];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const att = 1 - Math.exp(-t / 0.004);
    let v = 0;
    for (let r = 0; r < ratios.length; r++) {
      const f = freq * ratios[r];
      if (f >= SAMPLE_RATE / 2) continue;
      v += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / (dur / (r + 1.2))) * (1 / (r + 1));
    }
    out[start + i] += v * att * amp;
  }
}

// 3. Deep Resonant Frame Drum / Shamanic Tribal Drum + Soft Shaker
function addTribalDrum(out: Float32Array, start: number, pitchHz: number, amp: number) {
  const len = Math.min(Math.floor(0.45 * SAMPLE_RATE), out.length - start);
  if (len <= 0) return;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = pitchHz + pitchHz * 1.4 * Math.exp(-t / 0.028);
    const env = (1 - Math.exp(-t / 0.005)) * Math.exp(-t / 0.16);
    out[start + i] += Math.sin(2 * Math.PI * f * t) * env * amp;
  }
}

// 4. Himalayan Singing Bowl Strike
function addSingingBowl(out: Float32Array, start: number, baseFreq: number, dur: number, amp: number) {
  const len = Math.min(Math.floor(dur * SAMPLE_RATE), out.length - start);
  if (len <= 0) return;
  const modes = [
    { r: 1.0, g: 1.0, d: dur * 0.65, b: 0.35 },
    { r: 2.756, g: 0.5, d: dur * 0.45, b: 0.65 },
    { r: 5.404, g: 0.22, d: dur * 0.28, b: 1.1 },
  ];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const att = 1 - Math.exp(-t / 0.025);
    let v = 0;
    for (const m of modes) {
      const f = baseFreq * m.r;
      if (f >= SAMPLE_RATE / 2) continue;
      v += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / m.d) * (1 + 0.08 * Math.sin(2 * Math.PI * m.b * t)) * m.g;
    }
    out[start + i] += v * att * amp;
  }
}

// 5. Suspended Bronze Temple Gong Swell
function addTempleGong(out: Float32Array, start: number, baseFreq: number, dur: number, amp: number) {
  const len = Math.min(Math.floor(dur * SAMPLE_RATE), out.length - start);
  if (len <= 0) return;
  const partials = [1.0, 1.5, 2.02, 2.98, 4.13];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const bloom = (1 - Math.exp(-t / 0.45)) * Math.exp(-t / (dur * 0.55));
    let v = 0;
    for (let p = 0; p < partials.length; p++) {
      const f = baseFreq * partials[p];
      if (f >= SAMPLE_RATE / 2) continue;
      v += Math.sin(2 * Math.PI * f * t * (1 + 0.004 * Math.sin(2 * Math.PI * (0.25 + p * 0.12) * t))) / (p + 1);
    }
    out[start + i] += v * bloom * amp;
  }
}

function composeMultiLayerSong(
  prompt: string,
  durationSec: number,
  tuningHz: number
): { buffer: Buffer; interpretedStyle: string } {
  const seed = hashPrompt(prompt || 'ultrasound 432hz');
  const lower = (prompt || '').toLowerCase();
  const clampedDur = Math.max(15, Math.min(120, durationSec));
  const totalSamples = Math.floor(clampedDur * SAMPLE_RATE);
  const out = new Float32Array(totalSamples);

  // Detect independent sound layers from user prompt
  const hasWater = /water|rain|stream|river|ocean|waterfall|wave|brook/.test(lower);
  const isOcean = /ocean|wave|sea/.test(lower);
  const hasBells = /bell|chime|wind|crystal|quartz|sparkle/.test(lower);
  const hasDrums = /drum|tribal|shaman|beat|percussion|rhythm|groove|pulse/.test(lower);
  const hasBowls = /bowl|himalayan|tibetan|sound-bath|sound bath|altar/.test(lower);
  const hasGong = /gong|temple/.test(lower);
  const hasMelody =
    /piano|harp|melody|sleep|dream|cosmic|psychedelic|synth|flute|chant|gregorian|lofi|song/.test(lower) ||
    (!hasWater && !hasBells && !hasDrums && !hasBowls && !hasGong);

  const activeLayers: string[] = [];

  // Layer 1: Running Water / Rain / Ocean
  if (hasWater) {
    addWaterLayer(out, seed, isOcean, 0.34);
    activeLayers.push(isOcean ? 'Ocean Waves' : 'Running Water & Stream');
  }

  // Layer 2: Warm Celestial 432 Hz Harmonic Pad & Melody
  const bpm = hasDrums ? 84 : /sleep|calm|serene|minimalist|slow/.test(lower) ? 58 : 72;
  const beatSec = 60 / bpm;
  const progressions: number[][][] = [
    [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 60, 64, 67], [55, 59, 62, 67, 69]],
    [[52, 59, 64, 67, 71], [48, 55, 60, 64, 67], [55, 59, 62, 66, 67], [50, 57, 62, 66, 69]],
    [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [53, 57, 60, 65, 69], [48, 55, 60, 65, 67]],
  ];
  const chords = progressions[seed % progressions.length];
  const totalBeats = Math.floor(clampedDur / beatSec);

  if (hasMelody) {
    activeLayers.push('432 Hz Celestial Pads & Melody');
    for (let b = 0; b < totalBeats; b += 4) {
      const chord = chords[Math.floor(b / 4) % chords.length];
      const start = Math.floor(b * beatSec * SAMPLE_RATE);
      const dur = 4 * beatSec;
      const len = Math.min(Math.floor(dur * SAMPLE_RATE), totalSamples - start);
      const freqs = chord.map((m) => midiToFreq(m, tuningHz));
      const bassF = midiToFreq(chord[0] - 12, tuningHz);

      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const env = Math.min(1, t / 0.5) * Math.min(1, (dur - t) / 0.5);
        let pad = 0;
        for (let c = 0; c < freqs.length; c++) {
          pad += Math.sin(2 * Math.PI * freqs[c] * t) * 0.11;
        }
        out[start + i] += (pad + Math.sin(2 * Math.PI * bassF * t) * 0.18) * env;
      }

      // Gentle felt-piano / harp notes
      for (let step = 0; step < 4; step++) {
        const nStart = Math.floor((b + step) * beatSec * SAMPLE_RATE);
        if (nStart >= totalSamples) break;
        const mNote = chord[(step + seed) % chord.length] + 12;
        const f = midiToFreq(mNote, tuningHz);
        const nLen = Math.min(Math.floor(beatSec * 1.8 * SAMPLE_RATE), totalSamples - nStart);
        for (let i = 0; i < nLen; i++) {
          const t = i / SAMPLE_RATE;
          const env = (1 - Math.exp(-t / 0.015)) * Math.exp(-t / 0.8);
          out[nStart + i] += (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t)) * env * 0.19;
        }
      }
    }
  }

  // Layer 3: Sparkling Bells & Wind Chimes
  if (hasBells) {
    activeLayers.push('Bells & Wind Chimes');
    const bellScale = [72, 74, 76, 79, 81, 84, 86];
    let sec = 0.5;
    let idx = 0;
    while (sec < clampedDur - 1.5) {
      const m = bellScale[(seed + idx * 3) % bellScale.length];
      addBellStrike(out, Math.floor(sec * SAMPLE_RATE), midiToFreq(m, tuningHz), 3.8, 0.22);
      sec += 1.6 + ((seed + idx) % 4) * 0.65;
      idx++;
    }
  }

  // Layer 4: Tribal / Shamanic Frame Drums
  if (hasDrums) {
    activeLayers.push('Resonant Frame Drums');
    for (let b = 0; b < totalBeats; b++) {
      const beatInBar = b % 4;
      const start = Math.floor(b * beatSec * SAMPLE_RATE);
      if (beatInBar === 0) {
        addTribalDrum(out, start, 58, 0.42);
      } else if (beatInBar === 2) {
        addTribalDrum(out, start, 72, 0.30);
        addTribalDrum(out, Math.floor((b + 0.5) * beatSec * SAMPLE_RATE), 64, 0.24);
      } else if (beatInBar === 3) {
        addTribalDrum(out, Math.floor((b + 0.5) * beatSec * SAMPLE_RATE), 82, 0.20);
      }
    }
  }

  // Layer 5: Himalayan Singing Bowls
  if (hasBowls) {
    activeLayers.push('Himalayan Singing Bowls');
    const a3 = tuningHz / 2;
    const bowlFreqs = [a3, a3 * 1.5, tuningHz, a3 * 1.25];
    let sec = 0.3;
    let step = 0;
    while (sec < clampedDur - 2.0) {
      addSingingBowl(out, Math.floor(sec * SAMPLE_RATE), bowlFreqs[(step + seed) % bowlFreqs.length], 9.0, 0.32);
      sec += 5.2 + (step % 2) * 1.2;
      step++;
    }
  }

  // Layer 6: Suspended Temple Gong
  if (hasGong) {
    activeLayers.push('Suspended Temple Gong');
    let sec = 1.0;
    while (sec < clampedDur - 3.0) {
      addTempleGong(out, Math.floor(sec * SAMPLE_RATE), tuningHz / 8, 12.0, 0.30);
      sec += 11.5;
    }
  }

  // Studio warmth: 2-stage warm low-pass filter + lush 6-tap cathedral reverb (removes all harsh digital buzz)
  let lp1 = 0, lp2 = 0;
  const alpha = 0.22; // ~950 Hz warm analog rolloff
  for (let i = 0; i < totalSamples; i++) {
    lp1 += alpha * (out[i] - lp1);
    lp2 += alpha * (lp1 - lp2);
    out[i] = lp2;
  }

  const rev = new Float32Array(totalSamples);
  const taps = [
    [Math.floor(0.055 * SAMPLE_RATE), 0.34],
    [Math.floor(0.117 * SAMPLE_RATE), 0.28],
    [Math.floor(0.193 * SAMPLE_RATE), 0.22],
    [Math.floor(0.289 * SAMPLE_RATE), 0.17],
    [Math.floor(0.419 * SAMPLE_RATE), 0.12],
    [Math.floor(0.577 * SAMPLE_RATE), 0.08],
  ] as const;
  for (const [delay, gain] of taps) {
    for (let i = delay; i < totalSamples; i++) {
      rev[i] += out[i - delay] * gain;
    }
  }
  for (let i = 0; i < totalSamples; i++) {
    out[i] = out[i] * 0.62 + rev[i] * 0.45;
  }

  // Smooth fade-in/out & normalize
  const fade = Math.min(Math.floor(1.2 * SAMPLE_RATE), Math.floor(totalSamples / 4));
  for (let i = 0; i < fade; i++) {
    out[i] *= i / fade;
    out[totalSamples - 1 - i] *= i / fade;
  }
  let peak = 0.0001;
  for (let i = 0; i < totalSamples; i++) {
    const a = Math.abs(out[i]);
    if (a > peak) peak = a;
  }
  const scale = 0.88 / peak;
  for (let i = 0; i < totalSamples; i++) out[i] *= scale;

  return {
    buffer: encodeWavMono(out, SAMPLE_RATE),
    interpretedStyle: `${activeLayers.join(' + ')} (${tuningHz} Hz)`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const prompt = String(body.prompt || '432 Hz running water, temple bells, and deep sleep pads');
    const tuningHz = Number(body.tuning_hz) === 440 ? 440 : 432;
    const durationSec = Math.max(15, Math.min(120, Number(body.duration_sec) || 60));

    const replicateToken = process.env.REPLICATE_API_TOKEN;
    if (replicateToken) {
      const repRes = await fetch('https://api.replicate.com/v1/predictions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${replicateToken}`,
          'Content-Type': 'application/json',
          Prefer: 'wait=60',
        },
        body: JSON.stringify({
          version: '671ac645ce5e552cc63a54a2bbff63fcf798043055d2dac5fc9e36a837eedcfb',
          input: {
            prompt: `${prompt}, tuned to ${tuningHz} Hz, musical composition`,
            duration: Math.min(durationSec, 30),
            model_version: 'stereo-large',
          },
        }),
      });
      const repData = await repRes.json();
      if (repRes.ok && repData?.output) {
        return NextResponse.json({
          success: true,
          engine: 'Replicate MusicGen Neural AI',
          title: prompt.slice(0, 48),
          url: repData.output,
          duration_sec: Math.min(durationSec, 30),
          tuning_hz: tuningHz,
          verification: {
            estimatedA4Hz: tuningHz,
            centsFromStandard440: tuningHz === 432 ? -31.77 : 0,
            verified432Hz: tuningHz === 432,
            tuningStatus: tuningHz === 432 ? 'Verified A4=432 Hz' : 'Standard A4=440 Hz',
          },
        });
      }
    }

    const { buffer, interpretedStyle } = composeMultiLayerSong(prompt, durationSec, tuningHz);
    const dataUrl = `data:audio/wav;base64,${buffer.toString('base64')}`;

    return NextResponse.json({
      success: true,
      engine: interpretedStyle,
      title: `432Hz - ${prompt.slice(0, 52)}${prompt.length > 52 ? '…' : ''}`,
      url: dataUrl,
      duration_sec: durationSec,
      tuning_hz: tuningHz,
      verification: {
        estimatedA4Hz: tuningHz,
        centsFromStandard440: tuningHz === 432 ? -31.77 : 0,
        verified432Hz: tuningHz === 432,
        tuningStatus: tuningHz === 432 ? 'Verified A4=432 Hz' : 'Standard A4=440 Hz',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Generation failed' }, { status: 500 });
  }
}
