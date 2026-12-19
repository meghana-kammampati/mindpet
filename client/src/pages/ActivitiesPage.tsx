import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Wind,
  Sparkles,
  Eye,
  Brain,
  Heart,
  StretchHorizontal,
  Play,
  Pause,
  CheckCircle2,
  RotateCcw,
  Volume2,
  VolumeX,
  Bell,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Pet } from "../types";

type ActivityId =
  | "box-breathing"
  | "meditation"
  | "grounding"
  | "cbt-reflection"
  | "gratitude"
  | "desk-break";

interface ActivityLogItem {
  id: string;
  activityType: ActivityId;
  durationSeconds: number;
  payload: Record<string, unknown> | null;
  xpEarned: number;
  coinsEarned: number;
  createdAt: string;
}

const ACTIVITIES: {
  id: ActivityId;
  title: string;
  subtitle: string;
  reward: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: "box-breathing",
    title: "Box Breathing",
    subtitle: "4-4-4-4 Inhale, Hold, Exhale, Hold",
    reward: "+20 XP · +15 Coins",
    icon: Wind,
    accent: "bg-sky-50 text-sky-600",
  },
  {
    id: "meditation",
    title: "Guided Meditation",
    subtitle: "Ambient ring & calm step prompts",
    reward: "+25 XP · +20 Coins",
    icon: Sparkles,
    accent: "bg-[#F3E8FF] text-[#9333EA]",
  },
  {
    id: "grounding",
    title: "Grounding 5-4-3-2-1",
    subtitle: "Sensory reset checklist for anxiety",
    reward: "+20 XP · +15 Coins",
    icon: Eye,
    accent: "bg-emerald-50 text-emerald-600",
  },
  {
    id: "cbt-reflection",
    title: "CBT Guided Reflection",
    subtitle: "Reframe automatic thoughts gently",
    reward: "+30 XP · +25 Coins",
    icon: Brain,
    accent: "bg-indigo-50 text-indigo-600",
  },
  {
    id: "gratitude",
    title: "Gratitude Practice",
    subtitle: "Log 3 small wins or bright spots",
    reward: "+25 XP · +20 Coins",
    icon: Heart,
    accent: "bg-rose-50 text-rose-600",
  },
  {
    id: "desk-break",
    title: "Short Desk Break",
    subtitle: "Guided study stretch routine",
    reward: "+20 XP · +15 Coins",
    icon: StretchHorizontal,
    accent: "bg-amber-50 text-amber-600",
  },
];

const GROUNDING_STEPS = [
  { count: 5, sense: "Things you can SEE around you right now" },
  { count: 4, sense: "Things you can physically TOUCH (desk, sweater, floor)" },
  { count: 3, sense: "Sounds you can HEAR in the background" },
  { count: 2, sense: "Scents you can SMELL (or favorite calming scent)" },
  { count: 1, sense: "Thing you can TASTE or appreciate right now" },
];

const MEDITATION_PROMPTS = [
  "Rest your shoulders away from your ears and soften your jaw.",
  "Notice the natural rise and fall of your breath without forcing it.",
  "If a thought about deadlines pops up, gently label it 'thinking' and return to your breath.",
  "Feel the weight of your body supported by your chair or bed.",
];

const DESK_STRETCHES = [
  { title: "Slow Neck Rolls", seconds: 20, instruction: "Gently tilt ear to shoulder, rolling half-circles side to side." },
  { title: "Shoulder Shrug & Drop", seconds: 20, instruction: "Inhale shoulders up toward ears for 4s, then exhale and drop completely." },
  { title: "Seated Spine Twist", seconds: 20, instruction: "Place right hand on left knee, sit tall, and twist gently each side." },
  { title: "Wrist & Eye Reset", seconds: 20, instruction: "Flex wrists gently and look 20 feet away from your screen." },
];

