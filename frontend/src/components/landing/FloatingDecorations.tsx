import { motion } from 'framer-motion';
import { GraduationCap, BookOpen, Brain, QrCode, Sparkles } from 'lucide-react';

const floats = [
  { Icon: GraduationCap, className: 'top-[12%] left-[8%] text-sky-400/40', delay: 0, size: 48 },
  { Icon: Brain, className: 'top-[20%] right-[10%] text-violet-400/35', delay: 0.5, size: 40 },
  { Icon: BookOpen, className: 'bottom-[30%] left-[5%] text-indigo-400/30', delay: 1, size: 36 },
  { Icon: QrCode, className: 'bottom-[18%] right-[8%] text-emerald-400/35', delay: 0.3, size: 44 },
  { Icon: Sparkles, className: 'top-[45%] right-[18%] text-amber-400/30', delay: 0.8, size: 32 },
  { Icon: GraduationCap, className: 'top-[60%] left-[15%] text-cyan-400/25', delay: 1.2, size: 28 },
];

export function FloatingDecorations() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {floats.map(({ Icon, className, delay, size }, i) => (
        <motion.div
          key={i}
          className={`absolute ${className}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{
            opacity: 1,
            y: [0, -14, 0],
            rotate: [0, 6, -6, 0],
          }}
          transition={{
            opacity: { duration: 0.8, delay },
            y: { duration: 5 + i * 0.5, repeat: Infinity, ease: 'easeInOut', delay },
            rotate: { duration: 8 + i, repeat: Infinity, ease: 'easeInOut', delay },
          }}
        >
          <Icon style={{ width: size, height: size }} strokeWidth={1.5} />
        </motion.div>
      ))}
      {[...Array(6)].map((_, i) => (
        <motion.span
          key={`dot-${i}`}
          className="absolute rounded-full bg-sky-400/20"
          style={{
            width: 8 + (i % 3) * 6,
            height: 8 + (i % 3) * 6,
            left: `${15 + i * 14}%`,
            top: `${25 + (i * 11) % 50}%`,
          }}
          animate={{
            y: [0, -20, 0],
            opacity: [0.3, 0.7, 0.3],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 4 + i * 0.7,
            repeat: Infinity,
            delay: i * 0.4,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}
