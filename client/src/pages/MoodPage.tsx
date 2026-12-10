import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Trash2,
  BrainCircuit,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { apiRequest, getLocalDateKey } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { SafetyBanner } from "../components/SafetyBanner";
import type { AiPipelineResult, CrisisResource, MoodEntry, Pet } from "../types";

const MOOD_OPTIONS: { label: MoodEntry["mood"]; emoji: string; color: string }[] = [
  { label: "Happy", emoji: "😊", color: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  { label: "Calm", emoji: "😌", color: "border-sky-300 bg-sky-50 text-sky-800" },
  { label: "Neutral", emoji: "😐", color: "border-slate-300 bg-slate-50 text-slate-700" },
  { label: "Sad", emoji: "😢", color: "border-indigo-300 bg-indigo-50 text-indigo-800" },
  { label: "Anxious", emoji: "😰", color: "border-amber-300 bg-amber-50 text-amber-800" },
  { label: "Stressed", emoji: "😫", color: "border-rose-300 bg-rose-50 text-rose-800" },
];

const QUICK_TRIGGERS = ["Exams", "Sleep", "Deadlines", "Social", "Family", "Finances"];

export function MoodPage() {
  const { setPet } = useAuth();
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [todaysEntry, setTodaysEntry] = useState<MoodEntry | null>(null);
  const [selectedMood, setSelectedMood] = useState<MoodEntry["mood"]>("Calm");
  const [note, setNote] = useState("");
  const [triggers, setTriggers] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [pipeline, setPipeline] = useState<AiPipelineResult | null>(null);
  const [crisisResources, setCrisisResources] = useState<CrisisResource[]>([]);

  const loadMoods = async () => {
    try {
      const todayKey = getLocalDateKey();
      const res = await apiRequest<{
        todayKey: string;
        todaysEntry: MoodEntry | null;
        entries: MoodEntry[];
      }>(`/api/mood?dateKey=${todayKey}`);
      setEntries(res.entries);
      setTodaysEntry(res.todaysEntry);
      if (res.todaysEntry) {
        setSelectedMood(res.todaysEntry.mood);
        setNote(res.todaysEntry.note || "");
        setTriggers(res.todaysEntry.triggers || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadMoods();
  }, []);

  const toggleTrigger = (t: string) => {
    setTriggers((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage("");
    setPipeline(null);
    setCrisisResources([]);
    try {
      const res = await apiRequest<{
        entry: MoodEntry;
        isUpdate: boolean;
        pet: Pet;
        pipeline: AiPipelineResult;
        crisisResources: CrisisResource[];
      }>("/api/mood", {
        method: "POST",
        body: JSON.stringify({
          mood: selectedMood,
          note,
          triggers,
          dateKey: getLocalDateKey(),
        }),
      });
      setPet(res.pet);
      setPipeline(res.pipeline);
      setCrisisResources(res.crisisResources || []);
      setStatusMessage(
        res.isUpdate
          ? "Updated today's mood check-in (+5 XP)."
          : "Mood check-in saved! Earned +20 XP & +15 Coins."
      );
      await loadMoods();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to save check-in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/mood/${id}`, { method: "DELETE" });
      await loadMoods();
    } catch (err) {
      console.error(err);
    }
  };

  const chartData = entries
    .slice()
    .reverse()
    .slice(-14)
    .map((e) => ({
      date: e.dateKey.slice(5),
      score: e.moodScore,
      mood: e.mood,
    }));

  const showSafety =
    Boolean(pipeline?.safetyTriggered) ||
    Boolean(todaysEntry?.safetyTriggered && crisisResources.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
          30-Second Mood Check-in
        </h1>
        <p className="text-sm text-slate-600">
          One quick check-in per day (you can update today&apos;s mood anytime without duplicates).
        </p>
      </div>

      {(showSafety || crisisResources.length > 0) && (
        <SafetyBanner resources={crisisResources} />
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Check-in Form */}
        <form
          onSubmit={handleSubmit}
          className="glass-card rounded-2xl p-6 space-y-5 lg:col-span-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E1B4B]">How are you feeling right now?</h2>
            {todaysEntry && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-semibold text-purple-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Logged today ({todaysEntry.mood}) — editing updates today
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {MOOD_OPTIONS.map((m) => {
              const active = selectedMood === m.label;
              return (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => setSelectedMood(m.label)}
                  className={`flex flex-col items-center rounded-2xl border-2 p-3 transition ${
                    active
                      ? `${m.color} shadow-sm scale-[1.03]`
                      : "border-purple-100 bg-white hover:border-purple-200"
                  }`}
                >
                  <span className="text-2xl">{m.emoji}</span>
                  <span className="mt-1 text-xs font-bold">{m.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Triggers / Context (Optional)
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_TRIGGERS.map((t) => {
                const active = triggers.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTrigger(t)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                      active
                        ? "border-[#A855F7] bg-[#A855F7] text-white"
                        : "border-purple-200 bg-white text-slate-600 hover:bg-[#F3E8FF]/60"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Quick Note (Encrypted at rest)
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What's on your mind? (e.g., Nervous about tomorrow's midterm, grabbed tea with a friend...)"
              className="mt-1.5 w-full rounded-xl border border-purple-200 bg-white p-3 text-sm outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-purple-200"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {submitting
                ? "Saving & Running AI Pipeline..."
                : todaysEntry
                ? "Update Today's Mood"
                : "Save Mood Check-in"}
            </button>
            {statusMessage && (
              <span className="text-xs font-semibold text-emerald-700">{statusMessage}</span>
            )}
          </div>

          {/* 3-Step AI Pipeline Output */}
          {pipeline && (
            <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-[#F3E8FF]/70 to-[#E0F2FE]/60 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-purple-800">
                <BrainCircuit className="h-4 w-4" />
                MindPet 3-Step AI Pipeline
              </div>
              {pipeline.ranAi ? (
                <div className="space-y-2 text-sm text-[#1E1B4B]">
                  {pipeline.sentiment && (
                    <p>
                      <span className="font-bold">Step A · Mood Analyser:</span>{" "}
                      {pipeline.sentiment} — {pipeline.patterns}
                    </p>
                  )}
                  <p>
                    <span className="font-bold">Step B · Safety Guard:</span>{" "}
                    {pipeline.safetyTriggered
                      ? "Distress indicators detected — crisis support surfaced above."
                      : "Checked — no severe crisis risk detected."}
                  </p>
                  {pipeline.tip && (
                    <p className="rounded-xl bg-white/90 p-3 text-sm border border-purple-100">
                      <span className="font-bold text-[#9333EA]">Step C · AI Coach Tip: </span>
                      {pipeline.tip}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    {pipeline.aiStatus?.message ||
                      pipeline.aiStatus?.skippedReason ||
                      "AI analysis unavailable."}
                  </span>
                </div>
              )}
            </div>
          )}
        </form>

        {/* Live Chart */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-2 flex flex-col">
          <h2 className="text-base font-bold text-[#1E1B4B]">Mood Trend</h2>
          <p className="text-xs text-slate-500">Updates automatically with every check-in</p>
          {chartData.length === 0 ? (
            <div className="mt-4 flex-1 flex items-center justify-center rounded-xl border border-dashed border-purple-200 p-6 text-center text-xs text-slate-500">
              Submit your first mood check-in to plot your live chart.
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[1, 6]} ticks={[1, 2, 3, 4, 5, 6]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#A855F7"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#A855F7" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Entry History */}
      <div className="glass-card rounded-2xl p-6">
        <h2 className="text-base font-bold text-[#1E1B4B] mb-4">Check-in History</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-slate-500">No check-ins yet.</p>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => {
              const emoji = MOOD_OPTIONS.find((m) => m.label === entry.mood)?.emoji || "🙂";
              return (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 rounded-2xl border border-purple-100 bg-white/85 p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xl">{emoji}</span>
                      <span className="font-bold text-[#1E1B4B]">{entry.mood}</span>
                      <span className="rounded-full bg-[#F3E8FF] px-2.5 py-0.5 text-xs font-medium text-purple-700">
                        {entry.dateKey}
                      </span>
                      {entry.triggers.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-[#E0F2FE] px-2 py-0.5 text-[11px] font-medium text-sky-800"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    {entry.note && <p className="text-sm text-slate-600">{entry.note}</p>}
                    {entry.aiTip && (
                      <p className="text-xs text-purple-800 bg-[#F3E8FF]/50 rounded-lg px-2.5 py-1.5">
                        <span className="font-semibold">AI Coach:</span> {entry.aiTip}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    aria-label="Delete mood entry"
                    className="self-start rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
