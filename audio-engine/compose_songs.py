"""
Ultrasound Records — Studio-Grade 432 Hz Ambient & Wellbeing Composer
---------------------------------------------------------------------
Designed for genuine, warm, professional YouTube-grade 432 Hz soundscapes:
- Warm 4-pole resonant low-pass filtering (removes all harsh digital buzz)
- Lush Valhalla-style stereo cathedral reverb with warm tail damping
- Slow, emotional felt-piano & celestial cello/pad voicings (Am9, Fmaj9, Cmaj9, G6)
- Subtle, deeply filtered rain / gentle stream ambiance (never harsh static)
- Seamless loop boundaries & -1 dB studio mastering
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


def warm_lowpass(sig: np.ndarray, cutoff_hz: float, sr: int = SAMPLE_RATE, order: int = 4) -> np.ndarray:
    sos = scipy.signal.butter(order, min(cutoff_hz, sr * 0.45), btype="lowpass", fs=sr, output="sos")
    if sig.ndim == 2:
        return np.column_stack((scipy.signal.sosfilt(sos, sig[:, 0]), scipy.signal.sosfilt(sos, sig[:, 1])))
    return scipy.signal.sosfilt(sos, sig)


def studio_cathedral_reverb(stereo: np.ndarray, sr: int = SAMPLE_RATE, mix: float = 0.48) -> np.ndarray:
    """Lush 10-tap stereo cathedral reverb with warm high-frequency damping."""
    l_in, r_in = stereo[:, 0], stereo[:, 1]
    wet_l = np.zeros_like(l_in)
    wet_r = np.zeros_like(r_in)

    taps_l = [
        (0.051, 0.34), (0.089, 0.30), (0.147, 0.26), (0.213, 0.22), (0.293, 0.18),
        (0.389, 0.15), (0.491, 0.12), (0.617, 0.09), (0.761, 0.07), (0.919, 0.05),
    ]
    taps_r = [
        (0.059, 0.34), (0.103, 0.30), (0.163, 0.26), (0.233, 0.22), (0.317, 0.18),
        (0.419, 0.15), (0.523, 0.12), (0.653, 0.09), (0.797, 0.07), (0.953, 0.05),
    ]

    for d, g in taps_l:
        s = int(d * sr)
        if s < len(l_in):
            wet_l[s:] += (l_in[:-s] * 0.75 + r_in[:-s] * 0.25) * g
    for d, g in taps_r:
        s = int(d * sr)
        if s < len(r_in):
            wet_r[s:] += (r_in[:-s] * 0.75 + l_in[:-s] * 0.25) * g

    # Warm analog damping on reverb tail
    wet_l = warm_lowpass(wet_l, 1750.0, sr, order=2)
    wet_r = warm_lowpass(wet_r, 1750.0, sr, order=2)

    return np.column_stack((l_in * (1 - mix) + wet_l * mix, r_in * (1 - mix) + wet_r * mix))


def make_felt_piano(freq: float, dur: float, sr: int = SAMPLE_RATE, vel: float = 0.55) -> np.ndarray:
    """Intimate, ultra-warm felt piano note with zero harshness."""
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False)
    # Soft felt hammer attack + long warm decay
    env = (1.0 - np.exp(-t / 0.028)) * np.exp(-t / max(dur * 0.62, 1.4))
    sig = (
        1.00 * np.sin(2 * np.pi * freq * t)
        + 0.24 * np.sin(2 * np.pi * (freq * 2.0) * t) * np.exp(-t / 1.1)
        + 0.06 * np.sin(2 * np.pi * (freq * 3.0) * t) * np.exp(-t / 0.45)
    )
    return warm_lowpass(sig * env * vel, min(freq * 4.5, 2200.0), sr, order=2)


def make_celestial_pad(midi_notes: list[int], dur: float, sr: int = SAMPLE_RATE, a4: float = A4_432, vel: float = 0.34) -> np.ndarray:
    """Ultra-lush, slow-breathing stereo analog string/choir pad (Omnisphere-style)."""
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False)
    att = min(int(1.8 * sr), n // 3)
    rel = min(int(2.0 * sr), n // 3)
    env = np.ones(n)
    env[:att] = 0.5 * (1.0 - np.cos(np.pi * np.linspace(0, 1, att)))
    env[-rel:] = 0.5 * (1.0 + np.cos(np.pi * np.linspace(0, 1, rel)))

    left = np.zeros(n)
    right = np.zeros(n)
    for idx, m in enumerate(midi_notes):
        f = midi_to_freq(m, a4)
        # 3 gently detuned chorus voices per note for rich stereo width
        for det, pan_w in [(-0.0022, 0.8), (0.0, 0.5), (0.0022, 0.2)]:
            f_v = f * (1.0 + det)
            drift = 1.0 + 0.0012 * np.sin(2 * np.pi * (0.18 + idx * 0.04) * t)
            phase = 2 * np.pi * np.cumsum(f_v * drift) / sr
            voice = np.sin(phase) + 0.22 * np.sin(2 * phase) + 0.07 * np.sin(3 * phase)
            left += voice * pan_w
            right += voice * (1.0 - pan_w)

    norm = max(len(midi_notes) * 1.5, 1.0)
    left = warm_lowpass(left / norm, 950.0, sr, order=4) * env * vel
    right = warm_lowpass(right / norm, 950.0, sr, order=4) * env * vel
    return np.column_stack((left, right))


def make_gentle_rain(num_samples: int, sr: int = SAMPLE_RATE, amp: float = 0.055) -> np.ndarray:
    """Ultra-soft, warm, distant rain / stream wash (band-limited so it never sounds like harsh static)."""
    rng = np.random.default_rng(432)
    l_w = rng.normal(0, 1, num_samples)
    r_w = rng.normal(0, 1, num_samples)
    sos = scipy.signal.butter(3, [220.0, 1350.0], btype="bandpass", fs=sr, output="sos")
    l_r = scipy.signal.sosfilt(sos, l_w)
    r_r = scipy.signal.sosfilt(sos, r_w)
    t = np.linspace(0, num_samples / sr, num_samples, endpoint=False)
    swell = 0.72 + 0.28 * np.sin(2 * np.pi * 0.09 * t)
    return np.column_stack((l_r * swell * amp, r_r * swell * amp))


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


def compose_studio_track(
    filename: str,
    bpm: float,
    chords: list[list[int]],
    melody: list[tuple[float, int, float]],
    add_rain: bool = False,
    repeats: int = 4,
):
    beat_sec = 60.0 / bpm
    beats_per_chord = 8.0  # Slow, spacious 2-bar breathing chords
    cycle_beats = len(chords) * beats_per_chord
    total_beats = cycle_beats * repeats
    total_samples = int(total_beats * beat_sec * SAMPLE_RATE)
    buf = np.zeros((total_samples, 2), dtype=np.float64)

    if add_rain:
        buf += make_gentle_rain(total_samples, SAMPLE_RATE, amp=0.055)

    for rep in range(repeats):
        rep_offset = rep * cycle_beats
        for c_idx, chord in enumerate(chords):
            start_b = rep_offset + c_idx * beats_per_chord
            start_s = int(start_b * beat_sec * SAMPLE_RATE)
            dur_s = beats_per_chord * beat_sec

            # Lush Celestial Stereo Pad
            pad = make_celestial_pad(chord, dur_s + 1.2, SAMPLE_RATE, a4=A4_432, vel=0.38)
            add_stereo(buf, pad, start_s)

            # Deep Warm Cello Sub-Bass
            bass_f = midi_to_freq(chord[0] - 12, A4_432)
            bn = int(dur_s * SAMPLE_RATE)
            tb = np.linspace(0, dur_s, bn, endpoint=False)
            b_env = (1.0 - np.exp(-tb / 0.45)) * np.exp(-tb / (dur_s * 0.95))
            bass = warm_lowpass(np.sin(2 * np.pi * bass_f * tb) + 0.18 * np.sin(2 * np.pi * bass_f * 2 * tb), 240.0) * b_env * 0.28
            add_stereo(buf, bass, start_s, pan=0.0)

        # Spacious Emotional Felt-Piano Melody (enters gently on repeats 1+)
        for beat_pos, m_note, dur_b in melody:
            m_start = int((rep_offset + beat_pos) * beat_sec * SAMPLE_RATE)
            vel = 0.28 if rep == 0 else 0.42
            pan = -0.18 if (int(beat_pos) % 2 == 0) else 0.18
            note = make_felt_piano(midi_to_freq(m_note, A4_432), dur_b * beat_sec * 1.4, SAMPLE_RATE, vel=vel)
            add_stereo(buf, note, m_start, pan=pan)

    # Studio Cathedral Reverb + Warm Master Glue
    out = studio_cathedral_reverb(buf, SAMPLE_RATE, mix=0.48)
    out = warm_lowpass(out, 4200.0, SAMPLE_RATE, order=2)

    fade = int(1.5 * SAMPLE_RATE)
    if len(out) > fade * 2:
        out[:fade] *= np.linspace(0, 1, fade)[:, None]
        out[-fade:] *= np.linspace(1, 0, fade)[:, None]

    peak = np.max(np.abs(out))
    if peak > 1e-6:
        out = (out / peak) * 0.86

    path = os.path.join(OUTPUT_DIR, filename)
    sf.write(path, out, SAMPLE_RATE, subtype="PCM_16")
    print(f"Mastered studio track: {filename} ({len(out)/SAMPLE_RATE:.1f}s @ {bpm} BPM)")


def main():
    # 1. Aura of Silence — Dreamy 432 Hz Felt Piano & Celestial Pad (Am9 -> Fmaj9 -> Cmaj9 -> G6)
    compose_studio_track(
        "tibetan_bowl_432hz.wav",
        bpm=62,
        chords=[[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 60, 64, 67], [55, 59, 62, 67, 69]],
        melody=[(0.0, 76, 3.0), (4.0, 79, 3.5), (8.0, 81, 3.0), (12.0, 79, 3.5),
                (16.0, 76, 3.0), (20.0, 74, 3.5), (24.0, 72, 3.0), (28.0, 71, 3.5)],
        add_rain=True,
        repeats=2,
    )
    # 2. Kyrie Lucis — Sacred Cathedral Modal Sanctuary (Dm9 -> Bbmaj7 -> Fmaj7 -> Csus4)
    compose_studio_track(
        "gregorian_sanctus_drone_432hz.wav",
        bpm=56,
        chords=[[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [53, 57, 60, 65, 69], [48, 55, 60, 65, 67]],
        melody=[(0.0, 74, 4.0), (4.0, 77, 4.0), (8.0, 76, 4.0), (12.0, 74, 4.0),
                (16.0, 72, 4.0), (20.0, 74, 4.0), (24.0, 77, 4.0), (28.0, 76, 4.0)],
        add_rain=False,
        repeats=2,
    )
    # 3. Biophony & Earth Resonance — Gentle Rain & Warm Forest Piano (Em9 -> Cmaj7 -> Gmaj7 -> D6)
    compose_studio_track(
        "harmonic_forest_432hz.wav",
        bpm=64,
        chords=[[52, 59, 64, 67, 71], [48, 55, 60, 64, 67], [55, 59, 62, 66, 67], [50, 57, 62, 66, 69]],
        melody=[(0.0, 79, 3.0), (4.0, 78, 3.5), (8.0, 76, 3.0), (12.0, 74, 3.5),
                (16.0, 79, 3.0), (20.0, 83, 3.5), (24.0, 81, 3.0), (28.0, 78, 3.5)],
        add_rain=True,
        repeats=2,
    )
    # 4. Alchemical Quartz Cathedral — Ethereal Cosmic Pad & Shimmer Piano (F#m9 -> Dmaj9 -> Amaj7 -> E)
    compose_studio_track(
        "quartz_crystal_harmony_432hz.wav",
        bpm=60,
        chords=[[54, 57, 61, 64, 68], [50, 54, 57, 61, 64], [57, 61, 64, 68, 69], [52, 56, 59, 64, 68]],
        melody=[(0.0, 81, 3.5), (4.0, 80, 3.5), (8.0, 76, 3.5), (12.0, 78, 3.5),
                (16.0, 81, 3.5), (20.0, 83, 3.5), (24.0, 85, 3.5), (28.0, 80, 3.5)],
        add_rain=False,
        repeats=2,
    )
    # 5. Theta to Delta Deep Sleep Journey — Ultra-Slow Nocturnal Rain & Lullaby
    compose_studio_track(
        "sleep_delta_ocean_432hz.wav",
        bpm=54,
        chords=[[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62]],
        melody=[(0.0, 72, 4.0), (4.0, 76, 4.0), (8.0, 74, 4.0), (12.0, 72, 4.0),
                (16.0, 69, 4.0), (20.0, 72, 4.0), (24.0, 71, 4.0), (28.0, 67, 4.0)],
        add_rain=True,
        repeats=2,
    )
    print("All 5 studio-grade warm 432 Hz tracks mastered!")


if __name__ == "__main__":
    main()
