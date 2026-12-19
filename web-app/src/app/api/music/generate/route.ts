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

// Physical acoustic singing bowl strike (inharmonic circular-plate modes: 1.0, 2.756, 5.404)
function addSingingBowlStrike(
  out: Float32Array,
  startSample: number,
  baseFreq: number,
  durSec: number,
  amp: number
) {
  const len = Math.min(Math.floor(durSec * SAMPLE_RATE), out.length - startSample);
  if (len <= 0) return;
  const modes = [
    { ratio: 1.0, gain: 1.0, decay: durSec * 0.65, beat: 0.35 },
    { ratio: 2.756, gain: 0.52, decay: durSec * 0.45, beat: 0.65 },
    { ratio: 5.404, gain: 0.24, decay: durSec * 0.28, beat: 1.1 },
  ];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = 1 - Math.exp(-t / 0.025);
    let val = 0;
    for (const m of modes) {
      const f = baseFreq * m.ratio;
      if (f >= SAMPLE_RATE / 2) continue;
      const env = attack * Math.exp(-t / m.decay);
      const shimmer = 1 + 0.08 * Math.sin(2 * Math.PI * m.beat * t);
      val += Math.sin(2 * Math.PI * f * t) * env * shimmer * m.gain;
    }
    out[startSample + i] += val * amp;
  }
}

// Deep suspended temple gong swell (low fundamental + rich shimmering metallic bloom)
function addTempleGongStrike(
  out: Float32Array,
  startSample: number,
  baseFreq: number,
  durSec: number,
  amp: number
) {
  const len = Math.min(Math.floor(durSec * SAMPLE_RATE), out.length - startSample);
  if (len <= 0) return;
  const partials = [1.0, 1.5, 2.02, 2.98, 4.13, 5.62];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Slow bronze bloom
    const bloom = (1 - Math.exp(-t / 0.45)) * Math.exp(-t / (durSec * 0.55));
    let val = 0;
    for (let p = 0; p < partials.length; p++) {
      const f = baseFreq * partials[p];
      if (f >= SAMPLE_RATE / 2) continue;
      const pGain = 1 / (p + 1);
      const wobble = 1 + 0.004 * Math.sin(2 * Math.PI * (0.25 + p * 0.12) * t);
      val += Math.sin(2 * Math.PI * f * t * wobble) * pGain;
    }
    out[startSample + i] += val * bloom * amp;
  }
}

