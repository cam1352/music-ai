import type { Metadata } from "next";
import "./globals.css";
import { AudioProvider } from "@/context/AudioContext";
import GlobalAudioPlayer from "@/components/GlobalAudioPlayer";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "ULTRASOUND RECORDS | The Autonomous 432 Hz Sound & Record Label",
  description: "Premier AI-powered autonomous record label and acoustic studio. Calibrated to verified A4=432 Hz Verdi tuning, featuring virtual artists, algorithmic masters, and automated 4K YouTube distribution.",
  keywords: ["Ultrasound Records", "ultrasoundlabel.com", "432 Hz record label", "autonomous music studio", "AI music distribution", "singing bowls 432Hz"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-[#05070B] text-gray-100 min-h-screen flex flex-col font-sans selection:bg-[#D4AF37]/30 selection:text-[#F3E5AB] relative overflow-x-hidden antialiased">
        
        {/* 2045 Futuristic Psychedelic Ambient Light, Sacred Geometry & Cyber Grid */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          {/* Morphing Psychedelic Iridescent Plasma Nebulas */}
          <div className="absolute -top-48 left-1/2 -translate-x-1/2 w-[1150px] h-[600px] bg-gradient-to-b from-fuchsia-500/20 via-[#D4AF37]/20 to-cyan-400/15 rounded-[100%] animate-psychedelic" />
          <div className="absolute top-1/4 -left-48 w-[680px] h-[680px] bg-gradient-to-tr from-purple-600/22 via-pink-500/15 to-cyan-400/15 rounded-full animate-psychedelic" style={{ animationDelay: '-7s' }} />
          <div className="absolute top-1/2 -right-48 w-[700px] h-[700px] bg-gradient-to-bl from-cyan-400/20 via-emerald-400/12 to-fuchsia-600/18 rounded-full animate-psychedelic" style={{ animationDelay: '-14s' }} />
          <div className="absolute -bottom-48 left-1/3 w-[850px] h-[520px] bg-gradient-to-t from-amber-500/18 via-violet-600/15 to-transparent rounded-full blur-[180px] animate-glow" />

          {/* Rotating 2045 Sacred Geometry Orbital Rings */}
          <div className="absolute top-[38%] left-1/2 w-[820px] h-[820px] rounded-full border border-cyan-400/15 animate-orbit" />
          <div className="absolute top-[38%] left-1/2 w-[620px] h-[620px] rounded-full border border-fuchsia-400/15 border-dashed animate-orbit-reverse" />
          <div className="absolute top-[38%] left-1/2 w-[420px] h-[420px] rounded-full border border-[#D4AF37]/20 animate-orbit" />

          {/* Holographic Scanline Beam */}
          <div className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent animate-scanline" />

          {/* Drifting 2045 Cybernetic Acoustic Grid */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#22d3ee0c_1px,transparent_1px),linear-gradient(to_bottom,#d946ef0c_1px,transparent_1px)] bg-[size:4.5rem_4.5rem] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_65%,transparent_100%)] animate-grid-drift opacity-80" />
        </div>

        <AudioProvider>
          <div className="relative z-10 flex flex-col min-h-screen">
            <Navbar />
            <div className="flex-1 pb-24">
              {children}
            </div>
            <Footer />
            <GlobalAudioPlayer />
          </div>
        </AudioProvider>
      </body>
    </html>
  );
}