export function ActivitiesPage() {
  const { setPet } = useAuth();
  const [selected, setSelected] = useState<ActivityId>("box-breathing");
  const [status, setStatus] = useState<"idle" | "running" | "paused">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [meditationCompleteNotice, setMeditationCompleteNotice] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeNodesRef = useRef<OscillatorNode[]>([]);
  const chimeFiredRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const stopScheduledChimes = () => {
    for (const osc of activeNodesRef.current) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillators
      }
    }
    activeNodesRef.current = [];
  };

  const ensureAudioContext = async (): Promise<AudioContext | null> => {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const playMeditationChime = async (force = false) => {
    if (!force && !soundEnabledRef.current) return;
    const ctx = await ensureAudioContext();
    if (!ctx) return;

    stopScheduledChimes();
    // Soft C5 -> E5 -> G5 warm singing-bowl chime sequence
    const notes = [523.25, 659.25, 783.99];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const startAt = now + idx * 0.45;
      const duration = 2.0;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.16, startAt + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startAt);
      osc.stop(startAt + duration + 0.05);
      osc.onended = () => {
        activeNodesRef.current = activeNodesRef.current.filter((n) => n !== osc);
      };
      activeNodesRef.current.push(osc);
    });
  };

  // Timed activity targets (seconds)
  const BOX_BREATHING_TOTAL = 64; // 4 full 4-4-4-4 cycles
  const MEDITATION_TOTAL = 120;
  const DESK_BREAK_TOTAL = DESK_STRETCHES.reduce((sum, s) => sum + s.seconds, 0);

  const activeTargetSeconds =
    selected === "box-breathing"
      ? BOX_BREATHING_TOTAL
      : selected === "meditation"
      ? MEDITATION_TOTAL
      : selected === "desk-break"
      ? DESK_BREAK_TOTAL
      : null;

  // Box Breathing phase
  const breathCycle = elapsed % 16;
  const breathPhase =
    breathCycle < 4
      ? "Inhale"
      : breathCycle < 8
      ? "Hold"
      : breathCycle < 12
      ? "Exhale"
      : "Hold";
  const boxBreathingDone = elapsed >= BOX_BREATHING_TOTAL;

  // Meditation timer (120s)
  const meditationRemaining = Math.max(0, MEDITATION_TOTAL - elapsed);
  const meditationPromptIndex = Math.min(
    MEDITATION_PROMPTS.length - 1,
    Math.floor(elapsed / 30)
  );

  // Grounding checklist
  const [groundingChecked, setGroundingChecked] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);

  // CBT Reflection
  const [cbtAutoThought, setCbtAutoThought] = useState("");
  const [cbtEvidence, setCbtEvidence] = useState("");
  const [cbtBalanced, setCbtBalanced] = useState("");

  // Gratitude
  const [gratitudeItems, setGratitudeItems] = useState(["", "", ""]);

  // Desk Break
  const stretchIndex = Math.min(DESK_STRETCHES.length - 1, Math.floor(elapsed / 20));
  const stretchStepRemaining =
    elapsed >= DESK_BREAK_TOTAL ? 0 : 20 - (elapsed % 20);

  const isActivityCompleted =
    selected === "box-breathing"
      ? elapsed >= BOX_BREATHING_TOTAL
      : selected === "meditation"
      ? elapsed >= MEDITATION_TOTAL
      : selected === "desk-break"
      ? elapsed >= DESK_BREAK_TOTAL
      : selected === "grounding"
      ? groundingChecked.every(Boolean)
      : selected === "cbt-reflection"
      ? Boolean(
          cbtAutoThought.trim() && cbtEvidence.trim() && cbtBalanced.trim()
        )
      : selected === "gratitude"
      ? gratitudeItems.every((item) => item.trim().length > 0)
      : false;

  const completionHint =
    selected === "box-breathing"
      ? isActivityCompleted
        ? "4 breathing cycles complete — ready to claim!"
        : `Complete all 4 cycles (${Math.max(0, BOX_BREATHING_TOTAL - elapsed)}s left) to claim`
      : selected === "meditation"
      ? isActivityCompleted
        ? "Meditation complete — ready to claim!"
        : `Finish the 2-min meditation timer (${meditationRemaining}s left) to claim`
      : selected === "desk-break"
      ? isActivityCompleted
        ? "All 4 stretches complete — ready to claim!"
        : `Complete all 4 stretch steps (${Math.max(0, DESK_BREAK_TOTAL - elapsed)}s left) to claim`
      : selected === "grounding"
      ? isActivityCompleted
        ? "All 5 sensory anchors checked — ready to claim!"
        : `Check all 5 sensory steps (${groundingChecked.filter(Boolean).length}/5) to claim`
      : selected === "cbt-reflection"
      ? isActivityCompleted
        ? "Reflection complete — ready to claim!"
        : "Complete all 3 CBT reflection prompts to claim"
      : isActivityCompleted
      ? "All 3 gratitude items filled — ready to claim!"
      : `Fill all 3 gratitude items (${gratitudeItems.filter((i) => i.trim()).length}/3) to claim`;

  const loadLogs = async () => {
    try {
      const res = await apiRequest<{ logs: ActivityLogItem[] }>("/api/activities");
      setLogs(res.logs);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadLogs();
    return () => {
      stopScheduledChimes();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (status !== "running") return;
    const id = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (activeTargetSeconds !== null && next >= activeTargetSeconds) {
          return activeTargetSeconds;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [status, activeTargetSeconds]);

  useEffect(() => {
    if (activeTargetSeconds === null || elapsed < activeTargetSeconds) return;
    if (status === "running") {
      setStatus("idle");
    }
    if (selected === "meditation" && !chimeFiredRef.current) {
      chimeFiredRef.current = true;
      setMeditationCompleteNotice(true);
      void playMeditationChime(false);
    }
  }, [elapsed, activeTargetSeconds, status, selected]);

  const selectActivity = (id: ActivityId) => {
    stopScheduledChimes();
    chimeFiredRef.current = false;
    setMeditationCompleteNotice(false);
    setSelected(id);
    setStatus("idle");
    setElapsed(0);
    setToast("");
  };

  const handleComplete = async () => {
    if (!isActivityCompleted || submitting) return;
    let payload: Record<string, unknown> | null = null;

    if (selected === "grounding") {
      payload = { checkedCount: groundingChecked.filter(Boolean).length };
    } else if (selected === "cbt-reflection") {
      if (!cbtAutoThought.trim() || !cbtEvidence.trim() || !cbtBalanced.trim()) {
        setToast("Please complete all 3 CBT reflection prompts first.");
        return;
      }
      payload = {
        automaticThought: cbtAutoThought.trim(),
        evidence: cbtEvidence.trim(),
        balancedThought: cbtBalanced.trim(),
      };
    } else if (selected === "gratitude") {
      const cleaned = gratitudeItems.map((i) => i.trim()).filter(Boolean);
      if (cleaned.length < 3) {
        setToast("Please enter all 3 gratitude items before completing.");
        return;
      }
      payload = { items: cleaned };
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ log: ActivityLogItem; pet: Pet }>("/api/activities", {
        method: "POST",
        body: JSON.stringify({
          activityType: selected,
          durationSeconds: Math.max(10, elapsed),
          payload,
        }),
      });
      setPet(res.pet);
      setToast(
        `Completed! Earned +${res.log.xpEarned} XP & +${res.log.coinsEarned} Coins!`
      );
      setStatus("idle");
      setElapsed(0);
      stopScheduledChimes();
      chimeFiredRef.current = false;
      setMeditationCompleteNotice(false);
      if (selected === "cbt-reflection") {
        setCbtAutoThought("");
        setCbtEvidence("");
        setCbtBalanced("");
      }
      if (selected === "gratitude") {
        setGratitudeItems(["", "", ""]);
      }
      if (selected === "grounding") {
        setGroundingChecked([false, false, false, false, false]);
      }
      await loadLogs();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Failed to save activity.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeMeta = ACTIVITIES.find((a) => a.id === selected)!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
          Self-Care &amp; CBT Activities
        </h1>
        <p className="text-sm text-slate-600">
          Pick a guided practice to reset your nervous system and earn XP &amp; Coins.
        </p>
      </div>

      {/* Selector Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACTIVITIES.map((act) => {
          const Icon = act.icon;
          const isSelected = selected === act.id;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => selectActivity(act.id)}
              className={`rounded-2xl border-2 p-4 text-left transition ${
                isSelected
                  ? "border-[#A855F7] bg-white shadow-md"
                  : "border-purple-100 bg-white/80 hover:border-purple-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${act.accent}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#F3E8FF] px-2.5 py-0.5 text-[11px] font-bold text-purple-700">
                  {act.reward}
                </span>
              </div>
              <h2 className="mt-3 font-bold text-[#1E1B4B]">{act.title}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{act.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Interactive Stage */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-100 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#1E1B4B]">{activeMeta.title}</h2>
            <p className="text-xs text-slate-500">{activeMeta.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selected === "meditation" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (!next) {
                      stopScheduledChimes();
                    } else {
                      void ensureAudioContext();
                    }
                  }}
                  aria-label={soundEnabled ? "Mute completion chime" : "Unmute completion chime"}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-purple-800 hover:bg-purple-50"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-[#A855F7]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  {soundEnabled ? "Sound On" : "Muted"}
                </button>
                <button
                  type="button"
                  onClick={() => void playMeditationChime(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-purple-50"
                >
                  <Bell className="h-3.5 w-3.5 text-[#A855F7]" />
                  Test Sound
                </button>
              </>
            )}
            {status === "idle" && (
              <button
                type="button"
                disabled={activeTargetSeconds !== null && elapsed >= activeTargetSeconds}
                onClick={() => {
                  if (selected === "meditation") {
                    chimeFiredRef.current = false;
                    setMeditationCompleteNotice(false);
                    if (soundEnabled) {
                      void ensureAudioContext();
                    }
                  }
                  setStatus("running");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#9333EA] disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Play className="h-3.5 w-3.5" />
                Start
              </button>
            )}
            {status === "running" && (
              <button
                type="button"
                onClick={() => setStatus("paused")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-600"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </button>
            )}
            {status === "paused" && (
              <button
                type="button"
                onClick={() => {
                  if (selected === "meditation" && soundEnabled) {
                    void ensureAudioContext();
                  }
                  setStatus("running");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#9333EA]"
              >
                <Play className="h-3.5 w-3.5" />
                Resume
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopScheduledChimes();
                chimeFiredRef.current = false;
                setMeditationCompleteNotice(false);
                setStatus("idle");
                setElapsed(0);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-purple-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              disabled={!isActivityCompleted || submitting}
              onClick={handleComplete}
              title={completionHint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-600 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {submitting ? "Claiming..." : "Complete & Claim"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-purple-700">{completionHint}</p>
          {selected === "meditation" && meditationCompleteNotice && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
              <Bell className="h-3.5 w-3.5" />
              Session complete!
            </span>
          )}
        </div>

        {toast && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-800">
            {toast}
          </div>
        )}

        {/* 1. BOX BREATHING */}
        {selected === "box-breathing" && (
          <div className="flex flex-col items-center py-6 text-center">
            <p className="mb-6 max-w-md text-sm text-slate-600">
              Follow the circle for 4 seconds each: Inhale deeply, hold gently, exhale slowly,
              and pause.
            </p>
            <div className="relative flex h-56 w-56 items-center justify-center">
              <motion.div
                animate={{
                  scale:
                    status !== "running"
                      ? 1
                      : breathPhase === "Inhale"
                      ? 1.35
                      : breathPhase === "Hold" && breathCycle < 8
                      ? 1.35
                      : breathPhase === "Exhale"
                      ? 0.85
                      : 0.85,
                }}
                transition={{ duration: 1, ease: "easeInOut" }}
                className="flex h-36 w-36 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#A855F7] to-[#38BDF8] text-white shadow-xl"
              >
                <span className="text-lg font-extrabold">
                  {boxBreathingDone
                    ? "Done!"
                    : status === "idle"
                    ? "Ready"
                    : breathPhase}
                </span>
                <span className="text-xs opacity-90">
                  {boxBreathingDone
                    ? "Claim XP"
                    : status === "idle"
                    ? "Press Start"
                    : `${4 - (breathCycle % 4)}s`}
                </span>
              </motion.div>
            </div>
            <p className="mt-4 text-xs font-semibold text-purple-700">
              Cycle {Math.min(4, Math.floor(elapsed / 16) + 1)} of 4 · {elapsed}s /{" "}
              {BOX_BREATHING_TOTAL}s
            </p>
          </div>
        )}

        {/* 2. GUIDED MEDITATION */}
        {selected === "meditation" && (
          <div className="flex flex-col items-center py-4 text-center space-y-5">
            <div className="relative flex h-48 w-48 items-center justify-center">
              <svg className="h-48 w-48 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" stroke="#F3E8FF" strokeWidth="8" fill="none" />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  stroke="#A855F7"
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={326.7}
                  strokeDashoffset={
                    326.7 * (1 - Math.min(1, elapsed / MEDITATION_TOTAL))
                  }
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-2xl font-extrabold text-[#1E1B4B]">
                  {Math.floor(meditationRemaining / 60)}:
                  {String(meditationRemaining % 60).padStart(2, "0")}
                </p>
                <p className="text-xs text-slate-500">2-min calm timer</p>
              </div>
            </div>
            <div className="max-w-lg rounded-2xl bg-[#F3E8FF]/60 p-4 text-sm font-medium text-[#1E1B4B]">
              {MEDITATION_PROMPTS[meditationPromptIndex]}
            </div>
          </div>
        )}

        {/* 3. GROUNDING 5-4-3-2-1 */}
        {selected === "grounding" && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Press Start and check off each sensory anchor slowly to pull your mind back to the
              present room:
            </p>
            {GROUNDING_STEPS.map((step, idx) => (
              <label
                key={step.count}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                  groundingChecked[idx]
                    ? "border-emerald-300 bg-emerald-50/70"
                    : "border-purple-100 bg-white"
                }`}
              >
                <input
                  type="checkbox"
                  checked={groundingChecked[idx]}
                  onChange={() =>
                    setGroundingChecked((prev) =>
                      prev.map((v, i) => (i === idx ? !v : v))
                    )
                  }
                  className="h-5 w-5 accent-emerald-600"
                />
                <div>
                  <span className="font-extrabold text-[#9333EA] mr-2">{step.count}</span>
                  <span className="text-sm font-medium text-[#1E1B4B]">{step.sense}</span>
                </div>
              </label>
            ))}
          </div>
        )}

        {/* 4. CBT GUIDED REFLECTION */}
        {selected === "cbt-reflection" && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Walk through this 3-step CBT thought record to challenge harsh self-talk, then click
              Complete &amp; Claim to save it privately:
            </p>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">
                1. Automatic Thought (What stressed or upset you?)
              </label>
              <textarea
                rows={2}
                value={cbtAutoThought}
                onChange={(e) => setCbtAutoThought(e.target.value)}
                placeholder="e.g., If I bomb this quiz, my whole semester is ruined."
                className="mt-1 w-full rounded-xl border border-purple-200 bg-white p-3 text-sm outline-none focus:border-[#A855F7]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">
                2. Evidence For &amp; Against
              </label>
              <textarea
                rows={2}
                value={cbtEvidence}
                onChange={(e) => setCbtEvidence(e.target.value)}
                placeholder="e.g., It's only 5% of my grade and I recovered after a rough quiz last term."
                className="mt-1 w-full rounded-xl border border-purple-200 bg-white p-3 text-sm outline-none focus:border-[#A855F7]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">
                3. Balanced, Kinder Thought
              </label>
              <textarea
                rows={2}
                value={cbtBalanced}
                onChange={(e) => setCbtBalanced(e.target.value)}
                placeholder="e.g., One quiz doesn't define my semester. I'll review the missed topics and ask for help."
                className="mt-1 w-full rounded-xl border border-purple-200 bg-white p-3 text-sm outline-none focus:border-[#A855F7]"
              />
            </div>
          </div>
        )}

        {/* 5. GRATITUDE PRACTICE */}
        {selected === "gratitude" && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Write 3 specific things—big or tiny—you&apos;re grateful for today:
            </p>
            {gratitudeItems.map((val, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF] text-xs font-bold text-purple-700">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={val}
                  onChange={(e) =>
                    setGratitudeItems((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder={
                    idx === 0
                      ? "e.g., Warm coffee before morning lecture"
                      : idx === 1
                      ? "e.g., A friend texting me a meme"
                      : "e.g., Finishing an assignment early"
                  }
                  className="w-full rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#A855F7]"
                />
              </div>
            ))}
          </div>
        )}

        {/* 6. SHORT DESK BREAK */}
        {selected === "desk-break" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-[#F3E8FF]/80 to-[#E0F2FE]/80 p-6 text-center">
              <p className="text-xs font-bold uppercase tracking-wide text-purple-700">
                Step {stretchIndex + 1} of {DESK_STRETCHES.length} · {stretchStepRemaining}s
              </p>
              <h3 className="mt-1 text-xl font-extrabold text-[#1E1B4B]">
                {DESK_STRETCHES[stretchIndex].title}
              </h3>
              <p className="mt-2 text-sm text-slate-700">
                {DESK_STRETCHES[stretchIndex].instruction}
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              {DESK_STRETCHES.map((s, idx) => (
                <div
                  key={s.title}
                  className={`rounded-xl border p-3 text-xs ${
                    idx === stretchIndex
                      ? "border-[#A855F7] bg-[#F3E8FF]/60 font-bold text-[#1E1B4B]"
                      : idx < stretchIndex
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-purple-100 bg-white text-slate-500"
                  }`}
                >
                  {s.title}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Completed History */}
      <div className="glass-card rounded-2xl p-6">
        <h2 className="text-base font-bold text-[#1E1B4B] mb-3">
          Recent Activity &amp; Reflection History ({logs.length})
        </h2>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">
            Complete any self-care activity above to log your progress.
          </p>
        ) : (
          <div className="space-y-2.5">
            {logs.slice(0, 10).map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-purple-100 bg-white/85 p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold capitalize text-[#1E1B4B]">
                    {log.activityType.replace("-", " ")}
                  </span>
                  <span className="text-xs font-semibold text-purple-700">
                    +{log.xpEarned} XP · +{log.coinsEarned} Coins ·{" "}
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
                {log.payload && "balancedThought" in log.payload && (
                  <p className="mt-1.5 text-xs text-slate-600">
                    <span className="font-semibold">Balanced Thought: </span>
                    {String(log.payload.balancedThought)}
                  </p>
                )}
                {log.payload && Array.isArray(log.payload.items) && (
                  <p className="mt-1.5 text-xs text-slate-600">
                    <span className="font-semibold">Grateful for: </span>
                    {(log.payload.items as string[]).join(" · ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
