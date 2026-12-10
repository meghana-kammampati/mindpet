import { useEffect, useState } from "react";
import {
  Sparkles,
  BarChart3,
  Moon,
  Flame,
  AlertTriangle,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { ApiError, apiRequest } from "../lib/api";

interface InsightsData {
  summaryStats: {
    totalMoodCheckins: number;
    totalJournals: number;
    totalActivities: number;
    avgMoodScore: number | null;
    avgSleep: number | null;
  };
  moodTrend: { dateKey: string; label: string; mood: string; moodScore: number }[];
  moodDistribution: { name: string; count: number }[];
  triggerFrequency: { trigger: string; count: number }[];
  habitRates: {
    id: string;
    title: string;
    currentStreak: number;
    longestStreak: number;
    weeklyRate: number;
  }[];
  sleepLogs: { dateKey: string; label: string; hours: number }[];
}

export function InsightsPage() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [aiSummary, setAiSummary] = useState("");
  const [aiError, setAiError] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    apiRequest<InsightsData>("/api/insights")
      .then(setData)
      .catch(console.error);
  }, []);

  const handleGenerateSummary = async () => {
    setLoadingAi(true);
    setAiError("");
    try {
      const res = await apiRequest<{ summary: string }>("/api/insights/ai-summary", {
        method: "POST",
      });
      setAiSummary(res.summary);
    } catch (err) {
      setAiError(err instanceof ApiError ? err.message : "Could not generate AI summary.");
    } finally {
      setLoadingAi(false);
    }
  };

  if (!data) {
    return <div className="h-64 rounded-2xl bg-white/70 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
          Wellness Insights
        </h1>
        <p className="text-sm text-slate-600">
          Every chart below is generated strictly from your personal database records.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Avg Mood Score</p>
          <p className="mt-2 text-2xl font-extrabold text-[#1E1B4B]">
            {data.summaryStats.avgMoodScore !== null
              ? `${data.summaryStats.avgMoodScore} / 6`
              : "No data yet"}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Avg Sleep</p>
          <p className="mt-2 text-2xl font-extrabold text-[#1E1B4B] flex items-center gap-2">
            <Moon className="h-5 w-5 text-indigo-500" />
            {data.summaryStats.avgSleep !== null
              ? `${data.summaryStats.avgSleep} hrs`
              : "No logs yet"}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Mood &amp; Journal Logs</p>
          <p className="mt-2 text-2xl font-extrabold text-[#1E1B4B]">
            {data.summaryStats.totalMoodCheckins + data.summaryStats.totalJournals}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Self-Care Activities</p>
          <p className="mt-2 text-2xl font-extrabold text-[#1E1B4B] flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            {data.summaryStats.totalActivities}
          </p>
        </div>
      </div>

      {/* AI Weekly Summary */}
      <div className="glass-card rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#A855F7]" />
              AI Weekly Summary
            </h2>
            <p className="text-xs text-slate-500">
              Synthesizes your recent mood check-ins, triggers, habits, and sleep logs via Gemini.
            </p>
          </div>
          <button
            type="button"
            disabled={loadingAi}
            onClick={handleGenerateSummary}
            className="rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95 disabled:opacity-60"
          >
            {loadingAi ? "Generating..." : "Generate AI Weekly Summary"}
          </button>
        </div>

        {aiSummary && (
          <div className="rounded-2xl bg-[#F3E8FF]/60 border border-purple-200 p-4 text-sm whitespace-pre-wrap text-[#1E1B4B]">
            {aiSummary}
          </div>
        )}

        {aiError && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <span>{aiError}</span>
          </div>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Mood Trend */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#1E1B4B] mb-1">Mood Trend</h2>
          <p className="text-xs text-slate-500 mb-4">Your recorded mood scores over time</p>
          {data.moodTrend.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-500 border border-dashed border-purple-200 rounded-xl">
              Log mood check-ins to populate this chart.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.moodTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[1, 6]} ticks={[1, 2, 3, 4, 5, 6]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="moodScore"
                    stroke="#A855F7"
                    fill="#F3E8FF"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Trigger Frequency */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#1E1B4B] mb-1 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#A855F7]" />
            Trigger Frequency
          </h2>
          <p className="text-xs text-slate-500 mb-4">Most frequent context tags across entries</p>
          {data.triggerFrequency.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-500 border border-dashed border-purple-200 rounded-xl">
              Add trigger tags on check-ins or journals to see frequency.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.triggerFrequency}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
                  <XAxis dataKey="trigger" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: "#F3E8FF", opacity: 0.45 }} />
                  <Bar dataKey="count" fill="#A855F7" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Habit Completion Rates */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#1E1B4B] mb-1">
            Habit Completion Rates (7 Days)
          </h2>
          <p className="text-xs text-slate-500 mb-4">Percentage of days checked in this week</p>
          {data.habitRates.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-500 border border-dashed border-purple-200 rounded-xl">
              No habits tracked yet.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.habitRates}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
                  <XAxis dataKey="title" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: "#E0F2FE", opacity: 0.45 }} />
                  <Bar dataKey="weeklyRate" fill="#38BDF8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Sleep Trend */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#1E1B4B] mb-1">Sleep Hours Trend</h2>
          <p className="text-xs text-slate-500 mb-4">Logged sleep duration over recent nights</p>
          {data.sleepLogs.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-500 border border-dashed border-purple-200 rounded-xl">
              Log your sleep hours in Habits &amp; Sleep to view this chart.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.sleepLogs}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 12]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="hours"
                    stroke="#6366F1"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