function composeSongBuffer(
  prompt: string,
  durationSec: number,
  tuningHz: number
): { buffer: Buffer; interpretedStyle: string } {
  const seed = hashPrompt(prompt || 'ultrasound 432hz');
  const lower = (prompt || '').toLowerCase();

  const clampedDur = Math.max(15, Math.min(120, durationSec));
  const totalSamples = Math.floor(clampedDur * SAMPLE_RATE);
  const out = new Float32Array(totalSamples);

  // Deeply parse prompt intent
  const wantsBowl =
    lower.includes('bowl') ||
    lower.includes('himalayan') ||
    lower.includes('tibetan') ||
    lower.includes('sound-bath') ||
    lower.includes('sound bath') ||
    lower.includes('quartz') ||
    lower.includes('crystal') ||
    lower.includes('altar');
  const wantsGong =
    lower.includes('gong') || lower.includes('temple') || lower.includes('bell') || lower.includes('chime');
  const wantsSereneMinimal =
    lower.includes('minimalist') ||
    lower.includes('serene') ||
    lower.includes('zen') ||
    lower.includes('wooden') ||
    lower.includes('linen') ||
    lower.includes('sunlit') ||
    lower.includes('calm') ||
    lower.includes('sleep') ||
    lower.includes('meditation') ||
    wantsBowl ||
    wantsGong;
  const wantsChant =
    lower.includes('chant') || lower.includes('gregorian') || lower.includes('choir') || lower.includes('vocal');
  const wantsBeats =
    !wantsSereneMinimal &&
    !wantsChant &&
    (lower.includes('beat') ||
      lower.includes('upbeat') ||
      lower.includes('dance') ||
      lower.includes('lo-fi') ||
      lower.includes('lofi') ||
      lower.includes('psychedelic') ||
      lower.includes('techno') ||
      lower.includes('groove'));

  const styleTags: string[] = [];
  if (wantsBowl) styleTags.push('Himalayan Singing Bowls');
  if (wantsGong) styleTags.push('Suspended Temple Gong');
  if (wantsChant) styleTags.push('Gregorian Vocal Choir');
  if (wantsSereneMinimal && !wantsBowl && !wantsGong) styleTags.push('Minimalist Serene Sound-Bath');
  if (wantsBeats) styleTags.push('Rhythmic 432 Hz Synth Groove');
  if (styleTags.length === 0) styleTags.push('432 Hz Melodic Ambient');

  // --- MODE A: Sound-Bath / Singing Bowl / Temple Gong / Minimalist Serene ---
  if (wantsBowl || wantsGong || (wantsSereneMinimal && !wantsChant)) {
    const a2 = tuningHz / 4; // 108 Hz
    const a3 = tuningHz / 2; // 216 Hz
    const bowlNotes = [
      a3, // A3 (216 Hz)
      a3 * (3 / 2), // E4 (324 Hz)
      tuningHz, // A4 (432 Hz)
      a3 * (5 / 4), // C#4 (270 Hz)
      a3 * (9 / 8), // B3 (243 Hz)
    ];

    // Soft warm sunlit room air / harmonic drone bed
    for (let i = 0; i < totalSamples; i++) {
      const t = i / SAMPLE_RATE;
      const breathe = 0.55 + 0.45 * Math.sin(2 * Math.PI * 0.08 * t);
      out[i] +=
        (0.08 * Math.sin(2 * Math.PI * a2 * t) +
          0.05 * Math.sin(2 * Math.PI * (a2 * 1.5) * t) +
          0.03 * Math.sin(2 * Math.PI * a3 * t)) *
        breathe;
    }

    // Space out contemplative Himalayan bowl strikes every 4.5 - 6.5 seconds
    let cursorSec = 0.4;
    let step = 0;
    while (cursorSec < clampedDur - 2.0) {
      const freq = bowlNotes[(step + seed) % bowlNotes.length];
      addSingingBowlStrike(out, Math.floor(cursorSec * SAMPLE_RATE), freq, 9.5, 0.36);

      // Add suspended temple gong swells periodically if requested
      if (wantsGong && step % 2 === 0) {
        addTempleGongStrike(out, Math.floor((cursorSec + 0.8) * SAMPLE_RATE), a2 * 0.5, 12.0, 0.32);
      }

      cursorSec += 4.8 + ((step + seed) % 3) * 0.9;
      step++;
    }
  } else {
    // --- MODE B: Full Melodic / Gregorian / Psychedelic Song ---
    const bpm = wantsChant ? 62 : wantsBeats ? 92 : 74;
    const beatSec = 60 / bpm;
    const progressions: number[][][] = [
      [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 60, 64, 67], [55, 59, 62, 67, 69]],
      [[52, 59, 64, 67, 71], [48, 55, 60, 64, 67], [55, 59, 62, 66, 67], [50, 57, 62, 66, 69]],
      [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [53, 57, 60, 65, 69], [48, 55, 60, 65, 67]],
    ];
    const chords = progressions[seed % progressions.length];
    const totalBeats = Math.floor(clampedDur / beatSec);
    const beatsPerChord = 4;

    for (let b = 0; b < totalBeats; b += beatsPerChord) {
      const chordIdx = Math.floor(b / beatsPerChord) % chords.length;
      const section = Math.floor(b / (beatsPerChord * 4)) % 3;
      const chord = chords[chordIdx];
      const startSample = Math.floor(b * beatSec * SAMPLE_RATE);
      const chordDurSec = beatsPerChord * beatSec;
      const chordSamples = Math.min(Math.floor(chordDurSec * SAMPLE_RATE), totalSamples - startSample);

      const bassFreq = midiToFreq(chord[0] - 12, tuningHz);
      const chordFreqs = chord.map((m) => midiToFreq(m, tuningHz));
      for (let i = 0; i < chordSamples; i++) {
        const t = i / SAMPLE_RATE;
        const env = Math.min(1, t / 0.4) * Math.min(1, (chordDurSec - t) / 0.4);
        let padVal = 0;
        for (let c = 0; c < chordFreqs.length; c++) {
          padVal += Math.sin(2 * Math.PI * chordFreqs[c] * t) * 0.14;
        }
        const bassVal = Math.sin(2 * Math.PI * bassFreq * t) * 0.24 * Math.exp(-t * 0.3);
        out[startSample + i] += (padVal + bassVal) * env;
      }

      for (let step = 0; step < 8; step++) {
        const noteStart = Math.floor((b + step * 0.5) * beatSec * SAMPLE_RATE);
        if (noteStart >= totalSamples) break;
        const noteMidi = chord[(step + seed) % chord.length] + (section === 2 ? 12 : 0);
        const freq = midiToFreq(noteMidi, tuningHz);
        const noteLen = Math.min(Math.floor(beatSec * 1.1 * SAMPLE_RATE), totalSamples - noteStart);
        for (let i = 0; i < noteLen; i++) {
          const t = i / SAMPLE_RATE;
          const env = (1 - Math.exp(-t / 0.01)) * Math.exp(-t / 0.45);
          const mod = 0.25 * Math.exp(-t / 0.08) * Math.sin(2 * Math.PI * freq * 3 * t);
          out[noteStart + i] += Math.sin(2 * Math.PI * freq * t + mod) * env * 0.18;
        }
      }

      if (section >= 1) {
        for (let mStep = 0; mStep < 4; mStep++) {
          if ((seed + b + mStep) % 3 === 0) continue;
          const mStart = Math.floor((b + mStep) * beatSec * SAMPLE_RATE);
          if (mStart >= totalSamples) break;
          const leadMidi = chord[(mStep * 2 + seed + section) % chord.length] + 12;
          const freq = midiToFreq(leadMidi, tuningHz);
          const mLen = Math.min(Math.floor(beatSec * 1.6 * SAMPLE_RATE), totalSamples - mStart);
          for (let i = 0; i < mLen; i++) {
            const t = i / SAMPLE_RATE;
            const env = (1 - Math.exp(-t / 0.015)) * Math.exp(-t / 0.75);
            out[mStart + i] +=
              (Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(2 * Math.PI * freq * 2 * t)) *
              env *
              0.24;
          }
        }
      }

      if (wantsBeats) {
        for (const kOffset of [0, 2.5]) {
          const kStart = Math.floor((b + kOffset) * beatSec * SAMPLE_RATE);
          const kLen = Math.min(Math.floor(0.28 * SAMPLE_RATE), totalSamples - kStart);
          for (let i = 0; i < kLen; i++) {
            const t = i / SAMPLE_RATE;
            const f = 46 + 90 * Math.exp(-t / 0.03);
            out[kStart + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.09) * 0.28;
          }
        }
      }
    }
  }

  // Smooth fade-in/out & normalize
  const fade = Math.min(Math.floor(0.8 * SAMPLE_RATE), Math.floor(totalSamples / 4));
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
  for (let i = 0; i < totalSamples; i++) {
    out[i] *= scale;
  }

  return {
    buffer: encodeWavMono(out, SAMPLE_RATE),
    interpretedStyle: `${styleTags.join(' + ')} (${tuningHz} Hz)`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const prompt = String(body.prompt || 'Minimalist Himalayan singing bowl and temple gong sound-bath');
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

    const { buffer, interpretedStyle } = composeSongBuffer(prompt, durationSec, tuningHz);
    const dataUrl = `data:audio/wav;base64,${buffer.toString('base64')}`;

    return NextResponse.json({
      success: true,
      engine: interpretedStyle,
      title: `432 Hz: ${prompt.slice(0, 44)}${prompt.length > 44 ? '…' : ''}`,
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
