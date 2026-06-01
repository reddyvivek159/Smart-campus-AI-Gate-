import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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

const features = [
  {
    icon: ClipboardCheck,
    title: 'Attendance & courses',
    description: 'Faculty manage courses, slots, and session attendance. Students register for slots and track records.',
    color: 'bg-sky-100 text-sky-700',
  },
  {
    icon: Brain,
    title: 'AI leave review',
    description: 'Leave requests get instant AI recommendations to help faculty and mentors decide faster and fairly.',
    color: 'bg-violet-100 text-violet-700',
  },
  {
    icon: QrCode,
    title: 'QR campus passes',
    description: 'Approved leaves generate digital QR passes verified by security at the gate.',
    color: 'bg-emerald-100 text-emerald-700',
  },
  {
    icon: BarChart3,
    title: 'Role dashboards',
    description: 'Dedicated views for students, faculty, mentors, HOD, principal, security, and administrators.',
    color: 'bg-amber-100 text-amber-700',
  },
  {
    icon: Bell,
    title: 'Notifications & email',
    description: 'OTP verification, parent alerts on leave approval, and in-app notifications.',
    color: 'bg-rose-100 text-rose-700',
  },
  {
    icon: Shield,
    title: 'Secure access',
    description: 'Role-based portals, admin user activation, audit logs, and mentor–student assignments.',
    color: 'bg-indigo-100 text-indigo-700',
  },
];

const steps = [
  { n: '1', title: 'Register', text: 'Students and staff sign up with institutional email and verify OTP.' },
  { n: '2', title: 'Get activated', text: 'Admin approves your account so you can sign in securely.' },
  { n: '3', title: 'Use your portal', text: 'Access courses, attendance, leaves, analytics, and QR passes by role.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen relative bg-gradient-to-b from-sky-50 via-white to-blue-50 text-foreground overflow-x-hidden">
      <FloatingDecorations />

      <header className="relative z-20 border-b border-sky-100/80 bg-white/95 backdrop-blur sticky top-0 shadow-sm">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-md">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">SMARTCAMPUS AI</h1>
              <p className="text-xs text-slate-500">University ERP · Saveetha</p>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-sky-600">Features</a>
            <a href="#how" className="hover:text-sky-600">How it works</a>
            <a href="#about" className="hover:text-sky-600">About</a>
          </nav>
          <Link to="/portal">
            <Button className="shadow-sm">
              Access portal <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </header>

      <section className="relative z-10 container mx-auto px-4 pt-16 pb-20 md:pt-24 md:pb-28">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3 py-1 text-sm font-medium text-sky-800 mb-6">
              <Sparkles className="h-4 w-4" />
              AI-powered campus management
            </div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 leading-tight mb-6">
              One platform for your entire university workflow
            </h2>
            <p className="text-lg text-slate-600 mb-8 max-w-xl">
              SMARTCAMPUS AI connects students, faculty, mentors, leadership, and security in a single
              bright, easy-to-use portal — from course registration to leave approvals and gate passes.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/portal">
                <Button size="lg" className="text-base px-8 shadow-md">
                  Get started
                </Button>
              </Link>
              <a href="#features">
                <Button size="lg" variant="outline" className="text-base px-8 bg-white">
                  Explore features
                </Button>
              </a>
            </div>
          </motion.div>
          <motion.div
            className="relative"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <div className="absolute -inset-4 bg-gradient-to-r from-sky-200/60 to-indigo-200/60 rounded-3xl blur-2xl" />
            <Card className="relative border-sky-100 shadow-xl bg-white/90 backdrop-blur">
              <CardContent className="p-8 space-y-6">
                <p className="text-sm font-semibold text-sky-600 uppercase tracking-wide">At a glance</p>
                <ul className="space-y-4 text-slate-700">
                  <li className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700">✓</span>
                    Multi-role dashboards with real-time data
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">✓</span>
                    End-to-end leave chain with AI assist
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">✓</span>
                    QR verification at campus security
                  </li>
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <section id="features" className="relative z-10 bg-white border-y border-sky-100 py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14">
            <h3 className="text-3xl font-bold text-slate-900 mb-3">Built for every role on campus</h3>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Modules work together so attendance, courses, and leaves stay consistent across the institution.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                whileHover={{ y: -6, transition: { duration: 0.2 } }}
              >
              <Card className="border-slate-100 shadow-sm hover:shadow-lg transition-shadow h-full">
                <CardContent className="pt-6">
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl mb-4 ${f.color}`}>
                    <f.icon className="h-6 w-6" />
                  </div>
                  <h4 className="font-semibold text-lg text-slate-900 mb-2">{f.title}</h4>
                  <p className="text-sm text-slate-600 leading-relaxed">{f.description}</p>
                </CardContent>
              </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="relative z-10 py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <h3 className="text-3xl font-bold text-center text-slate-900 mb-12">How it works</h3>
          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                className="text-center"
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500 text-white text-xl font-bold shadow-lg">
                  {s.n}
                </div>
                <h4 className="font-semibold text-slate-900 mb-2">{s.title}</h4>
                <p className="text-sm text-slate-600">{s.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="bg-gradient-to-r from-sky-500 to-indigo-600 py-16 text-white">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h3 className="text-3xl font-bold mb-4">About SMARTCAMPUS AI</h3>
          <p className="text-sky-100 text-lg leading-relaxed mb-8">
            This portal is a modern university ERP prototype for Saveetha — designed to reduce paperwork,
            speed up leave decisions with AI insights, and give every stakeholder a clear digital workspace.
          </p>
          <Link to="/portal">
            <Button size="lg" variant="secondary" className="text-sky-900 font-semibold">
              Sign in to your portal
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-sky-100 py-8 text-center text-sm text-slate-500 bg-white">
        © 2026 SMARTCAMPUS AI — Saveetha University ERP
      </footer>
    </div>
  );
}
