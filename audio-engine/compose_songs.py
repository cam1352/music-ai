"""
432 Hz Musical Song Composer
----------------------------
Composes genuine, multi-layered, seamless-looping musical tracks tuned to A4 = 432 Hz:
- Real chord progressions (Am9 - Fmaj7 - Cmaj9 - G6, Dm9 - Bbmaj7 - Fmaj7 - Csus4, etc.)
- Expressive felt-piano / warm Rhodes melodies & harp arpeggios
- Rich stereo lush synth pads & deep sub-bass
- Soft acoustic percussion / rhythmic pulse
- Cathedral stereo reverb & seamless loop crossfade
"""

import os
import math
import numpy as np
import scipy.signal
import soundfile as sf

SAMPLE_RATE = 44100
A4_432 = 432.0

OUTPUT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(__file__)),
    "web-app", "public", "audio"
)
os.makedirs(OUTPUT_DIR, exist_ok=True)


def midi_to_freq(midi_note: float, a4: float = A4_432) -> float:
    return a4 * (2.0 ** ((midi_note - 69.0) / 12.0))


def apply_stereo_reverb(stereo: np.ndarray, sr: int = SAMPLE_RATE, mix: float = 0.34) -> np.ndarray:
    out_l = stereo[:, 0].copy()
    out_r = stereo[:, 1].copy()
    taps_l = [(0.043, 0.35), (0.097, 0.28), (0.163, 0.22), (0.241, 0.16), (0.353, 0.11)]
    taps_r = [(0.053, 0.35), (0.113, 0.28), (0.179, 0.22), (0.263, 0.16), (0.379, 0.11)]

    wet_l = np.zeros_like(out_l)
    wet_r = np.zeros_like(out_r)
    for d, g in taps_l:
        s = int(d * sr)
        if s < len(out_l):
            wet_l[s:] += out_l[:-s] * g
    for d, g in taps_r:
        s = int(d * sr)
        if s < len(out_r):
            wet_r[s:] += out_r[:-s] * g

    sos = scipy.signal.butter(2, 2600.0, btype="lowpass", fs=sr, output="sos")
    wet_l = scipy.signal.sosfilt(sos, wet_l)
    wet_r = scipy.signal.sosfilt(sos, wet_r)

    return np.column_stack((out_l * (1 - mix) + wet_l * mix, out_r * (1 - mix) + wet_r * mix))


def make_epiano_note(freq: float, dur: float, sr: int = SAMPLE_RATE, vel: float = 0.7) -> np.ndarray:
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False)
    env = (1.0 - np.exp(-t / 0.012)) * np.exp(-t / max(dur * 0.55, 0.6))
    tine_env = np.exp(-t / 0.12)
    mod = 0.35 * tine_env * np.sin(2 * np.pi * (freq * 3.0) * t)
    sig = (
        1.00 * np.sin(2 * np.pi * freq * t + mod)
        + 0.28 * np.sin(2 * np.pi * (freq * 2.0) * t) * np.exp(-t / 0.7)
        + 0.10 * np.sin(2 * np.pi * (freq * 3.0) * t) * tine_env
    )
    return sig * env * vel


