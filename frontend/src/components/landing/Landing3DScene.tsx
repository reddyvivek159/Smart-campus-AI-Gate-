import { motion } from 'framer-motion';
import {
  GraduationCap,
  Brain,
  QrCode,
  ClipboardCheck,
  Bell,
  BarChart3,
  Shield,
  BookOpen,
} from 'lucide-react';

/* ── Shared 3D wrapper ───────────────────────────────────────────── */
function Float3D({
  className,
  delay = 0,
  duration = 14,
  rotateX = 15,
  rotateY = 25,
  children,
}: {
  className?: string;
  delay?: number;
  duration?: number;
  rotateX?: number;
  rotateY?: number;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      className={`absolute ${className ?? ''}`}
      style={{ transformStyle: 'preserve-3d', perspective: 1000 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.2, delay }}
    >
      <motion.div
        style={{ transformStyle: 'preserve-3d' }}
        animate={{
          rotateX: [-rotateX, rotateX, -rotateX],
          rotateY: [-rotateY, rotateY, -rotateY],
          y: [0, -24, 0],
          z: [0, 30, 0],
        }}
        transition={{
          rotateX: { duration, repeat: Infinity, ease: 'easeInOut', delay },
          rotateY: { duration: duration * 1.3, repeat: Infinity, ease: 'easeInOut', delay },
          y: { duration: duration * 0.7, repeat: Infinity, ease: 'easeInOut', delay },
          z: { duration: duration * 0.9, repeat: Infinity, ease: 'easeInOut', delay },
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ── Wireframe 3D cube ───────────────────────────────────────────── */
function WireCube({ size = 80 }: { size?: number }) {
  const half = size / 2;
  const faces = [
    { transform: `translateZ(${half}px)`, opacity: 0.35 },
    { transform: `rotateY(180deg) translateZ(${half}px)`, opacity: 0.2 },
    { transform: `rotateY(90deg) translateZ(${half}px)`, opacity: 0.28 },
    { transform: `rotateY(-90deg) translateZ(${half}px)`, opacity: 0.28 },
    { transform: `rotateX(90deg) translateZ(${half}px)`, opacity: 0.22 },
    { transform: `rotateX(-90deg) translateZ(${half}px)`, opacity: 0.22 },
  ];

  return (
    <div style={{ width: size, height: size, transformStyle: 'preserve-3d', position: 'relative' }}>
      {faces.map((face, i) => (
        <div
          key={i}
          className="absolute inset-0 border border-indigo-400/40 rounded-sm"
          style={{
            transform: face.transform,
            opacity: face.opacity,
            backfaceVisibility: 'visible',
            boxShadow: 'inset 0 0 20px rgba(99,102,241,0.08)',
          }}
        />
      ))}
      {/* Inner glow core */}
      <div
        className="absolute rounded-full bg-indigo-500/20 blur-md"
        style={{
          width: size * 0.3,
          height: size * 0.3,
          top: '35%',
          left: '35%',
          transform: `translateZ(${half * 0.5}px)`,
        }}
      />
    </div>
  );
}

/* ── 3D QR pass card ─────────────────────────────────────────────── */
function QRPassCard() {
  return (
    <div
      className="relative rounded-xl border border-indigo-500/30 bg-[#0d111d]/60 backdrop-blur-sm p-3 shadow-lg shadow-indigo-500/10"
      style={{ width: 110, height: 130, transformStyle: 'preserve-3d' }}
    >
      <div className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest mb-2">Campus Pass</div>
      <div className="grid grid-cols-5 gap-0.5 mb-2">
        {Array.from({ length: 25 }).map((_, i) => (
          <div
            key={i}
            className={`aspect-square rounded-[1px] ${i % 3 === 0 || i % 7 === 0 ? 'bg-indigo-400/70' : 'bg-indigo-400/15'}`}
          />
        ))}
      </div>
      <QrCode className="h-5 w-5 text-indigo-400/60 mx-auto" />
      <div
        className="absolute -inset-px rounded-xl border border-indigo-500/10"
        style={{ transform: 'translateZ(-8px)' }}
      />
      <div
        className="absolute inset-0 rounded-xl bg-indigo-500/5"
        style={{ transform: 'translateZ(-16px) scale(0.95)' }}
      />
    </div>
  );
}

/* ── 3D Dashboard mini card ──────────────────────────────────────── */
function DashboardCard() {
  const bars = [40, 65, 45, 80, 55, 70];
  return (
    <div
      className="rounded-xl border border-violet-500/25 bg-[#0d111d]/50 backdrop-blur-sm p-3"
      style={{ width: 120, height: 90, transformStyle: 'preserve-3d' }}
    >
      <div className="flex items-center gap-1.5 mb-2">
        <BarChart3 className="h-3 w-3 text-violet-400" />
        <span className="text-[7px] font-semibold text-violet-400/80 uppercase">Analytics</span>
      </div>
      <div className="flex items-end gap-1 h-10">
        {bars.map((h, i) => (
          <motion.div
            key={i}
            className="flex-1 rounded-t-sm bg-gradient-to-t from-indigo-600/40 to-violet-400/70"
            animate={{ height: [`${h * 0.7}%`, `${h}%`, `${h * 0.7}%`] }}
            transition={{ duration: 2 + i * 0.3, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
      </div>
      <div className="absolute -bottom-1 left-2 right-2 h-px bg-indigo-500/20" style={{ transform: 'translateZ(-10px)' }} />
    </div>
  );
}

/* ── 3D Leave request card ───────────────────────────────────────── */
function LeaveCard() {
  return (
    <div
      className="rounded-xl border border-fuchsia-500/25 bg-[#0d111d]/50 backdrop-blur-sm p-3"
      style={{ width: 100, height: 80, transformStyle: 'preserve-3d' }}
    >
      <div className="flex items-center gap-1.5 mb-1.5">
        <Brain className="h-3 w-3 text-fuchsia-400" />
        <span className="text-[7px] font-semibold text-fuchsia-400/80">AI Review</span>
      </div>
      <div className="space-y-1">
        <div className="h-1.5 w-full rounded-full bg-fuchsia-500/20" />
        <div className="h-1.5 w-3/4 rounded-full bg-fuchsia-500/15" />
        <div className="h-1.5 w-1/2 rounded-full bg-fuchsia-500/10" />
      </div>
      <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-1.5 py-0.5">
        <span className="h-1 w-1 rounded-full bg-teal-400 animate-pulse" />
        <span className="text-[6px] text-teal-400 font-medium">Approved</span>
      </div>
    </div>
  );
}

/* ── Orbital ring with icon ──────────────────────────────────────── */
function OrbitRing({
  radius = 60,
  icon: Icon,
  color = 'text-indigo-400',
  duration = 12,
  delay = 0,
  reverse = false,
}: {
  radius?: number;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color?: string;
  duration?: number;
  delay?: number;
  reverse?: boolean;
}) {
  return (
    <motion.div
      className="absolute"
      style={{
        width: radius * 2,
        height: radius * 2,
        transformStyle: 'preserve-3d',
      }}
      animate={{ rotateZ: reverse ? [360, 0] : [0, 360] }}
      transition={{ duration, repeat: Infinity, ease: 'linear', delay }}
    >
      <div
        className="absolute inset-0 rounded-full border border-dashed border-indigo-500/15"
        style={{ transform: 'rotateX(70deg)' }}
      />
      <motion.div
        className={`absolute flex items-center justify-center rounded-lg border border-indigo-500/30 bg-[#0d111d]/70 p-1.5 ${color}`}
        style={{
          top: 0,
          left: '50%',
          marginLeft: -14,
          transform: `translateZ(${radius * 0.3}px)`,
        }}
        animate={{ rotateZ: reverse ? [0, -360] : [0, 360] }}
        transition={{ duration, repeat: Infinity, ease: 'linear', delay }}
      >
        <Icon className="h-4 w-4" />
      </motion.div>
    </motion.div>
  );
}

/* ── 3D Hex prism ────────────────────────────────────────────────── */
function HexPrism({ size = 70 }: { size?: number }) {
  return (
    <div style={{ width: size, height: size, transformStyle: 'preserve-3d' }}>
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        animate={{ rotateY: [0, 360] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {[0, 60, 120, 180, 240, 300].map((deg, i) => (
          <div
            key={deg}
            className="absolute border border-indigo-500/25 bg-indigo-500/5"
            style={{
              width: size * 0.55,
              height: size * 0.7,
              transform: `rotateY(${deg}deg) translateZ(${size * 0.28}px)`,
              clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
              opacity: 0.3 + (i % 2) * 0.15,
            }}
          />
        ))}
      </motion.div>
      <Shield
        className="absolute text-indigo-400/40"
        style={{
          width: size * 0.35,
          height: size * 0.35,
          top: '32%',
          left: '32%',
          transform: 'translateZ(20px)',
        }}
      />
    </div>
  );
}

/* ── AI neural network nodes ─────────────────────────────────────── */
function NeuralNetwork() {
  const nodes = [
    { x: 0, y: 0, z: 0 },
    { x: 50, y: -30, z: 20 },
    { x: -45, y: -20, z: 15 },
    { x: 40, y: 35, z: -10 },
    { x: -50, y: 25, z: -15 },
    { x: 0, y: -50, z: 30 },
  ];
  const edges: [number, number][] = [
    [0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 5], [3, 4], [1, 3],
  ];

  return (
    <motion.div
      className="relative"
      style={{ width: 140, height: 120, transformStyle: 'preserve-3d' }}
      animate={{ rotateY: [0, 360] }}
      transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
    >
      <svg className="absolute inset-0 overflow-visible" style={{ transform: 'translateZ(0)' }}>
        {edges.map(([a, b], i) => (
          <motion.line
            key={i}
            x1={70 + nodes[a].x}
            y1={60 + nodes[a].y}
            x2={70 + nodes[b].x}
            y2={60 + nodes[b].y}
            stroke="rgba(99,102,241,0.2)"
            strokeWidth="1"
            animate={{ opacity: [0.15, 0.45, 0.15] }}
            transition={{ duration: 3, repeat: Infinity, delay: i * 0.4 }}
          />
        ))}
      </svg>
      {nodes.map((n, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-indigo-400/60 border border-indigo-300/40"
          style={{
            width: i === 0 ? 10 : 7,
            height: i === 0 ? 10 : 7,
            left: 70 + n.x - (i === 0 ? 5 : 3.5),
            top: 60 + n.y - (i === 0 ? 5 : 3.5),
            transform: `translateZ(${n.z}px)`,
            boxShadow: '0 0 12px rgba(99,102,241,0.4)',
          }}
          animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.35 }}
        />
      ))}
      <Brain
        className="absolute text-indigo-400/30"
        style={{ width: 20, height: 20, top: 50, left: 60, transform: 'translateZ(25px)' }}
      />
    </motion.div>
  );
}

/* ── Floating icon badge in 3D ───────────────────────────────────── */
function IconBadge3D({
  icon: Icon,
  label,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  color: string;
}) {
  return (
    <div
      className="flex flex-col items-center gap-1 rounded-2xl border border-indigo-500/20 bg-[#0d111d]/40 backdrop-blur-sm px-3 py-2"
      style={{ transformStyle: 'preserve-3d' }}
    >
      <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <span className="text-[7px] font-medium text-indigo-400/50 uppercase tracking-wider">{label}</span>
      <div
        className="absolute inset-0 rounded-2xl border border-indigo-500/10"
        style={{ transform: 'translateZ(-6px) scale(0.92)' }}
      />
    </div>
  );
}

/* ── Main 3D scene ───────────────────────────────────────────────── */
export function Landing3DScene() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
      style={{ perspective: '1200px', perspectiveOrigin: '50% 40%' }}
    >
      {/* Depth fog layers */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#02020a]/80" />

      {/* ── Left zone ── */}
      <Float3D className="top-[8%] left-[3%] md:left-[6%]" delay={0} duration={16} rotateX={20} rotateY={30}>
        <WireCube size={90} />
      </Float3D>

      <Float3D className="top-[35%] left-[2%] md:left-[4%]" delay={0.8} duration={18} rotateX={12} rotateY={-20}>
        <IconBadge3D icon={ClipboardCheck} label="Attendance" color="bg-indigo-500/15 text-indigo-400" />
      </Float3D>

      <Float3D className="bottom-[25%] left-[5%] md:left-[8%]" delay={1.2} duration={20} rotateX={-18} rotateY={22}>
        <LeaveCard />
      </Float3D>

      <Float3D className="top-[55%] left-[12%]" delay={0.4} duration={22} rotateX={25} rotateY={-15}>
        <NeuralNetwork />
      </Float3D>

      {/* ── Right zone ── */}
      <Float3D className="top-[10%] right-[3%] md:right-[7%]" delay={0.3} duration={17} rotateX={-15} rotateY={-28}>
        <QRPassCard />
      </Float3D>

      <Float3D className="top-[40%] right-[2%] md:right-[5%]" delay={1} duration={19} rotateX={18} rotateY={20}>
        <DashboardCard />
      </Float3D>

      <Float3D className="bottom-[20%] right-[6%] md:right-[10%]" delay={0.6} duration={21} rotateX={-22} rotateY={-18}>
        <HexPrism size={75} />
      </Float3D>

      <Float3D className="top-[65%] right-[14%]" delay={1.5} duration={23} rotateX={10} rotateY={35}>
        <IconBadge3D icon={Bell} label="Alerts" color="bg-violet-500/15 text-violet-400" />
      </Float3D>

      {/* ── Center-back zone (subtle, behind content) ── */}
      <Float3D className="top-[15%] left-[40%] opacity-40" delay={2} duration={25} rotateX={8} rotateY={12}>
        <WireCube size={55} />
      </Float3D>

      <Float3D className="bottom-[35%] right-[35%] opacity-30" delay={1.8} duration={28} rotateX={-10} rotateY={-8}>
        <IconBadge3D icon={BookOpen} label="Courses" color="bg-sky-500/15 text-sky-400" />
      </Float3D>

      {/* ── Orbital systems ── */}
      <div className="absolute top-[22%] left-[18%] md:left-[22%]" style={{ transformStyle: 'preserve-3d' }}>
        <motion.div
          style={{ transformStyle: 'preserve-3d' }}
          animate={{ rotateX: [60, 75, 60], rotateY: [0, 360] }}
          transition={{
            rotateX: { duration: 8, repeat: Infinity, ease: 'easeInOut' },
            rotateY: { duration: 24, repeat: Infinity, ease: 'linear' },
          }}
        >
          <OrbitRing icon={GraduationCap} radius={50} duration={14} color="text-indigo-400" />
        </motion.div>
      </div>

      <div className="absolute top-[50%] right-[20%] md:right-[24%]" style={{ transformStyle: 'preserve-3d' }}>
        <motion.div
          style={{ transformStyle: 'preserve-3d' }}
          animate={{ rotateX: [55, 68, 55], rotateY: [0, -360] }}
          transition={{
            rotateX: { duration: 10, repeat: Infinity, ease: 'easeInOut' },
            rotateY: { duration: 20, repeat: Infinity, ease: 'linear' },
          }}
        >
          <OrbitRing icon={QrCode} radius={45} duration={11} delay={2} reverse color="text-violet-400" />
        </motion.div>
      </div>

      <div className="absolute bottom-[30%] left-[30%]" style={{ transformStyle: 'preserve-3d' }}>
        <motion.div
          style={{ transformStyle: 'preserve-3d' }}
          animate={{ rotateX: [65, 80, 65], rotateZ: [0, 360] }}
          transition={{
            rotateX: { duration: 9, repeat: Infinity, ease: 'easeInOut' },
            rotateZ: { duration: 26, repeat: Infinity, ease: 'linear' },
          }}
        >
          <OrbitRing icon={Shield} radius={40} duration={16} delay={1} color="text-teal-400" />
        </motion.div>
      </div>

      {/* ── Floating 3D rings (decorative) ── */}
      {[...Array(3)].map((_, i) => (
        <motion.div
          key={`ring-${i}`}
          className="absolute rounded-full border border-indigo-500/10"
          style={{
            width: 200 + i * 120,
            height: 200 + i * 120,
            top: `${20 + i * 25}%`,
            left: `${30 + i * 10}%`,
            transformStyle: 'preserve-3d',
          }}
          animate={{
            rotateX: [70 + i * 10, 85 + i * 10, 70 + i * 10],
            rotateY: [0, 360],
            opacity: [0.06, 0.12, 0.06],
          }}
          transition={{
            rotateX: { duration: 6 + i * 2, repeat: Infinity, ease: 'easeInOut' },
            rotateY: { duration: 30 + i * 10, repeat: Infinity, ease: 'linear' },
            opacity: { duration: 5 + i, repeat: Infinity, ease: 'easeInOut' },
          }}
        />
      ))}

      {/* ── Depth particles ── */}
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={`particle-${i}`}
          className="absolute rounded-full bg-indigo-400"
          style={{
            width: 3 + (i % 3),
            height: 3 + (i % 3),
            left: `${8 + (i * 7.5) % 85}%`,
            top: `${10 + (i * 11) % 80}%`,
            transformStyle: 'preserve-3d',
          }}
          animate={{
            translateZ: [0, 80 + i * 15, 0],
            opacity: [0, 0.5, 0],
            scale: [0.5, 1.2, 0.5],
          }}
          transition={{
            duration: 6 + i * 0.8,
            repeat: Infinity,
            delay: i * 0.6,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}
