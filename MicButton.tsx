import { motion } from "motion/react";
import { Mic, MicOff, Power } from "lucide-react";
import { SessionState } from "../lib/live-session";

interface MicButtonProps {
  state: SessionState;
  onClick: () => void;
}

export const MicButton = ({ state, onClick }: MicButtonProps) => {
  const isConnected = state === SessionState.CONNECTED;
  const isConnecting = state === SessionState.CONNECTING;
  
  return (
    <button
      id="main-action-btn"
      onClick={onClick}
      className="relative group p-4 focus:outline-none flex items-center justify-center"
    >
      {/* Outer Ping Animation */}
      {isConnected && (
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0, 0.2] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute -inset-4 border border-pink-500 rounded-full"
        />
      )}

      {/* Button Body */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.9 }}
        className={`relative z-20 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl ${
          isConnected 
            ? "bg-white shadow-[0_0_30px_rgba(236,72,153,0.3)]" 
            : isConnecting 
              ? "bg-gray-800 animate-pulse" 
              : "bg-white/90 hover:bg-white"
        }`}
      >
        <motion.div
          animate={isConnected ? { scale: [1, 1.1, 1] } : {}}
          transition={{ duration: 0.5, repeat: Infinity }}
        >
          {isConnected ? (
            <Mic className="w-10 h-10 text-black stroke-[2.5px]" />
          ) : isConnecting ? (
            <div className="w-10 h-10 rounded-full border-t-2 border-white animate-spin" />
          ) : (
            <Power className="w-10 h-10 text-black stroke-[2.5px]" />
          )}
        </motion.div>
      </motion.div>
    </button>
  );
};
