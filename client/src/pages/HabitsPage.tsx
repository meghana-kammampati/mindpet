import React, { useEffect, useState } from "react";
import {
  Flame,
  Trophy,
  Plus,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Moon,
} from "lucide-react";
import { apiRequest, getLocalDateKey } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Habit, Pet } from "../types";

export function HabitsPage() {
  const { setPet } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("wellness");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sleepValues, setSleepValues] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");

  const loadHabits = async () => {
    try {
      const res = await apiRequest<{ habits: Habit[] }>(
        `/api/habits?dateKey=${getLocalDateKey()}`
      );
      setHabits(res.habits);
      const nextSleep: Record<string, string> = {};
      for (const h of res.habits) {
        if (h.isSleepTracker) {
          nextSleep[h.id] = h.todayValue !== null ? String(h.todayValue) : "7.5";
        }
      }
      setSleepValues(nextSleep);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadHabits();
  }, []);

  const handleSaveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      if (editingId) {
        await apiRequest(`/api/habits/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({ title: title.trim(), category }),
        });
        setToast("Habit updated.");
      } else {
        await apiRequest("/api/habits", {
          method: "POST",
          body: JSON.stringify({ title: title.trim(), category }),
        });
        setToast("Habit created!");
      }
      setTitle("");
      setEditingId(null);
      await loadHabits();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Failed to save habit.");
    }
  };

  const handleToggle = async (habit: Habit) => {
    try {
      const res = await apiRequest<{ action: string; pet: Pet | null }>(
        `/api/habits/${habit.id}/checkin`,
        {
          method: "POST",
          body: JSON.stringify({
            dateKey: getLocalDateKey(),
            completed: !habit.completedToday,
          }),
        }
      );
      if (res.pet) {
        setPet(res.pet);
        setToast(`Checked in "${habit.title}"! +15 XP & +10 Coins`);
      }
      await loadHabits();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSleepSave = async (habit: Habit) => {
    const hrs = Number(sleepValues[habit.id]);
    if (Number.isNaN(hrs) || hrs < 0 || hrs > 24) {
      setToast("Please enter sleep hours between 0 and 24.");
      return;
    }
    try {
      const res = await apiRequest<{ action: string; pet: Pet | null }>(
        `/api/habits/${habit.id}/checkin`,
        {
          method: "POST",
          body: JSON.stringify({
            dateKey: getLocalDateKey(),
            completed: true,
            value: hrs,
          }),
        }
      );
      if (res.pet) {
        setPet(res.pet);
        setToast(`Logged ${hrs} hrs of sleep! +15 XP & +10 Coins`);
      } else {
        setToast(`Updated today's sleep log to ${hrs} hrs.`);
      }
      await loadHabits();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/habits/${id}`, { method: "DELETE" });
      await loadHabits();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
          Habit &amp; Sleep Tracker
        </h1>
        <p className="text-sm text-slate-600">
          Build daily consistency with accurate streaks, sleep logging, and weekly/monthly
          progress bars.
        </p>
      </div>

      {toast && (
        <div className="rounded-xl border border-purple-200 bg-[#F3E8FF]/80 px-4 py-2.5 text-xs font-semibold text-purple-900">
          {toast}
        </div>
      )}

      {/* Add / Edit Habit */}
      <form
        onSubmit={handleSaveHabit}
        className="glass-card rounded-2xl p-5 flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a daily habit (e.g., Drink 2L water, 15-min walk, No screens at 11pm)"
          className="flex-1 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#A855F7]"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm outline-none"
        >
          <option value="wellness">Wellness</option>
          <option value="study">Study</option>
          <option value="movement">Movement</option>
          <option value="sleep">Sleep</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          {editingId ? "Update Habit" : "Add Habit"}
        </button>
      </form>

      {/* Habits List */}
      <div className="space-y-4">
        {habits.map((habit) => (
          <div
            key={habit.id}
            className="glass-card rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {habit.isSleepTracker ? (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Moon className="h-5 w-5" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleToggle(habit)}
                    aria-label={`Toggle ${habit.title}`}
                    className="transition hover:scale-105"
                  >
                    {habit.completedToday ? (
                      <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                    ) : (
                      <Circle className="h-8 w-8 text-slate-300" />
                    )}
                  </button>
                )}

                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-base text-[#1E1B4B]">{habit.title}</h2>
                    <span className="rounded-full bg-[#F3E8FF] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-purple-700">
                      {habit.category}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-orange-600">
                      <Flame className="h-3.5 w-3.5" />
                      Current streak: {habit.currentStreak}d
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <Trophy className="h-3.5 w-3.5" />
                      Longest: {habit.longestStreak}d
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {habit.isSleepTracker && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="24"
                      value={sleepValues[habit.id] ?? "7.5"}
                      onChange={(e) =>
                        setSleepValues((prev) => ({ ...prev, [habit.id]: e.target.value }))
                      }
                      className="w-20 rounded-xl border border-purple-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-center"
                    />
                    <span className="text-xs text-slate-500">hrs</span>
                    <button
                      type="button"
                      onClick={() => handleSleepSave(habit)}
                      className="rounded-xl bg-[#A855F7] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#9333EA]"
                    >
                      {habit.completedToday ? "Update Sleep" : "Log Sleep"}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEditingId(habit.id);
                    setTitle(habit.title);
                    setCategory(habit.category);
                  }}
                  aria-label="Edit habit"
                  className="rounded-lg p-2 text-slate-400 hover:bg-purple-50 hover:text-purple-700"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {!habit.isSleepTracker && (
                  <button
                    type="button"
                    onClick={() => handleDelete(habit.id)}
                    aria-label="Delete habit"
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Weekly & Monthly Visual Progress Bars + 7-day Dots */}
            <div className="grid gap-4 sm:grid-cols-3 pt-1">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Weekly Progress</span>
                  <span>{habit.weeklyRate}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-purple-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#38BDF8]"
                    style={{ width: `${habit.weeklyRate}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Monthly Progress (30d)</span>
                  <span>{habit.monthlyRate}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-sky-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-emerald-400"
                    style={{ width: `${habit.monthlyRate}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-1">
                {habit.weeklyHistory.map((d) => (
                  <div key={d.dateKey} className="flex flex-col items-center gap-1">
                    <span
                      title={`${d.dateKey}${d.value !== null ? `: ${d.value} hrs` : ""}`}
                      className={`h-6 w-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                        d.completed
                          ? "bg-emerald-500 text-white"
                          : "bg-purple-100/70 text-slate-400"
                      }`}
                    >
                      {d.value !== null ? d.value : d.dateKey.slice(8)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
