import { useState, useEffect, useRef } from "react";
import { LiveSession, SessionState } from "./lib/live-session";
import { Visualizer } from "./components/Visualizer";
import { MicButton } from "./components/MicButton";
import { Sparkles, Settings2, Info } from "lucide-react";

export default function App() {
  const [state, setState] = useState<SessionState>(SessionState.IDLE);
  const [volume, setVolume] = useState(0);
  const sessionRef = useRef<LiveSession | null>(null);

  useEffect(() => {
    sessionRef.current = new LiveSession(
      (newState) => setState(newState),
      (newVolume) => setVolume(newVolume)
    );

    return () => {
      sessionRef.current?.disconnect();
    };
  }, []);

  const handleToggle = () => {
    if (state === SessionState.IDLE || state === SessionState.ERROR) {
      sessionRef.current?.connect();
    } else {
      sessionRef.current?.disconnect();
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#050507] text-white flex flex-col items-center justify-between p-12 overflow-hidden font-sans select-none">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Header Section: Systematic Balance */}
      <header className="relative z-10 w-full flex justify-between items-start">
        <div className="flex flex-col">
          <span className="text-[10px] font-mono tracking-[0.3em] text-pink-500 uppercase mb-1">System Protocol</span>
          <h1 className="text-2xl font-light tracking-tighter uppercase">VANI <span className="font-bold">Live</span></h1>
        </div>
        
        <div className="flex space-x-8">
          <div className="text-right">
            <span className="block text-[10px] font-mono opacity-40 uppercase">Connection</span>
            <span className="text-sm font-mono text-cyan-400">ULTRA-LOW LATENCY</span>
          </div>
          <div className="hidden md:block text-right">
            <span className="block text-[10px] font-mono opacity-40 uppercase">Active Persona</span>
            <span className="text-sm font-mono uppercase tracking-[0.1em]">VANI 3.1</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex flex-col items-center justify-center flex-grow w-full">
        <div className="relative">
          <Visualizer state={state} volume={volume} />
          
          {/* Personality One-Liner Box */}
          <div className="hidden lg:block absolute -right-64 top-1/2 -translate-y-1/2 w-56 p-4 border-l border-pink-500/40 bg-white/5 backdrop-blur-md">
            <p className="text-sm italic text-pink-100/80 leading-relaxed font-sans">
              "क्या हम सारा दिन बस बातें ही करेंगे, या तुम मुझसे कुछ समझदारी भरा भी पूछोगे?"
            </p>
            <p className="mt-4 text-[10px] uppercase tracking-widest text-pink-500 font-bold font-mono">— Your Bestie AI</p>
          </div>
        </div>

        <div className="mt-12">
          <MicButton state={state} onClick={handleToggle} />
        </div>
      </main>

      {/* Bottom Interface: Symmetrical Visualizer & Tools */}
      <footer className="relative z-10 w-full flex flex-col items-center">
        {/* Quick Tools */}
        <div className="flex gap-4 mb-12">
          <div className="px-6 py-2 border border-white/10 rounded-full flex items-center gap-2 hover:bg-white/5 transition-colors cursor-pointer group">
            <div className="w-2 h-2 rounded-full bg-cyan-400 group-hover:animate-pulse" />
            <span className="text-[10px] font-mono uppercase tracking-widest opacity-60">ब्राउज़र खोलें</span>
          </div>
          <div className="px-6 py-2 border border-white/10 rounded-full flex items-center gap-2 hover:bg-white/5 transition-colors cursor-pointer group">
            <div className="w-2 h-2 rounded-full bg-pink-400 group-hover:animate-pulse" />
            <span className="text-[10px] font-mono uppercase tracking-widest opacity-60">सत्र का विश्लेषण</span>
          </div>
        </div>

        {/* Corner Decos */}
        <div className="w-full flex justify-between items-end opacity-40">
          <div className="flex gap-2">
            <div className="w-12 h-1 bg-white/10" />
            <div className="w-4 h-1 bg-pink-500" />
          </div>
          <div className="text-[9px] font-mono text-right uppercase tracking-[0.2em]">
            Created by Mihir<br/>
            Neural Link [Active]<br/>
            Prototype 3.1.F-Live
          </div>
        </div>
      </footer>
    </div>
  );
}

