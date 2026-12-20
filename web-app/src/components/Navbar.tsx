'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  Music,
  Waves,
  Sparkles,
  BookOpen,
  DollarSign,
  User,
  Sliders,
  Menu,
  X,
  Disc,
  Radio,
  Video,
  Tv
} from 'lucide-react';

const NAV_LINKS = [
  { href: '/', label: 'Home', icon: Compass },
  { href: '/label', label: 'Record Label', icon: Radio },
  { href: '/listen', label: 'Catalogue', icon: Music },
  { href: '/432hz', label: '432 Hz Tuning', icon: Disc },
  { href: '/singing-bowls', label: 'Singing Bowls', icon: Waves },
  { href: '/chanting', label: 'Gregorian', icon: Sparkles },
  { href: '/sleep', label: 'Sleep Music', icon: Waves },
  { href: '/marketplace', label: 'Marketplace', icon: DollarSign },
  { href: '/science', label: 'Science', icon: BookOpen },
  { href: '/pricing', label: 'Pricing', icon: DollarSign },
  { href: '/dashboard', label: 'Dashboard', icon: User },
  { href: '/login', label: 'Sign In', icon: User },
  { href: '/admin', label: 'Studio Engine', icon: Sliders },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    const syncUser = () => {
      try {
        const raw = localStorage.getItem('ultrasound_user');
        setUserName(raw ? JSON.parse(raw).name : null);
      } catch {
        setUserName(null);
      }
    };
    syncUser();
    window.addEventListener('ultrasound-auth-change', syncUser);
    return () => window.removeEventListener('ultrasound-auth-change', syncUser);
  }, []);

  return (
    <nav className="sticky top-0 z-40 bg-[#060114]/80 backdrop-blur-xl border-b border-fuchsia-500/25 shadow-[0_4px_30px_rgba(255,0,229,0.12)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand Logo - 2045 Holographic Sonic Prism */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-[#00F0FF] via-[#8B5CF6] to-[#FF00E5] p-[2px] shadow-[0_0_25px_rgba(255,0,229,0.45)] group-hover:scale-105 transition-transform">
              <div className="w-full h-full rounded-[14px] bg-[#060114] flex items-center justify-center">
                <svg className="w-6 h-6" viewBox="0 0 32 32" fill="none">
                  <defs>
                    <linearGradient id="prismGrad" x1="0" y1="0" x2="32" y2="32">
                      <stop offset="0%" stopColor="#00F0FF" />
                      <stop offset="50%" stopColor="#A855F7" />
                      <stop offset="100%" stopColor="#FF00E5" />
                    </linearGradient>
                  </defs>
                  <polygon points="16,3 29,26 3,26" stroke="url(#prismGrad)" strokeWidth="2.2" fill="rgba(168,85,247,0.15)" />
                  <path d="M9 19 C11.5 14, 13.5 22, 16 16 C18.5 10, 20.5 21, 23 18" stroke="#00F0FF" strokeWidth="2" strokeLinecap="round" fill="none" />
                  <circle cx="16" cy="11" r="2" fill="#FF00E5" />
                </svg>
              </div>
            </div>
            <div>
              <span className="text-xl font-serif font-black tracking-wider gold-gradient-text">
                ULTRASOUND
              </span>
              <span className="block text-[9px] uppercase tracking-[0.28em] text-cyan-300 font-mono">
                2045 • 432 HZ SONIC LABEL
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden xl:flex items-center space-x-1">
            {NAV_LINKS.slice(0, 8).map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-fuchsia-500/20 text-cyan-300 border border-cyan-400/40 shadow-[0_0_15px_rgba(0,240,255,0.2)]'
                      : 'text-gray-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 opacity-80" />
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right Action Buttons */}
          <div className="hidden lg:flex items-center space-x-2">
            <Link
              href="/login"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-cyan-300 border border-cyan-400/30 flex items-center gap-1.5 transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              {userName ? userName : 'Sign In'}
            </Link>
            <Link
              href="/label"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 flex items-center gap-1.5 transition-colors"
            >
              <Video className="w-3.5 h-3.5 text-red-400" />
              YouTube Release Pipeline
            </Link>
            <Link
              href="/admin"
              className="gold-gradient-btn px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              Studio Engine
            </Link>
          </div>

          {/* Mobile hamburger */}
          <div className="xl:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
              aria-label="Toggle Menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="xl:hidden bg-[#07090D] border-b border-[#D4AF37]/20 px-4 pt-2 pb-6 space-y-1">
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/30'
                    : 'text-gray-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {link.label}
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
