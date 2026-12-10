import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Sparkles,
  ShieldCheck,
  BrainCircuit,
  Heart,
  BookLock,
  BarChart3,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { MindPetAvatar } from "../components/pet/MindPetAvatar";
import { useAuth } from "../context/AuthContext";

const FEATURES = [
  {
    icon: BrainCircuit,
    title: "3-Step AI Wellness Pipeline",
    description:
      "Mood Analyser, Safety Guard, and CBT-style AI Coach work together gently—never clinical, always supportive.",
    color: "bg-[#F3E8FF] text-[#9333EA]",
  },
  {
    icon: BookLock,
    title: "AES-256-GCM Encrypted Journal",
    description:
      "Your private vents, late-night thoughts, and reflections are encrypted at rest per account.",
    color: "bg-[#E0F2FE] text-[#0284C7]",
  },
  {
    icon: Heart,
    title: "Grow Your Virtual MindPet",
    description:
      "Every check-in, breathing break, and habit streak earns XP & coins to feed, play with, and evolve your pet.",
    color: "bg-rose-50 text-rose-600",
  },
  {
    icon: BarChart3,
    title: "Real Mood & Sleep Insights",
    description:
      "Spot exam stress triggers, sleep rhythms, and habit streaks with clean visual analytics.",
    color: "bg-emerald-50 text-emerald-600",
  },
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-purple-100/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7] to-[#38BDF8] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="font-extrabold text-xl tracking-tight text-[#1E1B4B]">
              MindPet
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#1E1B4B] transition hover:bg-[#F3E8FF]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-purple-700 shadow-xs">
              <ShieldCheck className="h-4 w-4 text-[#A855F7]" />
              Built for college students &amp; Gen Z · Encrypted &amp; private
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-[#1E1B4B] sm:text-5xl lg:text-[54px] lg:leading-[1.1]">
              Take care of your mind,{" "}
              <span className="bg-gradient-to-r from-[#A855F7] to-[#0284C7] bg-clip-text text-transparent">
                grow your little companion.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              MindPet turns 30-second mood check-ins, encrypted journaling, CBT micro-activities,
              and sleep habits into a judgment-free daily ritual—powered by Gemini AI and a
              virtual pet that thrives alongside you.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={user ? "/dashboard" : "/register"}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-purple-500/25 transition hover:-translate-y-0.5"
              >
                {user ? "Go to My Dashboard" : "Get Started Free"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-2xl border border-purple-200 bg-white px-6 py-3.5 text-sm font-bold text-[#1E1B4B] transition hover:bg-[#F3E8FF]/60"
                >
                  I already have an account
                </Link>
              )}
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                30-sec mood check-ins
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Safety Guard crisis support
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Zero clinical jargon
              </span>
            </div>
          </motion.div>

          {/* Interactive Hero Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="glass-card rounded-3xl p-7 sm:p-8"
          >
            <div className="flex flex-col items-center text-center">
              <span className="mb-3 rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-semibold text-purple-700">
                Interactive Preview · Meet your MindPet
              </span>
              <MindPetAvatar stage="Baby" state="happy" size="lg" hat="hat-sprout" bg="bg-lavender" />
              <div className="mt-5 w-full space-y-3 rounded-2xl bg-white/90 p-4 border border-purple-100 text-left">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-purple-700">Daily Self-Care Loop</span>
                  <span className="rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-sky-700">
                    +25 XP · +20 Coins
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-[#F3E8FF]/70 p-2.5">
                    <p className="font-bold text-[#1E1B4B]">1. Check In</p>
                    <p className="text-slate-500 mt-0.5">Mood + note</p>
                  </div>
                  <div className="rounded-xl bg-[#E0F2FE]/70 p-2.5">
                    <p className="font-bold text-[#1E1B4B]">2. Reflect</p>
                    <p className="text-slate-500 mt-0.5">AI CBT tip</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-2.5">
                    <p className="font-bold text-[#1E1B4B]">3. Evolve</p>
                    <p className="text-slate-500 mt-0.5">Pet grows!</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
            Everything you need between classes, deadlines, and late nights
          </h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="glass-card rounded-2xl p-6 transition hover:-translate-y-1">
                <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${f.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-[#1E1B4B]">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
