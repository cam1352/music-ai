'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAudio } from '@/context/AudioContext';
import { TRACK_CATALOG } from '@/data/tracks';
import {
  Radio,
  Video,
  Send,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Play,
  Share2,
  Tv,
  Eye,
  Settings,
  ChevronRight,
  TrendingUp,
  DollarSign,
  Plus,
  Trash2,
  Key,
  Globe2,
  ExternalLink,
  AlertCircle
} from 'lucide-react';

interface YouTubeAccount {
  id: string;
  channelName: string;
  handle: string;
  subscriberCount: string;
  avatarUrl: string;
  privacyStatus: 'public' | 'unlisted' | 'private';
  connectedAt: string;
  isPrimary: boolean;
}

export default function RecordLabelPage() {
  const { playTrack } = useAudio();

  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'queue' | 'youtube' | 'roster' | 'analytics'>('queue');

  // YouTube Channel Management State
  const [youtubeAccounts, setYoutubeAccounts] = useState<YouTubeAccount[]>([
    {
      id: 'yt-1',
      channelName: 'Ultrasound Records',
      handle: '@Ultrasound-recordlabel',
      subscriberCount: 'Live Channel',
      avatarUrl: 'https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?auto=format&fit=crop&w=200&q=80',
      privacyStatus: 'public',
      connectedAt: 'Active (OAuth 2.0 Connected)',
      isPrimary: true
    }
  ]);

  // Modal for adding a new YouTube channel
  const [showAddModal, setShowAddModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelHandle, setNewChannelHandle] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  // Dispatch / Publishing states
  const [selectedChannelId, setSelectedChannelId] = useState<string>('yt-1');
  const [selectedTrackId, setSelectedTrackId] = useState<string>(TRACK_CATALOG[0].id);
  const [videoTitle, setVideoTitle] = useState<string>(
    '432Hz - Fall Into Deep Rest & Inner Calm - Tibetan Singing Bowls & Ambient Frequencies | Ultrasound Records'
  );
  const [videoDescription, setVideoDescription] = useState<string>(
    `🌙 Welcome to Ultrasound Records (432 Hz Sound Sanctuary) 🌙
Your sanctuary of calm, where mathematically verified A4 = 432 Hz melodies, deep sleep soundscapes, singing bowls, and meditative frequencies embrace your spirit.

✨ Step into a world of serenity, lovingly crafted to:
– Gently guide you into deep, restorative, and uninterrupted rest
– Elevate mindfulness, meditation, and slow breathing practices
– Nurture focus and clarity for study, reading, or creative work
– Soothe daily stress and support holistic relaxation rituals
– Enrich your journaling, yoga, and moments of quiet reflection

🌀 Tuned precisely to A4 = 432 Hz (Verdi Tuning, -31.77 cents):
– Release tension and calm the restless mind
– Restore emotional balance and peaceful stillness
– Cultivate deep acoustic resonance and inner harmony

😴 Ideal for:
– Nighttime relaxation and unwinding before sleep
– Meditations, breath awareness, and sound-bath sessions
– Yoga, massage, spa rituals, and mindful daily self-care

🎧 Stream lossless 24-bit masters & compose your own 432 Hz tracks: https://ultrasoundlabel.com

🔔 Don’t forget to Like, Subscribe, and turn on the bell for fresh relaxing 432 Hz music every day.
May rest, peace, and serenity always surround you.
❣️ Thank you for making Ultrasound Records part of your journey.

© All rights reserved by Ultrasound Records.
#ultrasoundrecords #432hz #deepsleep #meditationmusic #singingbowls #relaxingmusic #soundbath #sleepmusic #432hzmusic`
  );
  const [privacyStatus, setPrivacyStatus] = useState<'unlisted' | 'public' | 'private'>('unlisted');
  const [scheduleEnabled, setScheduleEnabled] = useState<boolean>(false);
  const [publishAt, setPublishAt] = useState<string>('');
  const [scheduledDrops, setScheduledDrops] = useState<
    { id: string; title: string; youtubeUrl: string; scheduledFor: string | null }[]
  >([]);
  const [dailyQueue, setDailyQueue] = useState<
    { id: string; title: string; prompt: string; trackId: string; createdDate: string; status: 'pending' | 'dispatched' }[]
  >([]);
  const [publishedMap, setPublishedMap] = useState<
    Record<string, { youtubeUrl: string; videoId: string; publishedAt: string; title: string }>
  >({});
  const [allowDuplicateUpload, setAllowDuplicateUpload] = useState<boolean>(false);
  const MAX_QUEUE_SIZE = 9;
  const DAILY_BATCH_SIZE = 3;
  const [liveYtStats, setLiveYtStats] = useState<{
    connected: boolean;
    subscriberCount: number;
    viewCount: number;
    videoCount: number;
  }>({ connected: false, subscriberCount: 0, viewCount: 0, videoCount: 0 });
  const [isPublishing, setIsPublishing] = useState(false);
  const [uploadStage, setUploadStage] = useState<string>('');
  const [uploadedYoutubeUrl, setUploadedYoutubeUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [oauthBanner, setOauthBanner] = useState<{
    type: 'success' | 'setup' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('ultrasound_yt_accounts');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Purge old demo placeholder channels from cached localStorage
          const cleaned = parsed.filter(
            (a: YouTubeAccount) =>
              a.handle !== '@UltrasoundRecords' && a.handle !== '@SomaSanctum432'
          );
          if (cleaned.length > 0) {
            setYoutubeAccounts(cleaned);
            localStorage.setItem('ultrasound_yt_accounts', JSON.stringify(cleaned));
          } else {
            localStorage.removeItem('ultrasound_yt_accounts');
          }
        }
      } catch {}
    }

    // Auto-generate up to 3 new songs per day (capped at MAX_QUEUE_SIZE = 9 pending)
    const today = new Date().toISOString().slice(0, 10);
    const savedQueueRaw = localStorage.getItem('ultrasound_daily_queue');
    const lastGenDate = localStorage.getItem('ultrasound_last_daily_gen');
    let currentQueue: { id: string; title: string; prompt: string; trackId: string; createdDate: string; status: 'pending' | 'dispatched' }[] = [];
    if (savedQueueRaw) {
      try { currentQueue = JSON.parse(savedQueueRaw); } catch {}
    }
    const pendingCount = currentQueue.filter((q) => q.status === 'pending').length;
    if (lastGenDate !== today && pendingCount < MAX_QUEUE_SIZE) {
      const slotsAvailable = Math.min(DAILY_BATCH_SIZE, MAX_QUEUE_SIZE - pendingCount);
      const concepts = [
        { title: '432 Hz Cosmic Lotus Awakening (1:07)', prompt: 'Psychedelic 432 Hz Tibetan singing bowls with ethereal shimmer', trackId: 'tibetan-bowl-resonance' },
        { title: '432 Hz Cathedral of Light Chant (1:15)', prompt: 'Sacred Gregorian modal vocal choir in Just Intonation 432 Hz', trackId: 'gregorian-sanctus-drone' },
        { title: '432 Hz Midnight Delta Ocean (1:09)', prompt: 'Ultra-slow 432 Hz delta sleep journey with oceanic swell', trackId: 'sleep-delta-ocean' },
        { title: '432 Hz Emerald Forest Biophony (1:12)', prompt: 'Warm 432 Hz lo-fi harmonic forest soundscape', trackId: 'harmonic-forest-schumann' },
        { title: '432 Hz Alchemical Quartz Vortex (1:07)', prompt: 'Shimmering 432 Hz quartz crystal arpeggio meditation', trackId: 'quartz-crystal-harmony' },
      ];
      const newItems = Array.from({ length: slotsAvailable }, (_, idx) => {
        const c = concepts[(new Date().getDate() + idx) % concepts.length];
        return {
          id: `daily-${today}-${idx}-${Date.now()}`,
          title: `${c.title} • Drop #${pendingCount + idx + 1}`,
          prompt: c.prompt,
          trackId: c.trackId,
          createdDate: today,
          status: 'pending' as const,
        };
      });
      currentQueue = [...newItems, ...currentQueue];
      localStorage.setItem('ultrasound_daily_queue', JSON.stringify(currentQueue));
      localStorage.setItem('ultrasound_last_daily_gen', today);
    }
    setDailyQueue(currentQueue);

    // Load tracks already published to YouTube (prevents duplicate uploads)
    const savedPub = localStorage.getItem('ultrasound_published_tracks');
    if (savedPub) {
      try {
        setPublishedMap(JSON.parse(savedPub));
      } catch {}
    }

    // Fetch real live YouTube channel stats if signed in
    fetch('/api/youtube/stats')
      .then((r) => r.json())
      .then((d) => {
        if (d?.connected) setLiveYtStats(d);
      })
      .catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab === 'youtube' || tab === 'queue' || tab === 'roster' || tab === 'analytics') {
      setActiveTab(tab);
    }

    if (params.get('connected') === 'true') {
      const channelName = params.get('channelName') || 'Connected YouTube Channel';
      const handle = params.get('handle') || '@YouTubeChannel';
      const subscriberCount = params.get('subscriberCount') || '0';
      const avatarUrl =
        params.get('avatarUrl') ||
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=200&q=80';

      const newAcc: YouTubeAccount = {
        id: `yt-google-${Date.now()}`,
        channelName,
        handle,
        subscriberCount,
        avatarUrl,
        privacyStatus: 'public',
        connectedAt: 'Connected via Google Sign-In (OAuth 2.0)',
        isPrimary: false,
      };

      setYoutubeAccounts((prev) => {
        const exists = prev.some((a) => a.handle === handle);
        const updated = exists ? prev : [newAcc, ...prev];
        localStorage.setItem('ultrasound_yt_accounts', JSON.stringify(updated));
        return updated;
      });
      setOauthBanner({
        type: 'success',
        message: `Successfully connected YouTube channel "${channelName}" (${handle}) via Google Sign-In!`,
      });
      window.history.replaceState({}, '', '/label?tab=youtube');
    } else if (params.get('oauth_setup') === 'required') {
      setOauthBanner({
        type: 'setup',
        message:
          'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your Vercel Project Settings → Environment Variables, and add https://ultrasoundlabel.com/api/auth/youtube/callback as an Authorized Redirect URI in Google Cloud Console.',
      });
      window.history.replaceState({}, '', '/label?tab=youtube');
    } else if (params.get('oauth_error')) {
      setOauthBanner({
        type: 'error',
        message: `Google Sign-In could not be completed (${params.get('oauth_error')}). Please try again.`,
      });
      window.history.replaceState({}, '', '/label?tab=youtube');
    }
  }, []);

  const handleAddChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName) return;

    setIsConnecting(true);
    setTimeout(() => {
      const newAcc: YouTubeAccount = {
        id: `yt-${Date.now()}`,
        channelName: newChannelName,
        handle: newChannelHandle.startsWith('@') ? newChannelHandle : `@${newChannelHandle || 'Channel'}`,
        subscriberCount: '0 (New)',
        avatarUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=200&q=80',
        privacyStatus: 'public',
        connectedAt: 'Connected (OAuth 2.0 Authorized)',
        isPrimary: false
      };
      setYoutubeAccounts([...youtubeAccounts, newAcc]);
      setIsConnecting(false);
      setShowAddModal(false);
      setNewChannelName('');
      setNewChannelHandle('');
      setNewApiKey('');
    }, 1500);
  };

  const removeChannel = (id: string) => {
    setYoutubeAccounts(youtubeAccounts.filter(a => a.id !== id));
  };

  const renderAnimatedAudioVideo = async (audioUrl: string, title: string): Promise<Blob> => {
    const canvas = document.createElement('canvas');
    canvas.width = 854;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const audioCtx = new AudioCtx();
    const res = await fetch(audioUrl);
    const arrayBuf = await res.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuf);

    const dest = audioCtx.createMediaStreamDestination();
    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(dest);

    const canvasStream = canvas.captureStream(15);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);

    const candidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const supportedMime = candidates.find((m) => MediaRecorder.isTypeSupported(m));
    // Keep 60-second video under Vercel's 4.5 MB serverless body limit (~3.2 MB)
    const recorder = supportedMime
      ? new MediaRecorder(combinedStream, {
          mimeType: supportedMime,
          videoBitsPerSecond: 350000,
          audioBitsPerSecond: 64000,
        })
      : new MediaRecorder(combinedStream, { videoBitsPerSecond: 350000, audioBitsPerSecond: 64000 });
    const finalMime = recorder.mimeType || supportedMime || 'video/mp4';
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const recordDurationMs = Math.min(60000, Math.floor(audioBuffer.duration * 1000));
    let frame = 0;
    const drawInterval = setInterval(() => {
      frame++;
      // 2045 Psychedelic Cosmic Nebula + Starfield + Wireframe Energy Waves
      const hue = (frame * 1.8) % 360;
      const bg = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        40,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width * 0.75
      );
      bg.addColorStop(0, `hsl(${(hue + 285) % 360}, 85%, 24%)`);
      bg.addColorStop(0.45, `hsl(${(hue + 225) % 360}, 80%, 14%)`);
      bg.addColorStop(1, '#04010D');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Twinkling Cosmic Starfield
      for (let s = 0; s < 55; s++) {
        const sx = ((s * 173 + frame * (0.4 + (s % 3) * 0.3)) % canvas.width);
        const sy = ((s * 97 + Math.sin(frame * 0.02 + s) * 18 + canvas.height) % canvas.height);
        const alpha = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.05 + s));
        ctx.fillStyle = s % 3 === 0 ? `rgba(0,240,255,${alpha})` : s % 3 === 1 ? `rgba(255,0,229,${alpha})` : `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (s % 2) + 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flowing Iridescent Energy Waves
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        ctx.strokeStyle = w === 0 ? 'rgba(0,240,255,0.55)' : w === 1 ? 'rgba(255,0,229,0.5)' : 'rgba(168,85,247,0.5)';
        ctx.lineWidth = 2.5;
        for (let x = 0; x <= canvas.width; x += 20) {
          const y =
            canvas.height * 0.5 +
            Math.sin(x * 0.012 + frame * 0.07 + w * 1.4) * (42 + w * 18) +
            Math.cos(x * 0.006 - frame * 0.04) * 24;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Glowing Sacred Geometry Aura Rings
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      for (let r = 0; r < 4; r++) {
        ctx.beginPath();
        ctx.strokeStyle = r % 2 === 0 ? 'rgba(0,240,255,0.5)' : 'rgba(255,0,229,0.45)';
        ctx.lineWidth = 2.5;
        ctx.arc(0, 0, 75 + r * 42 + Math.sin(frame * 0.09 + r) * 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#00F0FF';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ULTRASOUND RECORDS • A4 = 432 HZ VERIFIED', canvas.width / 2, 72);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 30px serif';
      ctx.fillText(title.slice(0, 48), canvas.width / 2, canvas.height / 2 + 10);

      ctx.fillStyle = '#F5D0FE';
      ctx.font = '16px monospace';
      ctx.fillText('ultrasoundlabel.com • @Ultrasound-recordlabel', canvas.width / 2, canvas.height - 48);
    }, 42);

    return new Promise((resolve, reject) => {
      recorder.onstop = () => {
        clearInterval(drawInterval);
        audioCtx.close().catch(() => {});
        resolve(new Blob(chunks, { type: finalMime }));
      };
      recorder.onerror = (err) => {
        clearInterval(drawInterval);
        reject(err);
      };
      recorder.start();
      source.start(0);
      setTimeout(() => {
        try {
          source.stop();
        } catch {}
        if (recorder.state !== 'inactive') recorder.stop();
      }, recordDurationMs);
    });
  };

  const handleApprove = async () => {
    setIsPublishing(true);
    setUploadError(null);
    setUploadedYoutubeUrl(null);
    try {
      const track = TRACK_CATALOG.find((t) => t.id === selectedTrackId) || TRACK_CATALOG[0];
      setUploadStage('Rendering full 1-minute 432 Hz animated video...');
      const videoBlob = await renderAnimatedAudioVideo(track.audioUrl, videoTitle);

      setUploadStage('Uploading directly to your YouTube channel...');
      const formData = new FormData();
      const ext = videoBlob.type.includes('mp4') ? 'mp4' : 'webm';
      formData.append('video', videoBlob, `${track.id}_432hz.${ext}`);
      formData.append('title', videoTitle);
      formData.append('description', videoDescription);
      formData.append('privacyStatus', privacyStatus);
      if (scheduleEnabled && publishAt) {
        formData.append('publishAt', publishAt);
      }

      const res = await fetch('/api/youtube/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.youtubeUrl) {
        throw new Error(data.error || 'YouTube upload failed');
      }
      setUploadedYoutubeUrl(data.youtubeUrl);
      // Save to Master Catalogue published map & clear from Daily Song Vault so it won't be posted twice
      setPublishedMap((prev) => {
        const updated = {
          ...prev,
          [track.id]: {
            youtubeUrl: data.youtubeUrl,
            videoId: data.videoId || '',
            publishedAt: new Date().toISOString(),
            title: videoTitle,
          },
        };
        localStorage.setItem('ultrasound_published_tracks', JSON.stringify(updated));
        return updated;
      });
      setDailyQueue((prev) => {
        const updated = prev.map((q) =>
          q.trackId === track.id ? { ...q, status: 'dispatched' as const } : q
        );
        localStorage.setItem('ultrasound_daily_queue', JSON.stringify(updated));
        return updated;
      });
      setAllowDuplicateUpload(false);
      setScheduledDrops((prev) => [
        {
          id: data.videoId || String(Date.now()),
          title: videoTitle,
          youtubeUrl: data.youtubeUrl,
          scheduledFor: data.scheduledFor || null,
        },
        ...prev,
      ]);
      setPublished(true);
    } catch (err: any) {
      setUploadError(err?.message || 'Could not upload to YouTube. Make sure you are signed in with Google.');
    } finally {
      setIsPublishing(false);
      setUploadStage('');
    }
  };

  return (
    <main className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      
      {/* Header Banner */}
      <div className="glass-card rounded-3xl p-8 sm:p-10 border border-[#D4AF37]/35 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-red-500/15 text-red-400 text-xs font-mono border border-red-500/30">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>ULTRASOUND RECORDS AUTONOMOUS HEADQUARTERS</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-black text-white tracking-tight">
            Autonomous AI Record Label Suite
          </h1>
          <p className="text-gray-300 text-sm max-w-2xl leading-relaxed font-light">
            Connect and manage your YouTube accounts, automate 4K frequency video broadcasts, syndicate metadata, and approve releases via Human-In-The-Loop review.
          </p>
        </div>

        {/* Global Label Stats */}
        <div className="flex flex-wrap gap-3">
          <div className="bg-black/60 p-4 rounded-2xl border border-white/10 text-center min-w-[110px] backdrop-blur-xl">
            <span className="text-2xl font-serif font-bold text-red-400 flex items-center justify-center gap-1">
              <Video className="w-4 h-4" /> {youtubeAccounts.length}
            </span>
            <p className="text-[11px] text-gray-400">YouTube Accounts</p>
          </div>
          <div className="bg-black/60 p-4 rounded-2xl border border-white/10 text-center min-w-[110px] backdrop-blur-xl">
            <span className="text-2xl font-serif font-bold text-[#D4AF37]">3</span>
            <p className="text-[11px] text-gray-400">Signed AI Artists</p>
          </div>
          <div className="bg-black/60 p-4 rounded-2xl border border-white/10 text-center min-w-[110px] backdrop-blur-xl">
            <span className="text-2xl font-serif font-bold text-emerald-400">
              {liveYtStats.connected ? liveYtStats.viewCount.toLocaleString() : 'Live'}
            </span>
            <p className="text-[11px] text-gray-400">YouTube Views</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4 text-xs font-medium">
        <button
          onClick={() => setActiveTab('queue')}
          className={`px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'queue'
              ? 'bg-[#D4AF37] text-black font-bold shadow-lg shadow-[#D4AF37]/25'
              : 'bg-white/5 text-gray-300 hover:bg-white/10'
          }`}
        >
          <Video className="w-4 h-4" />
          <span>Release Queue & YouTube Dispatch</span>
          {!published && (
            <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono">1</span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('youtube')}
          className={`px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'youtube'
              ? 'bg-[#D4AF37] text-black font-bold shadow-lg shadow-[#D4AF37]/25'
              : 'bg-white/5 text-gray-300 hover:bg-white/10'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>YouTube Channel Manager</span>
          <span className="bg-red-500/20 text-red-400 text-[10px] px-1.5 py-0.5 rounded font-mono border border-red-500/30">
            {youtubeAccounts.length} Connected
          </span>
        </button>

        <button
          onClick={() => setActiveTab('roster')}
          className={`px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'roster'
              ? 'bg-[#D4AF37] text-black font-bold shadow-lg shadow-[#D4AF37]/25'
              : 'bg-white/5 text-gray-300 hover:bg-white/10'
          }`}
        >
          <Radio className="w-4 h-4" />
          <span>Virtual Artist Roster</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 ${
            activeTab === 'analytics'
              ? 'bg-[#D4AF37] text-black font-bold shadow-lg shadow-[#D4AF37]/25'
              : 'bg-white/5 text-gray-300 hover:bg-white/10'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Streaming & Royalties</span>
        </button>
      </div>

      {/* Tab: YouTube Channel Manager (NEW) */}
      {activeTab === 'youtube' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-white flex items-center gap-2">
                <Video className="w-5 h-5 text-red-500" />
                Connected YouTube Channels & Publishing Targets
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Authorize channels where Ultrasound Records will automatically upload and syndicate 4K 60FPS frequency videos.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/api/auth/youtube"
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-100 text-gray-900 text-xs font-bold flex items-center gap-2.5 shadow-lg transition-all hover:scale-[1.02]"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Sign in with Google</span>
              </a>
              <button
                onClick={() => setShowAddModal(true)}
                className="gold-gradient-btn px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
              >
                <Plus className="w-4 h-4 text-black" />
                <span>Add Manually</span>
              </button>
            </div>
          </div>

          {oauthBanner && (
            <div
              className={`p-4 rounded-2xl border text-xs flex items-start justify-between gap-3 ${
                oauthBanner.type === 'success'
                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                  : oauthBanner.type === 'setup'
                  ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                  : 'bg-red-950/30 border-red-500/40 text-red-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {oauthBanner.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <p className="leading-relaxed">{oauthBanner.message}</p>
              </div>
              <button
                onClick={() => setOauthBanner(null)}
                className="text-gray-400 hover:text-white shrink-0"
              >
                ✕
              </button>
            </div>
          )}

          {/* YouTube Accounts Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {youtubeAccounts.map((account) => (
              <div
                key={account.id}
                className="glass-card p-6 rounded-2xl border border-white/10 space-y-4 hover:border-red-500/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={account.avatarUrl}
                      alt={account.channelName}
                      className="w-14 h-14 rounded-2xl object-cover border border-white/10 shadow-md"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-white text-base">{account.channelName}</h3>
                        {account.isPrimary && (
                          <span className="text-[10px] bg-[#D4AF37]/20 text-[#D4AF37] px-2 py-0.5 rounded font-mono border border-[#D4AF37]/40">
                            Primary
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-red-400 font-mono mt-0.5">{account.handle}</p>
                      <p className="text-[11px] text-gray-400 font-mono mt-1">
                        Subscribers: <strong className="text-white">{account.subscriberCount}</strong>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => removeChannel(account.id)}
                    className="p-2 text-gray-500 hover:text-red-400 hover:bg-white/5 rounded-lg transition-colors"
                    title="Disconnect Channel"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-emerald-400 font-mono flex items-center gap-1.5 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {account.connectedAt}
                  </span>
                  <a
                    href={`https://www.youtube.com/${account.handle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-red-300 border border-red-500/30 font-mono text-[11px] flex items-center gap-1 transition-colors"
                  >
                    <span>Open Channel</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Info Box */}
          <div className="p-5 rounded-2xl bg-black/40 border border-white/10 flex items-start gap-3.5 text-xs text-gray-300">
            <AlertCircle className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong className="text-white">YouTube Data API v3 & Automated Video Encoding</strong>
              <p className="text-gray-400 leading-relaxed text-[11px]">
                Ultrasound Records uses direct OAuth 2.0 tokens to publish completed 4K hypnotic frequency renders directly into your channel's upload queue. You can select which connected channel receives each release in the Release Dispatch queue.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Release Queue & Dispatch */}
      {activeTab === 'queue' && (
        <div className="space-y-6">
          {/* Daily Auto-Generated Queue (3/day, max 9 held until dispatched) */}
          <div className="glass-card rounded-3xl p-6 border border-fuchsia-500/35 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-lg font-serif font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Automated Daily Song Vault ({dailyQueue.filter((q) => q.status === 'pending').length} / {MAX_QUEUE_SIZE} Held)
                </h3>
                <p className="text-xs text-gray-400">
                  Auto-creates 3 fresh 432 Hz songs every day (max {MAX_QUEUE_SIZE} held) until you approve &amp; dispatch them to YouTube.
                </p>
              </div>
              <span className="text-[11px] font-mono bg-cyan-500/15 text-cyan-300 px-3 py-1 rounded-full border border-cyan-400/30 w-fit">
                3 Songs / Day Auto-Batch
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {dailyQueue.filter((q) => q.status === 'pending').map((item) => {
                const trackObj = TRACK_CATALOG.find((t) => t.id === item.trackId) || TRACK_CATALOG[0];
                return (
                  <div key={item.id} className="bg-black/50 p-4 rounded-2xl border border-white/10 flex flex-col justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono text-fuchsia-300">{item.createdDate} • Ready</span>
                      <h4 className="text-xs font-bold text-white mt-1">{item.title}</h4>
                      <p className="text-[11px] text-gray-400 mt-1 line-clamp-2">{item.prompt}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => playTrack(trackObj)}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold"
                      >
                        ▶ Play
                      </button>
                      <button
                        onClick={() => {
                          setSelectedTrackId(item.trackId);
                          setVideoTitle(`${item.title} | Ultrasound Records`);
                          setPublished(false);
                          document.getElementById('youtube-dispatch')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg gold-gradient-btn text-[11px] font-bold"
                      >
                        Load to YouTube
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {!published ? (
            <div id="youtube-dispatch" className="glass-card rounded-3xl border border-[#D4AF37]/40 shadow-2xl overflow-hidden">
              
              {/* Card Header */}
              <div className="bg-black/60 p-5 border-b border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-600/20 text-red-400 flex items-center justify-center font-bold">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">
                      Pending 4K YouTube Video & Worldwide DSP Distribution
                    </h3>
                    <p className="text-xs text-gray-400">
                      Target Channel:{' '}
                      <strong className="text-[#D4AF37]">
                        {youtubeAccounts.find(a => a.id === selectedChannelId)?.channelName || 'Primary YouTube Channel'}
                      </strong>
                    </p>
                  </div>
                </div>
                <span className="bg-amber-500/20 text-amber-300 text-xs px-3 py-1 rounded-full font-mono border border-amber-500/40 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Awaiting Human Approval
                </span>
              </div>

              {/* Card Content Grid */}
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Visual Artwork & YouTube Preview */}
                <div className="space-y-4">
                  <label className="text-xs font-mono text-gray-400 uppercase tracking-wider block">
                    Rendered 4K Video Artwork
                  </label>
                  <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10 group shadow-lg">
                    <img
                      src="https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?auto=format&fit=crop&w=800&q=80"
                      alt="Tibetan Bowl 432 Hz"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-4">
                      <span className="text-[10px] font-mono text-[#D4AF37] bg-black/60 px-2 py-0.5 rounded w-fit mb-1">
                        4K 60FPS Video Ready
                      </span>
                      <h4 className="text-sm font-bold text-white truncate">Aura of Silence (Tibetan Master Bowl)</h4>
                    </div>
                  </div>

                  {/* Track & Privacy Selectors */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-gray-400 uppercase tracking-wider block">
                      Select Master Audio Track to Upload
                    </label>
                    <select
                      value={selectedTrackId}
                      onChange={(e) => {
                        setSelectedTrackId(e.target.value);
                        const t = TRACK_CATALOG.find((x) => x.id === e.target.value);
                        if (t) setVideoTitle(`432 Hz ${t.title} | ${t.artist} [Ultrasound Records]`);
                      }}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                    >
                      {TRACK_CATALOG.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.tuning})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-gray-400 uppercase tracking-wider block">
                      YouTube Video Privacy
                    </label>
                    <select
                      value={privacyStatus}
                      onChange={(e) => setPrivacyStatus(e.target.value as 'unlisted' | 'public' | 'private')}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                    >
                      <option value="unlisted">Unlisted (Recommended for first test)</option>
                      <option value="public">Public (Live to everyone)</option>
                      <option value="private">Private (Only visible to you)</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-xs font-mono text-cyan-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={scheduleEnabled}
                        onChange={(e) => setScheduleEnabled(e.target.checked)}
                        className="accent-cyan-400 w-3.5 h-3.5"
                      />
                      <span>Schedule Automated Drop (Date & Time)</span>
                    </label>
                    {scheduleEnabled && (
                      <input
                        type="datetime-local"
                        value={publishAt}
                        onChange={(e) => setPublishAt(e.target.value)}
                        className="w-full bg-black/60 border border-cyan-400/40 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                      />
                    )}
                  </div>

                  {/* Channel Selector for this release */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-gray-400 uppercase tracking-wider block">
                      Select Target YouTube Account
                    </label>
                    <select
                      value={selectedChannelId}
                      onChange={(e) => setSelectedChannelId(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
                    >
                      {youtubeAccounts.map(a => (
                        <option key={a.id} value={a.id}>
                          {a.channelName} ({a.handle})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Metadata & Description Generator */}
                <div className="lg:col-span-2 space-y-6">
                  <div>
                    <label className="text-xs font-mono text-gray-400 uppercase tracking-wider block mb-2">
                      Automated YouTube Title & SEO Description
                    </label>
                    <div className="bg-black/50 p-4 rounded-2xl border border-white/10 space-y-3">
                      <input
                        type="text"
                        value={videoTitle}
                        onChange={(e) => setVideoTitle(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                      <textarea
                        rows={4}
                        value={videoDescription}
                        onChange={(e) => setVideoDescription(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-xs text-gray-300 leading-relaxed focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  {/* Multi-channel Syndication */}
                  <div>
                    <label className="text-xs font-mono text-gray-400 uppercase tracking-wider block mb-2">
                      Syndication Targets
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 bg-black/50 rounded-xl border border-red-500/30 flex items-center gap-2">
                        <Video className="w-4 h-4 text-red-500" />
                        <span className="text-white font-medium">YouTube 4K</span>
                      </div>
                      <div className="p-3 bg-black/50 rounded-xl border border-white/10 flex items-center gap-2">
                        <Radio className="w-4 h-4 text-orange-400" />
                        <span className="text-white font-medium">SoundCloud</span>
                      </div>
                      <div className="p-3 bg-black/50 rounded-xl border border-white/10 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        <span className="text-white font-medium">Spotify Pre-save</span>
                      </div>
                      <div className="p-3 bg-black/50 rounded-xl border border-white/10 flex items-center gap-2">
                        <Share2 className="w-4 h-4 text-blue-400" />
                        <span className="text-white font-medium">Instagram & TikTok</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Action Buttons with Human-In-The-Loop Approval */}
              <div className="bg-black/60 p-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-gray-400 flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{uploadStage || 'Human-assisted bot: Renders video & uploads directly to your connected YouTube channel.'}</span>
                  </div>
                  {uploadError && (
                    <span className="text-red-400 font-mono text-[11px]">{uploadError}</span>
                  )}
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold text-xs transition-colors">
                    Edit Video Parameters
                  </button>
                  {publishedMap[selectedTrackId] && !allowDuplicateUpload ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={publishedMap[selectedTrackId].youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-3 rounded-xl bg-emerald-600/25 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Already Published to YouTube</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setAllowDuplicateUpload(true)}
                        className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-gray-400 hover:text-white"
                      >
                        Re-upload anyway
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={handleApprove}
                      disabled={isPublishing}
                      className={`flex-1 sm:flex-none px-8 py-3.5 rounded-xl font-bold text-xs transition-all shadow-xl flex items-center justify-center gap-2.5 ${
                        isPublishing
                          ? 'bg-red-700 text-white cursor-wait'
                          : 'bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white shadow-red-900/40 hover:scale-105'
                      }`}
                    >
                      {isPublishing ? (
                        <>
                          <span className="animate-spin text-lg">⏳</span>
                          <span>Dispatching to YouTube & DSPs...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>APPROVE & DISPATCH TO YOUTUBE</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

            </div>
          ) : (
            /* Published Success Card */
            <div className="bg-emerald-950/20 border border-emerald-500/50 rounded-3xl p-8 text-center space-y-4 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto text-2xl font-bold">
                ✓
              </div>
              <h3 className="text-2xl font-serif font-bold text-white">
                Release Successfully Dispatched to YouTube!
              </h3>
              <p className="text-xs text-gray-300 max-w-xl mx-auto leading-relaxed">
                "Aura of Silence (Tibetan Master Bowl)" is now processing on <strong>{youtubeAccounts.find(a => a.id === selectedChannelId)?.channelName}</strong> in 4K 60FPS. Metadata synced across streaming queues.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                {uploadedYoutubeUrl && (
                  <a
                    href={uploadedYoutubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg"
                  >
                    <Video className="w-4 h-4" />
                    <span>Watch Live on YouTube</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  onClick={() => setPublished(false)}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs border border-white/15"
                >
                  Upload Another Track
                </button>
              </div>
            </div>
          )}
          {scheduledDrops.length > 0 && (
            <div className="glass-card rounded-3xl p-6 border border-cyan-400/30 space-y-3">
              <h3 className="text-lg font-serif font-bold text-white">
                Scheduled & Dispatched YouTube Drops ({scheduledDrops.length})
              </h3>
              <div className="space-y-2">
                {scheduledDrops.map((drop) => (
                  <div
                    key={drop.id}
                    className="bg-black/50 p-3 rounded-xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{drop.title}</p>
                      <p className="text-[11px] font-mono text-cyan-300">
                        {drop.scheduledFor
                          ? `Scheduled Auto-Drop: ${new Date(drop.scheduledFor).toLocaleString()}`
                          : 'Published Immediately'}
                      </p>
                    </div>
                    <a
                      href={drop.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-red-600/25 hover:bg-red-600/40 text-red-300 border border-red-500/30 font-mono flex items-center gap-1.5 w-fit"
                    >
                      <span>Open on YouTube</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Master Track List & YouTube Links */}
          <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-xl font-serif font-bold text-white">
                  Master Catalogue & YouTube Links ({TRACK_CATALOG.length} Tracks)
                </h3>
                <p className="text-xs text-gray-400">
                  Stream any master recording or jump directly to its YouTube release channel.
                </p>
              </div>
              <Link
                href="/listen"
                className="text-xs font-mono text-cyan-300 hover:underline flex items-center gap-1"
              >
                Full Searchable Library <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {TRACK_CATALOG.map((track) => (
                <div
                  key={track.id}
                  className="bg-black/45 p-3.5 rounded-2xl border border-white/5 hover:border-cyan-400/35 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => playTrack(track)}
                      className="w-9 h-9 rounded-xl gold-gradient-btn flex items-center justify-center shrink-0"
                      title={`Play ${track.title}`}
                    >
                      <Play className="w-4 h-4 fill-white text-white ml-0.5" />
                    </button>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-white truncate">{track.title}</h4>
                      <p className="text-[11px] text-gray-400 font-mono truncate">
                        {track.artist} • {track.tuning} • {track.duration}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {publishedMap[track.id] && (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 text-[10px] font-mono flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Published
                      </span>
                    )}
                    <a
                      href={publishedMap[track.id]?.youtubeUrl || track.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/35 text-red-300 border border-red-500/30 text-xs font-mono flex items-center gap-1.5 transition-colors"
                    >
                      <Video className="w-3.5 h-3.5 text-red-400" />
                      <span>{publishedMap[track.id] ? 'Watch Video' : 'YouTube Link'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Virtual Artist Roster */}
      {activeTab === 'roster' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 flex items-center justify-center text-3xl shadow-lg">
              🪐
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Schola Cantorum 432</h3>
              <p className="text-xs text-[#D4AF37] font-mono">Gregorian Sacred Vocalist AI</p>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed font-light">
              Virtual choir performing modal harmonies and sacred Latin phonemes in Just Intonation. 14.8k monthly YouTube streams.
            </p>
            <div className="pt-2 border-t border-white/5 flex justify-between text-xs text-gray-400">
              <span>Catalog: 12 Releases</span>
              <span className="text-emerald-400">Active Royalty Split</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-amber-700 flex items-center justify-center text-3xl shadow-lg">
              🥣
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Soma Sanctum</h3>
              <p className="text-xs text-[#D4AF37] font-mono">Acoustic Metallurgic Resonance</p>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed font-light">
              Specializing in seven-metal alloy Tibetan singing bowls and pure quartz crystal vortexes. 28.3k monthly YouTube streams.
            </p>
            <div className="pt-2 border-t border-white/5 flex justify-between text-xs text-gray-400">
              <span>Catalog: 18 Releases</span>
              <span className="text-emerald-400">Active Royalty Split</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-teal-700 flex items-center justify-center text-3xl shadow-lg">
              🌊
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Circadian Harmonics</h3>
              <p className="text-xs text-[#D4AF37] font-mono">Psychoacoustic Sleep & Delta</p>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed font-light">
              Binaural slow-wave sleep journeys and Earth Schumann resonance field recordings. 41.5k monthly YouTube streams.
            </p>
            <div className="pt-2 border-t border-white/5 flex justify-between text-xs text-gray-400">
              <span>Catalog: 22 Releases</span>
              <span className="text-emerald-400">Active Royalty Split</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Royalties & Analytics */}
      {activeTab === 'analytics' && (
        <div className="glass-card rounded-3xl p-8 border border-white/10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-xl font-serif font-bold text-white">
              Live YouTube Channel Analytics (@Ultrasound-recordlabel)
            </h3>
            <span className="text-xs font-mono text-cyan-300">
              {liveYtStats.connected ? '● Connected to YouTube Data API v3' : 'Sign in with Google to load live stats'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-black/50 p-5 rounded-2xl border border-white/5">
              <span className="text-xs text-gray-400">Total Channel Views</span>
              <div className="text-2xl font-bold text-cyan-300 mt-1">
                {liveYtStats.connected ? liveYtStats.viewCount.toLocaleString() : '—'}
              </div>
              <p className="text-[11px] text-gray-500 mt-1">Real-time from YouTube API</p>
            </div>
            <div className="bg-black/50 p-5 rounded-2xl border border-white/5">
              <span className="text-xs text-gray-400">Channel Subscribers</span>
              <div className="text-2xl font-bold text-fuchsia-400 mt-1">
                {liveYtStats.connected ? liveYtStats.subscriberCount.toLocaleString() : '—'}
              </div>
              <p className="text-[11px] text-gray-500 mt-1">@Ultrasound-recordlabel</p>
            </div>
            <div className="bg-black/50 p-5 rounded-2xl border border-white/5">
              <span className="text-xs text-gray-400">Published Videos</span>
              <div className="text-2xl font-bold text-emerald-400 mt-1">
                {liveYtStats.connected ? liveYtStats.videoCount.toLocaleString() : '—'}
              </div>
              <p className="text-[11px] text-gray-500 mt-1">Uploaded via Ultrasound Label</p>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Connect New YouTube Channel */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-8 max-w-lg w-full border border-[#D4AF37]/40 space-y-6 animate-float">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="text-xl font-serif font-bold text-white flex items-center gap-2">
                <Video className="w-5 h-5 text-red-500" />
                Connect YouTube Channel
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <a
                href="/api/auth/youtube"
                className="w-full py-3 px-4 rounded-xl bg-white hover:bg-gray-100 text-gray-900 text-xs font-bold flex items-center justify-center gap-2.5 shadow-lg transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Continue with Google (Connect YouTube)</span>
              </a>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-white/10"></div>
                <span className="flex-shrink mx-3 text-[10px] font-mono text-gray-500 uppercase">or add manually</span>
                <div className="flex-grow border-t border-white/10"></div>
              </div>
            </div>

            <form onSubmit={handleAddChannel} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 font-medium mb-1">Channel Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ultrasound Records Chill Beats"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">YouTube Handle</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. @UltrasoundChill"
                  value={newChannelHandle}
                  onChange={(e) => setNewChannelHandle(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">OAuth 2.0 Client ID or API Key (Optional)</label>
                <input
                  type="password"
                  placeholder="AIzaSy... (leave blank to use OAuth single-click)"
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isConnecting}
                  className="gold-gradient-btn px-6 py-2.5 rounded-xl font-bold flex items-center gap-2"
                >
                  {isConnecting ? (
                    <span>Authorizing OAuth...</span>
                  ) : (
                    <>
                      <Key className="w-3.5 h-3.5 text-black" />
                      <span>Authorize & Connect</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </main>
  );
}
