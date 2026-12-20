'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, User, Sparkles, ArrowRight, LogOut, CheckCircle2 } from 'lucide-react';

interface UserProfile {
  name: string;
  email: string;
  tier: string;
  signedInAt: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('ultrasound_user');
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {}
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    const profile: UserProfile = {
      name: mode === 'signup' && name.trim() ? name.trim() : email.split('@')[0],
      email: email.trim().toLowerCase(),
      tier: localStorage.getItem('soma_432_membership') || 'Free Practitioner',
      signedInAt: new Date().toISOString(),
    };
    localStorage.setItem('ultrasound_user', JSON.stringify(profile));
    window.dispatchEvent(new Event('ultrasound-auth-change'));
    setCurrentUser(profile);
    router.push('/dashboard');
  };

  const handleSignOut = () => {
    localStorage.removeItem('ultrasound_user');
    window.dispatchEvent(new Event('ultrasound-auth-change'));
    setCurrentUser(null);
  };

  if (currentUser) {
    return (
      <main className="min-h-screen py-20 px-4 flex items-center justify-center">
        <div className="glass-card rounded-3xl p-8 max-w-md w-full border border-cyan-400/35 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl gold-gradient-btn flex items-center justify-center mx-auto text-2xl font-serif font-black">
            {currentUser.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> Signed In
            </div>
            <h1 className="text-2xl font-serif font-bold text-white">{currentUser.name}</h1>
            <p className="text-xs text-gray-400 font-mono">{currentUser.email}</p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              href="/dashboard"
              className="w-full gold-gradient-btn py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
            >
              <span>Open Member Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              onClick={handleSignOut}
              className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-semibold border border-white/10 flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen py-16 px-4 flex items-center justify-center">
      <div className="glass-card rounded-3xl p-8 max-w-md w-full border border-fuchsia-500/35 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 text-[11px] font-mono border border-cyan-400/30">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ULTRASOUND MEMBER ACCESS</span>
          </div>
          <h1 className="text-3xl font-serif font-black gold-gradient-text">
            {mode === 'signin' ? 'Welcome Back' : 'Create Member Account'}
          </h1>
          <p className="text-xs text-gray-400">
            Save favorites, access lossless 432 Hz masters, and manage your Ultrasound Records studio.
          </p>
        </div>

        {/* Google Sign-In */}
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
          <span>Continue with Google</span>
        </a>

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-white/10" />
          <span className="mx-3 text-[10px] font-mono text-gray-500 uppercase">or email</span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {mode === 'signup' && (
            <div>
              <label className="block text-gray-300 mb-1 font-medium">Display Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name or artist name"
                  className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-gray-300 mb-1 font-medium">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 mb-1 font-medium">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {error && <p className="text-red-400 font-mono text-[11px]">{error}</p>}

          <button
            type="submit"
            className="w-full gold-gradient-btn py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
          >
            <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-gray-400 pt-2 border-t border-white/10">
          {mode === 'signin' ? (
            <>
              New to Ultrasound Records?{' '}
              <button onClick={() => setMode('signup')} className="text-cyan-300 font-semibold hover:underline">
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button onClick={() => setMode('signin')} className="text-cyan-300 font-semibold hover:underline">
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
