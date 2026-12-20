'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAudio } from '@/context/AudioContext';
import { TRACK_CATALOG } from '@/data/tracks';
import { Sparkles, Play, Download, ArrowLeft, ShieldCheck } from 'lucide-react';

export default function GeneratePage() {
  const { playTrack } = useAudio();
  const [prompt, setPrompt] = useState(
    'Minimalist sound-bath altar with a weathered Himalayan singing bowl and suspended temple gong in a serene sunlit wooden room'
  );
  const [durationSec, setDurationSec] = useState(60);
  const [tuningHz, setTuningHz] = useState(432);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/music/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, duration_sec: durationSec, tuning_hz: tuningHz }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Generation failed');
      setResult(data);
      const mins = Math.floor(durationSec / 60);
      const secs = durationSec % 60;
      playTrack({
        ...TRACK_CATALOG[0],
        id: `gen-${Date.now()}`,
        title: data.title,
        artist: data.engine || 'Ultrasound 432 Hz Composer',
        duration: `${mins}:${secs < 10 ? '0' : ''}${secs}`,
        audioUrl: data.url,
        description: prompt,
      });
    } catch (err: any) {
      setError(err?.message || 'Could not compose track');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className="min-h-screen py-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto space-y-8">
      <Link href="/" className="text-cyan-300 hover:text-white text-xs font-mono inline-flex items-center gap-1.5">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Ultrasound Records
      </Link>

      <div className="space-y-2">
        <h1 className="text-4xl sm:text-5xl font-serif font-black gold-gradient-text">
          2045 AI Music Composer
        </h1>
        <p className="text-sm text-gray-300">
          Describe your exact soundscape, instruments, and mood — our prompt-aware 432 Hz engine composes a full-length, loopable track.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="glass-card rounded-3xl p-6 sm:p-8 space-y-6 border border-cyan-400/30">
        <div>
          <label className="block text-xs font-mono text-cyan-300 uppercase tracking-wider mb-2">
            AI Music Prompt
          </label>
          <textarea
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your 432 Hz song..."
            className="w-full bg-black/60 border border-white/15 rounded-2xl p-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-gray-300 font-medium mb-1.5">Song Length</label>
            <select
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="w-full bg-black/60 border border-white/15 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
            >
              <option value={30}>30 Seconds</option>
              <option value={60}>1 Minute</option>
              <option value={120}>2 Minutes (Full Evolving Song)</option>
            </select>
          </div>
          <div>
            <label className="block text-gray-300 font-medium mb-1.5">Tuning Standard</label>
            <select
              value={tuningHz}
              onChange={(e) => setTuningHz(Number(e.target.value))}
              className="w-full bg-black/60 border border-white/15 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
            >
              <option value={432}>A4 = 432 Hz (Verdi Tuning)</option>
              <option value={440}>A4 = 440 Hz (ISO Standard)</option>
            </select>
          </div>
        </div>

        {error && <p className="text-xs text-red-400 font-mono">{error}</p>}

        <button
          type="submit"
          disabled={isGenerating || !prompt.trim()}
          className="w-full gold-gradient-btn py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4 text-white" />
          <span>{isGenerating ? 'Composing 432 Hz Song…' : 'Compose & Play Song'}</span>
        </button>

        {result && (
          <div className="bg-black/60 p-5 rounded-2xl border border-emerald-500/35 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-white">{result.title}</span>
              <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> {result.engine}
              </span>
            </div>
            <div className="flex gap-3">
              <a
                href={result.url}
                download="ultrasound_432hz_composition.wav"
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Download className="w-3.5 h-3.5" /> Download WAV
              </a>
              <Link
                href="/label"
                className="flex-1 py-2.5 rounded-xl gold-gradient-btn text-xs font-bold flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5" /> Open Label Suite
              </Link>
            </div>
          </div>
        )}
      </form>
    </main>
  );
}
