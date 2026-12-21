import { motion } from 'framer-motion';
import { GraduationCap, BookOpen, Brain, QrCode, Sparkles } from 'lucide-react';
import { Landing3DScene } from '@/components/landing/Landing3DScene';

const floats = [
  { Icon: GraduationCap, className: 'top-[12%] left-[8%] text-indigo-500/25', delay: 0, size: 48 },
  { Icon: Brain, className: 'top-[20%] right-[10%] text-violet-400/20', delay: 0.5, size: 40 },
  { Icon: BookOpen, className: 'bottom-[30%] left-[5%] text-indigo-400/18', delay: 1, size: 36 },
  { Icon: QrCode, className: 'bottom-[18%] right-[8%] text-sky-400/22', delay: 0.3, size: 44 },
  { Icon: Sparkles, className: 'top-[45%] right-[18%] text-violet-300/20', delay: 0.8, size: 32 },
  { Icon: GraduationCap, className: 'top-[60%] left-[15%] text-indigo-300/15', delay: 1.2, size: 28 },
];

export function FloatingDecorations() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <Landing3DScene />

      {/* Animated aurora glow */}
      <motion.div
        className="absolute -top-1/4 left-1/4 h-[600px] w-[600px] rounded-full bg-indigo-500/8 blur-[120px]"
        animate={{
          x: [0, 60, -30, 0],
          y: [0, 40, -20, 0],
          scale: [1, 1.15, 0.95, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-1/4 right-1/4 h-[500px] w-[500px] rounded-full bg-violet-600/6 blur-[100px]"
        animate={{
          x: [0, -50, 30, 0],
          y: [0, -30, 40, 0],
          scale: [1, 0.9, 1.1, 1],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(99,102,241,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.5) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      {floats.map(({ Icon, className, delay, size }, i) => (
        <motion.div
          key={i}
          className={`absolute ${className}`}
          initial={{ opacity: 0, y: 30, scale: 0.8 }}
          animate={{
            opacity: [0.4, 0.8, 0.4],
            y: [0, -18, 0],
            rotate: [0, 8, -8, 0],
            scale: [1, 1.05, 1],
          }}
          transition={{
            opacity: { duration: 0.9, delay },
            y: { duration: 6 + i * 0.6, repeat: Infinity, ease: 'easeInOut', delay },
            rotate: { duration: 10 + i * 1.2, repeat: Infinity, ease: 'easeInOut', delay },
            scale: { duration: 7 + i, repeat: Infinity, ease: 'easeInOut', delay: delay + 0.5 },
          }}
        >
          <Icon style={{ width: size, height: size }} strokeWidth={1.2} />
        </motion.div>
      ))}

      {[...Array(8)].map((_, i) => (
        <motion.span
          key={`dot-${i}`}
          className="absolute rounded-full bg-indigo-400/20"
          style={{
            width: 6 + (i % 3) * 5,
            height: 6 + (i % 3) * 5,
            left: `${12 + i * 11}%`,
            top: `${20 + (i * 13) % 55}%`,
          }}
          animate={{
            y: [0, -28, 0],
            opacity: [0.15, 0.6, 0.15],
            scale: [1, 1.4, 1],
          }}
          transition={{
            duration: 5 + i * 0.5,
            repeat: Infinity,
            delay: i * 0.35,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Scan line */}
      <motion.div
        className="absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent"
        animate={{ top: ['0%', '100%'] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  );
}
