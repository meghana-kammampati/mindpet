import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Flame,
  Coins,
  Sparkles,
  Smile,
  CheckCircle2,
  Circle,
  ArrowRight,
  BookLock,
  MessageCircleHeart,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { apiRequest, getLocalDateKey } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { MindPetAvatar } from "../components/pet/MindPetAvatar";
import type { Habit, MoodEntry, Pet } from "../types";

interface DashboardData {
  pet: Pet;
  todayKey: string;
  todaysMood: MoodEntry | null;
  weeklyMoods: { dateKey: string; mood: string; moodScore: number }[];
  habits: Habit[];
  stats: {
    topStreak: number;
    habitsCompletedToday: number;
    totalHabits: number;
    activitiesToday: number;
    journalCount: number;
  };
}

export function DashboardPage() {
  const { user, setPet } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const todayKey = getLocalDateKey();
      const res = await apiRequest<DashboardData>(`/api/dashboard?dateKey=${todayKey}`);
      setData(res);
      if (res.pet) setPet(res.pet);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const toggleQuickHabit = async (habitId: string) => {
    try {
      const res = await apiRequest<{ pet: Pet | null }>(`/api/habits/${habitId}/checkin`, {
        method: "POST",
        body: JSON.stringify({ dateKey: getLocalDateKey() }),
      });
      if (res.pet) setPet(res.pet);
      await loadDashboard();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-2xl bg-white/70 animate-pulse" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-44 rounded-2xl bg-white/70 animate-pulse" />
          <div className="h-44 rounded-2xl bg-white/70 animate-pulse" />
          <div className="h-44 rounded-2xl bg-white/70 animate-pulse" />
        </div>
      </div>
    );
  }

  const { pet, todaysMood, weeklyMoods, habits, stats } = data;
  const xpIntoLevel = pet.xp % 100;

  return (
    <div className="space-y-6">
      {/* Welcome Banner + XP Bar */}
      <div className="glass-card rounded-2xl p-6 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-purple-600">
            Daily Wellness Hub
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
            Hey {user?.name}, how&apos;s your headspace today?
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Small check-ins build momentum. Every step nourishes {pet.name}.
          </p>
        </div>

        <div className="w-full md:w-80 rounded-2xl bg-gradient-to-br from-[#F3E8FF] to-[#E0F2FE] p-4 border border-purple-100">
          <div className="flex items-center justify-between text-xs font-bold text-[#1E1B4B]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#A855F7]" />
              Level {pet.level} · {pet.stage}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-amber-700">
              <Coins className="h-3.5 w-3.5" />
              {pet.coins} coins
            </span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#38BDF8] transition-all duration-500"
              style={{ width: `${xpIntoLevel}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-600">
            <span>{pet.xp} total XP</span>
            <span>{100 - xpIntoLevel} XP to Level {pet.level + 1}</span>
          </div>
        </div>
      </div>

      {/* Top Row Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* Today's Mood */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Today&apos;s Mood
              </span>
              <Smile className="h-4 w-4 text-[#A855F7]" />
            </div>
            {todaysMood ? (
              <div className="mt-3">
                <p className="text-2xl font-extrabold text-[#1E1B4B]">{todaysMood.mood}</p>
                {todaysMood.note && (
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                    &ldquo;{todaysMood.note}&rdquo;
                  </p>
                )}
                {todaysMood.aiTip && (
                  <p className="mt-2 rounded-xl bg-[#F3E8FF]/70 p-2.5 text-xs text-purple-900">
                    <span className="font-bold">AI Coach: </span>
                    {todaysMood.aiTip}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-3">
                <p className="text-base font-bold text-[#1E1B4B]">No check-in yet today</p>
                <p className="mt-1 text-sm text-slate-500">
                  Take 30 seconds to log how you feel and earn +20 XP.
                </p>
              </div>
            )}
          </div>
          <Link
            to="/mood"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#9333EA] hover:underline"
          >
            {todaysMood ? "Update today's mood" : "Start 30-sec check-in"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Habit Streaks & Goals */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Habit Streaks &amp; Goals
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                {stats.topStreak}d top streak
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {habits.slice(0, 3).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => toggleQuickHabit(h.id)}
                  className="w-full flex items-center justify-between rounded-xl border border-purple-100 bg-white/80 px-3 py-2 text-left text-sm transition hover:bg-[#F3E8FF]/50"
                >
                  <span className="flex items-center gap-2 font-medium text-[#1E1B4B] truncate">
                    {h.completedToday ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <span className="truncate">{h.title}</span>
                  </span>
                  <span className="text-xs font-semibold text-purple-600 shrink-0 ml-2">
                    {h.currentStreak}d
                  </span>
                </button>
              ))}
            </div>
          </div>
          <Link
            to="/habits"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#9333EA] hover:underline"
          >
            Manage habits &amp; sleep ({stats.habitsCompletedToday}/{stats.totalHabits} today)
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Interactive Virtual Pet Preview */}
        <div className="glass-card rounded-2xl p-5 flex flex-col items-center justify-between text-center">
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              {pet.name} ({pet.stage})
            </span>
            <Link to="/pet" className="text-xs font-semibold text-[#9333EA] hover:underline">
              Care Room →
            </Link>
          </div>
          <div className="my-2">
            <MindPetAvatar
              name={pet.name}
              stage={pet.stage}
              state={pet.isSleeping ? "sleeping" : "happy"}
              size="md"
              hat={pet.equippedHat}
              bg={pet.equippedBg}
            />
          </div>
          <div className="w-full grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-[#F3E8FF]/70 p-2">
              <p className="text-slate-500">Hunger</p>
              <p className="font-bold text-[#1E1B4B]">{pet.hunger}%</p>
            </div>
            <div className="rounded-xl bg-[#E0F2FE]/70 p-2">
              <p className="text-slate-500">Happy</p>
              <p className="font-bold text-[#1E1B4B]">{pet.happiness}%</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-2">
              <p className="text-slate-500">Energy</p>
              <p className="font-bold text-[#1E1B4B]">{pet.energy}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Weekly Mood Summary + Daily Self-Care Goals */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1E1B4B]">Weekly Mood Summary</h2>
              <p className="text-xs text-slate-500">
                Built from your real check-in history (1 = Sad, 6 = Happy)
              </p>
            </div>
            <Link to="/insights" className="text-xs font-semibold text-[#9333EA] hover:underline">
              Full Insights →
            </Link>
          </div>

          {weeklyMoods.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-purple-200 bg-white/60 text-center p-6">
              <p className="text-sm font-semibold text-[#1E1B4B]">
                No mood check-ins recorded yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Log your first mood check-in to see your personal trend chart appear here.
              </p>
              <Link
                to="/mood"
                className="mt-3 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white"
              >
                Log First Mood
              </Link>
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyMoods}>
                  <defs>
                    <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A855F7" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
                  <XAxis dataKey="dateKey" tick={{ fontSize: 11 }} />
                  <YAxis domain={[1, 6]} ticks={[1, 2, 3, 4, 5, 6]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="moodScore"
                    stroke="#A855F7"
                    strokeWidth={2.5}
                    fill="url(#moodGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Daily Self-Care Goals */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#1E1B4B]">Daily Self-Care Goals</h2>
            <p className="text-xs text-slate-500">Quick actions to recharge today</p>

            <div className="mt-4 space-y-3">
              <Link
                to="/mood"
                className="flex items-center justify-between rounded-xl border border-purple-100 bg-white p-3.5 transition hover:border-purple-300"
              >
                <div className="flex items-center gap-3">
                  <Smile className="h-5 w-5 text-[#A855F7]" />
                  <div>
                    <p className="text-sm font-bold text-[#1E1B4B]">Mood Check-in</p>
                    <p className="text-xs text-slate-500">
                      {todaysMood ? "Completed today" : "Pending · +20 XP"}
                    </p>
                  </div>
                </div>
                {todaysMood && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
              </Link>

              <Link
                to="/activities"
                className="flex items-center justify-between rounded-xl border border-purple-100 bg-white p-3.5 transition hover:border-purple-300"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-sky-500" />
                  <div>
                    <p className="text-sm font-bold text-[#1E1B4B]">Self-Care / CBT Activity</p>
                    <p className="text-xs text-slate-500">
                      {stats.activitiesToday} completed today
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>

              <Link
                to="/journal"
                className="flex items-center justify-between rounded-xl border border-purple-100 bg-white p-3.5 transition hover:border-purple-300"
              >
                <div className="flex items-center gap-3">
                  <BookLock className="h-5 w-5 text-emerald-500" />
                  <div>
                    <p className="text-sm font-bold text-[#1E1B4B]">Private Journal</p>
                    <p className="text-xs text-slate-500">
                      {stats.journalCount} encrypted{" "}
                      {stats.journalCount === 1 ? "entry" : "entries"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>

              <Link
                to="/companion"
                className="flex items-center justify-between rounded-xl border border-purple-100 bg-white p-3.5 transition hover:border-purple-300"
              >
                <div className="flex items-center gap-3">
                  <MessageCircleHeart className="h-5 w-5 text-rose-500" />
                  <div>
                    <p className="text-sm font-bold text-[#1E1B4B]">Talk to AI Companion</p>
                    <p className="text-xs text-slate-500">Judgment-free chat</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
