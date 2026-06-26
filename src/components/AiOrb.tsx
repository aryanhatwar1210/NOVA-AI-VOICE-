import { motion } from "motion/react";

interface AiOrbProps {
  state: "idle" | "listening" | "thinking" | "speaking";
  onClick?: () => void;
}

export default function AiOrb({ state, onClick }: AiOrbProps) {
  // Map state to neon shadow glow and color palette
  const getColors = () => {
    switch (state) {
      case "listening":
        return {
          core: "from-emerald-400 to-cyan-500",
          glow: "rgba(16, 185, 129, 0.6)",
          ring1: "border-emerald-500/40",
          ring2: "border-cyan-500/20",
          label: "LISTENING",
          pulseScale: [1, 1.25, 1],
          pulseDur: 1.2,
        };
      case "thinking":
        return {
          core: "from-amber-400 to-orange-500",
          glow: "rgba(245, 158, 11, 0.6)",
          ring1: "border-amber-500/40",
          ring2: "border-orange-500/20",
          label: "ANALYZING",
          pulseScale: [1, 1.1, 1],
          pulseDur: 2.0,
        };
      case "speaking":
        return {
          core: "from-fuchsia-500 to-violet-600",
          glow: "rgba(139, 92, 246, 0.7)",
          ring1: "border-violet-500/50",
          ring2: "border-fuchsia-500/30",
          label: "TRANSMITTING",
          pulseScale: [1, 1.3, 1],
          pulseDur: 0.8,
        };
      case "idle":
      default:
        return {
          core: "from-blue-500 to-cyan-600",
          glow: "rgba(59, 130, 246, 0.4)",
          ring1: "border-blue-500/30",
          ring2: "border-cyan-500/10",
          label: "SECURE STANDBY",
          pulseScale: [1, 1.08, 1],
          pulseDur: 3.0,
        };
    }
  };

  const colors = getColors();

  return (
    <div 
      className="flex flex-col items-center justify-center select-none cursor-pointer group"
      onClick={onClick}
      id="nova-ai-orb-container"
    >
      <div className="relative w-72 h-72 flex items-center justify-center">
        {/* Outer Tech Ring 3 (Concentric orbiting ticks) */}
        <motion.div
          className={`absolute inset-0 rounded-full border border-dashed ${colors.ring2}`}
          animate={{ rotate: 360 }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
        />

        {/* Outer Tech Ring 2 (Slow counter-rotating dash) */}
        <motion.div
          className={`absolute w-[90%] h-[90%] rounded-full border border-dotted ${colors.ring1} border-spacing-2`}
          animate={{ rotate: -360 }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        />

        {/* Outer Tech Ring 1 (Smooth continuous spin) */}
        <motion.div
          className={`absolute w-[80%] h-[80%] rounded-full border border-2 border-t-transparent border-b-transparent ${colors.ring1}`}
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
        />

        {/* Ripple Wave 2 (Behind core) */}
        <motion.div
          className="absolute w-[60%] h-[60%] rounded-full opacity-30 bg-gradient-to-tr from-cyan-500 to-purple-600 blur-xl"
          animate={{
            scale: colors.pulseScale,
            opacity: [0.2, 0.5, 0.2],
          }}
          transition={{
            duration: colors.pulseDur,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Floating Glowing Particle Orbs */}
        <motion.div
          className="absolute w-4 h-4 rounded-full bg-cyan-400 blur-[2px] shadow-[0_0_8px_#00f2fe]"
          animate={{
            x: [0, 80, 0, -80, 0],
            y: [0, -40, 80, -40, 0],
            scale: [1, 1.2, 0.8, 1.2, 1],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />

        <motion.div
          className="absolute w-3 h-3 rounded-full bg-purple-400 blur-[1px] shadow-[0_0_8px_#e100ff]"
          animate={{
            x: [0, -70, 40, 70, 0],
            y: [0, 60, -60, 40, 0],
            scale: [1, 0.8, 1.3, 0.9, 1],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Main Glowing Core Sphere */}
        <motion.div
          className={`relative w-[50%] h-[50%] rounded-full bg-gradient-to-tr ${colors.core} flex flex-col items-center justify-center p-4 text-center z-10 overflow-hidden shadow-2xl`}
          style={{
            boxShadow: `0 0 45px 10px ${colors.glow}, inset 0 0 20px rgba(255, 255, 255, 0.4)`,
          }}
          animate={{
            scale: colors.pulseScale,
          }}
          transition={{
            duration: colors.pulseDur,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {/* Internal core scan-line simulation */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,_rgba(0,0,0,0.25)_50%),_linear-gradient(90deg,_rgba(255,0,0,0.06),_rgba(0,255,0,0.02),_rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] opacity-45 pointer-events-none" />

          {/* Virtual neural network overlay */}
          <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 100 100">
            <line x1="20" y1="30" x2="50" y2="50" stroke="white" strokeWidth="0.5" />
            <line x1="80" y1="20" x2="50" y2="50" stroke="white" strokeWidth="0.5" />
            <line x1="70" y1="80" x2="50" y2="50" stroke="white" strokeWidth="0.5" />
            <line x1="30" y1="75" x2="50" y2="50" stroke="white" strokeWidth="0.5" />
            <circle cx="20" cy="30" r="1.5" fill="white" />
            <circle cx="80" cy="20" r="1.5" fill="white" />
            <circle cx="70" cy="80" r="1.5" fill="white" />
            <circle cx="30" cy="75" r="1.5" fill="white" />
            <circle cx="50" cy="50" r="2.5" fill="white" />
          </svg>

          {/* Floating HUD info */}
          <span className="text-[10px] font-mono tracking-[0.2em] text-cyan-200/80 font-bold">
            NOVA AI
          </span>
          <div className="w-12 h-[1px] bg-white/20 my-1" />
          <span className="text-[8px] font-mono tracking-widest text-white/60 uppercase">
            SYS CORE
          </span>
        </motion.div>
      </div>

      {/* Orb Status Banner */}
      <div className="mt-4 flex flex-col items-center gap-1 bg-black/40 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 shadow-[0_0_15px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${
            state === "listening" ? "bg-emerald-500 shadow-[0_0_8px_#10b981]" :
            state === "thinking" ? "bg-amber-500 shadow-[0_0_8px_#f59e0b]" :
            state === "speaking" ? "bg-fuchsia-500 shadow-[0_0_8px_#d946ef]" :
            "bg-blue-500 shadow-[0_0_8px_#3b82f6]"
          }`} />
          <span className="text-[10px] font-mono font-bold tracking-[0.15em] text-white/90">
            {colors.label}
          </span>
        </div>
      </div>
    </div>
  );
}