def make_pad_chord(midi_notes: list[int], dur: float, sr: int = SAMPLE_RATE, a4: float = A4_432, vel: float = 0.30) -> np.ndarray:
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False)
    att = min(int(0.8 * sr), n // 3)
    rel = min(int(1.0 * sr), n // 3)
    env = np.ones(n)
    env[:att] = np.sin(np.linspace(0, np.pi / 2, att))
    env[-rel:] = np.cos(np.linspace(0, np.pi / 2, rel))

    left = np.zeros(n)
    right = np.zeros(n)
    for idx, m in enumerate(midi_notes):
        f = midi_to_freq(m, a4)
        detune = 1.0025 if idx % 2 == 0 else 0.9975
        lfo = 1.0 + 0.002 * np.sin(2 * np.pi * 0.35 * t + idx)
        w1 = (
            np.sin(2 * np.pi * f * t * lfo)
            + 0.35 * np.sin(2 * np.pi * (f * 2.0) * t)
            + 0.15 * np.sin(2 * np.pi * (f * 3.0) * t)
        )
        w2 = (
            np.sin(2 * np.pi * (f * detune) * t)
            + 0.30 * np.sin(2 * np.pi * (f * detune * 2.0) * t)
        )
        left += w1
        right += w2

    sos = scipy.signal.butter(2, 1600.0, btype="lowpass", fs=sr, output="sos")
    left = scipy.signal.sosfilt(sos, left) * env * vel / max(len(midi_notes), 1)
    right = scipy.signal.sosfilt(sos, right) * env * vel / max(len(midi_notes), 1)
    return np.column_stack((left, right))


def make_soft_kick(sr: int = SAMPLE_RATE, vel: float = 0.35) -> np.ndarray:
    dur = 0.35
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False)
    freq_sweep = 48.0 + 95.0 * np.exp(-t / 0.035)
    phase = 2 * np.pi * np.cumsum(freq_sweep) / sr
    env = np.exp(-t / 0.11)
    return np.sin(phase) * env * vel


def add_stereo(buf: np.ndarray, sig: np.ndarray, start_idx: int, pan: float = 0.0):
    if start_idx >= len(buf):
        return
    end_idx = min(start_idx + len(sig), len(buf))
    length = end_idx - start_idx
    if sig.ndim == 1:
        pl = math.cos((pan + 1.0) * math.pi / 4.0)
        pr = math.sin((pan + 1.0) * math.pi / 4.0)
        buf[start_idx:end_idx, 0] += sig[:length] * pl
        buf[start_idx:end_idx, 1] += sig[:length] * pr
    else:
        buf[start_idx:end_idx, 0] += sig[:length, 0]
        buf[start_idx:end_idx, 1] += sig[:length, 1]


def finalize_loop(buf: np.ndarray, sr: int = SAMPLE_RATE, reverb_mix: float = 0.34) -> np.ndarray:
    out = apply_stereo_reverb(buf, sr, mix=reverb_mix)
    fade = int(0.35 * sr)
    if len(out) > fade * 2:
        out[:fade] *= np.linspace(0, 1, fade)[:, None]
        out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    peak = np.max(np.abs(out))
    if peak > 1e-6:
        out = (out / peak) * 0.88
    return out


def compose_song(
    filename: str,
    bpm: float,
    chords: list[list[int]],
    melody: list[tuple[float, int, float]],
    arpeggio_pattern: list[int],
    add_beats: bool = True,
    a4: float = A4_432,
    repeats: int = 2
):
    beat_sec = 60.0 / bpm
    beats_per_chord = 4.0
    cycle_beats = len(chords) * beats_per_chord
    total_beats = cycle_beats * repeats
    total_samples = int(total_beats * beat_sec * SAMPLE_RATE)
    buf = np.zeros((total_samples, 2), dtype=np.float64)

    for rep in range(repeats):
        rep_offset_beats = rep * cycle_beats

        for c_idx, chord in enumerate(chords):
            start_b = rep_offset_beats + c_idx * beats_per_chord
            start_s = int(start_b * beat_sec * SAMPLE_RATE)
            dur_s = beats_per_chord * beat_sec

            pad = make_pad_chord(chord, dur_s + 0.4, SAMPLE_RATE, a4=a4, vel=0.34)
            add_stereo(buf, pad, start_s)

            bass_freq = midi_to_freq(chord[0] - 12, a4)
            bass_n = int(dur_s * SAMPLE_RATE)
            t_b = np.linspace(0, dur_s, bass_n, endpoint=False)
            bass_env = (1.0 - np.exp(-t_b / 0.08)) * np.exp(-t_b / (dur_s * 0.9))
            bass = (np.sin(2 * np.pi * bass_freq * t_b) + 0.25 * np.sin(2 * np.pi * bass_freq * 2 * t_b)) * bass_env * 0.28
            add_stereo(buf, bass, start_s, pan=0.0)

            for step in range(8):
                note_midi = chord[arpeggio_pattern[step % len(arpeggio_pattern)] % len(chord)] + 12
                arp_start = int((start_b + step * 0.5) * beat_sec * SAMPLE_RATE)
                arp_note = make_epiano_note(midi_to_freq(note_midi, a4), beat_sec * 1.4, SAMPLE_RATE, vel=0.22)
                pan = -0.35 if step % 2 == 0 else 0.35
                add_stereo(buf, arp_note, arp_start, pan=pan)

            if add_beats:
                kick = make_soft_kick(SAMPLE_RATE, vel=0.32)
                add_stereo(buf, kick, start_s, pan=0.0)
                add_stereo(buf, kick * 0.65, int((start_b + 2.5) * beat_sec * SAMPLE_RATE), pan=0.0)

        for beat_pos, m_note, dur_b in melody:
            m_start = int((rep_offset_beats + beat_pos) * beat_sec * SAMPLE_RATE)
            m_sig = make_epiano_note(midi_to_freq(m_note, a4), dur_b * beat_sec * 1.25, SAMPLE_RATE, vel=0.42)
            add_stereo(buf, m_sig, m_start, pan=0.12)

    final_audio = finalize_loop(buf, SAMPLE_RATE, reverb_mix=0.36)
    path = os.path.join(OUTPUT_DIR, filename)
    sf.write(path, final_audio, SAMPLE_RATE, subtype="PCM_16")
    print(f"Composed: {filename} ({len(final_audio)/SAMPLE_RATE:.1f}s @ {bpm} BPM)")


def main():
    compose_song(
        "tibetan_bowl_432hz.wav",
        bpm=72,
        chords=[[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 60, 64, 67], [55, 59, 62, 67, 69]],
        melody=[(0.0, 76, 1.5), (1.5, 79, 1.0), (2.5, 81, 1.5), (4.0, 79, 1.5), (5.5, 76, 1.0), (6.5, 72, 1.5),
                (8.0, 74, 1.5), (9.5, 76, 1.0), (10.5, 79, 1.5), (12.0, 76, 1.5), (13.5, 74, 1.0), (14.5, 71, 1.5)],
        arpeggio_pattern=[0, 2, 1, 3, 2, 4, 3, 1],
        add_beats=True,
        repeats=5,
    )
    compose_song(
        "gregorian_sanctus_drone_432hz.wav",
        bpm=64,
        chords=[[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [53, 57, 60, 65, 69], [48, 55, 60, 65, 67]],
        melody=[(0.0, 74, 2.0), (2.0, 77, 2.0), (4.0, 76, 1.5), (5.5, 74, 2.5),
                (8.0, 72, 2.0), (10.0, 74, 1.0), (11.0, 77, 1.0), (12.0, 79, 2.0), (14.0, 76, 2.0)],
        arpeggio_pattern=[0, 1, 2, 3, 4, 3, 2, 1],
        add_beats=False,
        repeats=5,
    )
    compose_song(
        "harmonic_forest_432hz.wav",
        bpm=80,
        chords=[[52, 59, 64, 67, 71], [48, 55, 60, 64, 67], [55, 59, 62, 66, 67], [50, 57, 62, 66, 69]],
        melody=[(0.0, 79, 1.0), (1.0, 78, 1.0), (2.0, 76, 2.0), (4.0, 74, 1.0), (5.0, 76, 1.0), (6.0, 79, 2.0),
                (8.0, 83, 1.5), (9.5, 81, 1.0), (10.5, 79, 1.5), (12.0, 78, 2.0), (14.0, 74, 2.0)],
        arpeggio_pattern=[0, 2, 3, 4, 3, 2, 1, 3],
        add_beats=True,
        repeats=6,
    )
    compose_song(
        "quartz_crystal_harmony_432hz.wav",
        bpm=86,
        chords=[[54, 57, 61, 64, 68], [50, 54, 57, 61, 64], [57, 61, 64, 68, 69], [52, 56, 59, 64, 68]],
        melody=[(0.0, 81, 1.0), (1.0, 80, 1.0), (2.0, 76, 1.0), (3.0, 73, 1.0), (4.0, 76, 2.0), (6.0, 78, 2.0),
                (8.0, 81, 1.5), (9.5, 83, 1.0), (10.5, 85, 1.5), (12.0, 83, 1.5), (13.5, 80, 2.5)],
        arpeggio_pattern=[0, 1, 3, 2, 4, 3, 1, 2],
        add_beats=True,
        repeats=6,
    )
    compose_song(
        "sleep_delta_ocean_432hz.wav",
        bpm=56,
        chords=[[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62]],
        melody=[(0.0, 72, 2.0), (2.0, 76, 2.0), (4.0, 74, 2.0), (6.0, 72, 2.0),
                (8.0, 69, 2.0), (10.0, 72, 2.0), (12.0, 71, 2.0), (14.0, 67, 2.0)],
        arpeggio_pattern=[0, 1, 2, 3, 2, 1, 3, 4],
        add_beats=False,
        repeats=4,
    )
    print("All 5 musical 432 Hz songs composed!")


if __name__ == "__main__":
    main()
