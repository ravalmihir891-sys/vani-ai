import { motion, AnimatePresence } from "motion/react";
import { SessionState } from "../lib/live-session";

interface VisualizerProps {
  state: SessionState;
  volume: number;
}

export const Visualizer = ({ state, volume }: VisualizerProps) => {
  const isConnected = state === SessionState.CONNECTED;
  const isConnecting = state === SessionState.CONNECTING;
  const isError = state === SessionState.ERROR;
  
  // Scale based on volume when connected
  const scale = isConnected ? 1 + volume * 0.4 : 1;

  return (
    <div className="relative flex items-center justify-center w-[450px] h-[450px]">
      {/* Outer Geometric Rings */}
      <motion.div 
        animate={{ rotate: isConnected ? 360 : 0 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute w-[420px] h-[420px] border border-white/5 rounded-full" 
      />
      <motion.div 
        animate={{ rotate: isConnected ? -360 : 0 }}
        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        className="absolute w-[360px] h-[360px] border border-white/10 rounded-full" 
      />
      
      {/* The Persona Core */}
      <motion.div
        animate={{
          scale: scale,
          boxShadow: isConnected 
            ? `0 0 ${40 + volume * 60}px rgba(236,72,153,0.2)`
            : "0 0 20px rgba(255,255,255,0.05)"
        }}
        transition={{ type: "spring", stiffness: 300, damping: 15 }}
        className={`relative w-[280px] h-[280px] bg-black rounded-full flex items-center justify-center border transition-colors duration-500 ${
          isError ? "border-red-500/50" : isConnected ? "border-pink-500/30" : "border-white/10"
        }`}
      >
        <div className={`absolute inset-0 rounded-full bg-gradient-to-tr transition-opacity duration-500 ${
          isError ? "from-red-600/20 to-red-400/10" : "from-pink-600/20 to-cyan-400/20"
        } ${isConnecting ? "animate-pulse opacity-100" : isConnected ? "opacity-100" : "opacity-0"}`} />
        
        {/* Animated Waveform Simulation */}
        <div className="relative z-10 flex gap-2 items-end justify-center h-20">
          {[...Array(isConnected ? 7 : 3)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                height: isConnected 
                  ? [12, (20 + Math.random() * 60) * (0.5 + volume), 12] 
                  : isConnecting ? [8, 16, 8] : 2,
                opacity: isConnected ? [0.4, 1, 0.4] : 0.2
              }}
              transition={{
                duration: 0.4 + Math.random() * 0.4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className={`w-1 rounded-full ${
                isError ? "bg-red-500" : i % 2 === 0 ? "bg-pink-500" : "bg-cyan-500"
              } ${isConnected ? "shadow-[0_0_10px_currentColor]" : ""}`}
            />
          ))}
        </div>

        {/* Orbital Status Labels */}
        <div className="absolute -bottom-16 flex flex-col items-center">
          <span className={`font-mono text-[11px] tracking-[0.4em] uppercase mb-2 transition-colors duration-500 ${
            isError ? "text-red-500" : isConnected ? "text-pink-500" : "text-white/20"
          }`}>
            {isError ? "Status: Fault" : isConnecting ? "Status: Syncing" : isConnected ? "Status: Listening" : "Status: Standby"}
          </span>
          <div className="flex space-x-2">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                animate={isConnected ? { y: [0, -4, 0], opacity: [0.3, 1, 0.3] } : {}}
                transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                className={`w-1 h-1 rounded-full ${
                  isError ? "bg-red-500" : isConnected ? "bg-pink-500" : "bg-white/10"
                }`}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
