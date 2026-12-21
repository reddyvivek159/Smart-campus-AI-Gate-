import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FloatingDecorations } from '@/components/landing/FloatingDecorations';
import {
  GraduationCap,
  Brain,
  QrCode,
  ClipboardCheck,
  Bell,
  BarChart3,
  Shield,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const features = [
  {
    icon: ClipboardCheck,
    title: 'Attendance & courses',
    description: 'Faculty manage courses, slots, and session attendance. Students register for slots and track records.',
    color: 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20',
  },
  {
    icon: Brain,
    title: 'AI leave review',
    description: 'Leave requests get instant AI recommendations to help faculty and mentors decide faster and fairly.',
    color: 'bg-fuchsia-500/15 text-fuchsia-400 border border-fuchsia-500/20',
  },
  {
    icon: QrCode,
    title: 'QR campus passes',
    description: 'Approved leaves generate digital QR passes verified by security at the gate.',
    color: 'bg-violet-500/15 text-violet-400 border border-violet-500/20',
  },
  {
    icon: BarChart3,
    title: 'Role dashboards',
    description: 'Dedicated views for students, faculty, mentors, HOD, principal, security, and administrators.',
    color: 'bg-sky-500/15 text-sky-400 border border-sky-500/20',
  },
  {
    icon: Bell,
    title: 'Notifications & email',
    description: 'OTP verification, parent alerts on leave approval, and in-app notifications.',
    color: 'bg-teal-500/15 text-teal-400 border border-teal-500/20',
  },
  {
    icon: Shield,
    title: 'Secure access',
    description: 'Role-based portals, admin user activation, audit logs, and mentor–student assignments.',
    color: 'bg-orange-500/15 text-orange-400 border border-orange-500/20',
  },
];

const steps = [
  { n: '1', title: 'Register', text: 'Students and staff sign up with institutional email and verify OTP.' },
  { n: '2', title: 'Get activated', text: 'Admin approves your account so you can sign in securely.' },
  { n: '3', title: 'Use your portal', text: 'Access courses, attendance, leaves, analytics, and QR passes by role.' },
];

const glanceItems = [
  { text: 'Multi-role dashboards with real-time data', color: 'bg-indigo-500/15 text-indigo-400' },
  { text: 'End-to-end leave chain with AI assist', color: 'bg-violet-500/15 text-violet-400' },
  { text: 'QR verification at campus security', color: 'bg-teal-500/15 text-teal-400' },
];

export default function LandingPage() {
  const { scrollYProgress } = useScroll();
  const headerOpacity = useTransform(scrollYProgress, [0, 0.08], [0.85, 1]);

  return (
    <div className="landing-page min-h-screen relative bg-[#02020a] text-white overflow-x-hidden">
      <FloatingDecorations />

      <motion.header
        style={{ opacity: headerOpacity }}
        className="relative z-20 border-b border-indigo-500/10 bg-[#02020a]/80 backdrop-blur-xl sticky top-0"
      >
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <motion.div
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-500 text-white shadow-lg shadow-indigo-500/30"
              whileHover={{ scale: 1.08, rotate: 3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            >
              <GraduationCap className="h-6 w-6" />
            </motion.div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">SMARTCAMPUS AI</h1>
              <p className="text-xs text-indigo-400/60">University ERP · Saveetha</p>
            </div>
          </motion.div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-400">
            {['Features', 'How it works', 'About'].map((label, i) => (
              <motion.a
                key={label}
                href={`#${label === 'Features' ? 'features' : label === 'How it works' ? 'how' : 'about'}`}
                className="relative hover:text-indigo-400 transition-colors duration-300 group"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
              >
                {label}
                <span className="absolute -bottom-1 left-0 h-0.5 w-0 bg-indigo-500 group-hover:w-full transition-all duration-300 ease-out" />
              </motion.a>
            ))}
          </nav>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <Link to="/portal">
              <Button className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all duration-300 border-0">
                Access portal <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </motion.header>

      <section className="relative z-10 container mx-auto px-4 pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              visible: { transition: { staggerChildren: 0.12 } },
            }}
          >
            <motion.div
              variants={fadeUp}
              custom={0}
              className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-sm font-medium text-indigo-300 mb-6 landing-shimmer-badge"
            >
              <Sparkles className="h-4 w-4 animate-pulse" />
              AI-powered campus management
            </motion.div>
            <motion.h2
              variants={fadeUp}
              custom={1}
              className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1] mb-6"
            >
              One platform for your{' '}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-sky-400 bg-clip-text text-transparent landing-gradient-text">
                entire university
              </span>{' '}
              workflow
            </motion.h2>
            <motion.p
              variants={fadeUp}
              custom={2}
              className="text-lg text-zinc-400 mb-8 max-w-xl leading-relaxed"
            >
              SMARTCAMPUS AI connects students, faculty, mentors, leadership, and security in a single
              sleek, powerful portal — from course registration to leave approvals and gate passes.
            </motion.p>
            <motion.div variants={fadeUp} custom={3} className="flex flex-wrap gap-4">
              <Link to="/portal">
                <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
                  <Button
                    size="lg"
                    className="text-base px-8 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all duration-300"
                  >
                    Get started
                  </Button>
                </motion.div>
              </Link>
              <a href="#features">
                <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
                  <Button
                    size="lg"
                    variant="outline"
                    className="text-base px-8 border-indigo-500/40 text-indigo-300 bg-transparent hover:bg-indigo-500/10 hover:border-indigo-400 hover:text-indigo-200 transition-all duration-300"
                  >
                    Explore features
                  </Button>
                </motion.div>
              </a>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative"
            initial={{ opacity: 0, x: 40, rotateY: -8 }}
            animate={{ opacity: 1, x: 0, rotateY: 0 }}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="absolute -inset-6 rounded-3xl bg-gradient-to-r from-indigo-500/20 via-violet-500/10 to-indigo-500/20 blur-2xl"
              animate={{ opacity: [0.4, 0.7, 0.4], scale: [1, 1.05, 1] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Card className="relative border border-indigo-500/20 shadow-2xl shadow-indigo-500/10 bg-[#0d111d]/80 backdrop-blur-xl overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />
                <CardContent className="p-8 space-y-6">
                  <p className="text-sm font-semibold text-indigo-400 uppercase tracking-widest">At a glance</p>
                  <ul className="space-y-5 text-zinc-200">
                    {glanceItems.map((item, i) => (
                      <motion.li
                        key={item.text}
                        className="flex gap-3 items-center"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 + i * 0.15, duration: 0.5 }}
                      >
                        <motion.span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.color}`}
                          whileHover={{ scale: 1.15, rotate: 5 }}
                          transition={{ type: 'spring', stiffness: 400 }}
                        >
                          ✓
                        </motion.span>
                        {item.text}
                      </motion.li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section id="features" className="relative z-10 bg-[#050714]/80 border-y border-indigo-500/10 py-20">
        <div className="container mx-auto px-4">
          <motion.div
            className="text-center mb-14"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <h3 className="text-3xl md:text-4xl font-bold text-white mb-3">
              Built for every{' '}
              <span className="text-indigo-400">role on campus</span>
            </h3>
            <p className="text-zinc-400 max-w-2xl mx-auto">
              Modules work together so attendance, courses, and leaves stay consistent across the institution.
            </p>
          </motion.div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -8, transition: { duration: 0.3 } }}
              >
                <Card className="border border-[#1a1f35] bg-[#0d111d]/60 hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-500 h-full group">
                  <CardContent className="pt-6">
                    <motion.div
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-xl mb-4 ${f.color}`}
                      whileHover={{ rotate: [0, -8, 8, 0], scale: 1.1 }}
                      transition={{ duration: 0.5 }}
                    >
                      <f.icon className="h-6 w-6" />
                    </motion.div>
                    <h4 className="font-semibold text-lg text-white mb-2 group-hover:text-indigo-400 transition-colors duration-300">
                      {f.title}
                    </h4>
                    <p className="text-sm text-zinc-400 leading-relaxed">{f.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="relative z-10 py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <motion.h3
            className="text-3xl md:text-4xl font-bold text-center text-white mb-14"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            How it <span className="text-indigo-400">works</span>
          </motion.h3>
          <div className="grid md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-7 left-[20%] right-[20%] h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                className="text-center relative"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <motion.div
                  className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xl font-bold shadow-lg shadow-indigo-500/30"
                  whileHover={{ scale: 1.12, boxShadow: '0 0 30px rgba(99, 102, 241, 0.4)' }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  {s.n}
                </motion.div>
                <h4 className="font-semibold text-white mb-2">{s.title}</h4>
                <p className="text-sm text-zinc-400">{s.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="relative overflow-hidden py-20">
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-indigo-600/20 via-black to-violet-900/20"
          animate={{
            backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="absolute inset-0 border-t border-indigo-500/20" />
        <motion.div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[600px] rounded-full bg-indigo-500/10 blur-[100px]"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="container mx-auto px-4 text-center max-w-3xl relative z-10">
          <motion.h3
            className="text-3xl md:text-4xl font-bold mb-4 text-white"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            About SMARTCAMPUS AI
          </motion.h3>
          <motion.p
            className="text-zinc-300 text-lg leading-relaxed mb-8"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15, duration: 0.6 }}
          >
            This portal is a modern university ERP prototype for Saveetha — designed to reduce paperwork,
            speed up leave decisions with AI insights, and give every stakeholder a clear digital workspace.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.6 }}
            whileHover={{ scale: 1.05 }}
          >
            <Link to="/portal">
              <Button
                size="lg"
                className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold px-10 shadow-xl hover:shadow-indigo-500/20 transition-all duration-300"
              >
                Sign in to your portal
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      <footer className="border-t border-indigo-500/10 py-8 text-center text-sm text-zinc-500 bg-[#02020a]">
        © 2026 SMARTCAMPUS AI — Saveetha University ERP
      </footer>
    </div>
  );
}
