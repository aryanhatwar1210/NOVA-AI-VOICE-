import { motion } from "motion/react";

interface WaveformProps {
  isActive: boolean;
  color?: string;
  count?: number;
}

export default function Waveform({ isActive, color = "bg-cyan-400", count = 30 }: WaveformProps) {
  const bars = Array.from({ length: count });

  return (
    <div className="flex items-end justify-center gap-[3px] h-12 px-4" id="nova-waveform">
      {bars.map((_, idx) => {
        // Create an organic bell curve for height
        const distanceFromCenter = Math.abs(idx - count / 2);
        const maxFactor = Math.max(0.15, 1 - distanceFromCenter / (count / 2));
        const minHeight = 4;
        const maxHeight = 38 * maxFactor;

        return (
          <motion.div
            key={idx}
            className={`w-[3px] rounded-full ${color} shadow-[0_0_8px_currentColor]`}
            style={{ color: "rgba(6, 182, 212, 0.8)" }}
            animate={
              isActive
                ? {
                    height: [
                      `${minHeight}px`,
                      `${Math.max(minHeight + 4, Math.floor(Math.random() * maxHeight) + minHeight)}px`,
                      `${minHeight}px`,
                    ],
                  }
                : {
                    height: [`${minHeight}px`],
                  }
            }
            transition={{
              duration: isActive ? 0.6 + Math.random() * 0.4 : 1.5,
              repeat: Infinity,
              ease: "easeInOut",
              delay: idx * 0.02,
            }}
          />
        );
      })}
    </div>
  );
}
