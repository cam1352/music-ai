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
      <body className="bg-[#060114] text-gray-100 min-h-screen flex flex-col font-sans selection:bg-fuchsia-500/40 selection:text-cyan-200 relative overflow-x-hidden antialiased">
        
        {/* 2045 Futuristic Psychedelic Ambient Light, Sacred Geometry & Cyber Grid */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          {/* Morphing Psychedelic Iridescent Plasma Nebulas */}
          <div className="absolute -top-48 left-1/2 -translate-x-1/2 w-[1200px] h-[620px] bg-gradient-to-b from-[#FF00E5]/35 via-[#8B5CF6]/30 to-[#00F0FF]/25 rounded-[100%] animate-psychedelic" />
          <div className="absolute top-1/4 -left-48 w-[720px] h-[720px] bg-gradient-to-tr from-[#8B5CF6]/35 via-[#FF00E5]/25 to-[#00F0FF]/25 rounded-full animate-psychedelic" style={{ animationDelay: '-6s' }} />
          <div className="absolute top-1/2 -right-48 w-[740px] h-[740px] bg-gradient-to-bl from-[#00F0FF]/30 via-[#39FF14]/15 to-[#FF00E5]/30 rounded-full animate-psychedelic" style={{ animationDelay: '-12s' }} />
          <div className="absolute -bottom-48 left-1/3 w-[900px] h-[540px] bg-gradient-to-t from-[#FF00E5]/25 via-[#8B5CF6]/25 to-transparent rounded-full blur-[160px] animate-glow" />

          {/* Rotating 2045 Sacred Geometry Orbital Rings */}
          <div className="absolute top-[38%] left-1/2 w-[840px] h-[840px] rounded-full border border-[#00F0FF]/25 animate-orbit" />
          <div className="absolute top-[38%] left-1/2 w-[640px] h-[640px] rounded-full border border-[#FF00E5]/25 border-dashed animate-orbit-reverse" />
          <div className="absolute top-[38%] left-1/2 w-[440px] h-[440px] rounded-full border border-[#8B5CF6]/30 animate-orbit" />

          {/* Holographic Scanline Beam */}
          <div className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#00F0FF]/60 to-transparent animate-scanline" />

          {/* Drifting 2045 Cybernetic Acoustic Grid */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#00F0FF14_1px,transparent_1px),linear-gradient(to_bottom,#FF00E514_1px,transparent_1px)] bg-[size:4.5rem_4.5rem] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_65%,transparent_100%)] animate-grid-drift opacity-90" />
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
