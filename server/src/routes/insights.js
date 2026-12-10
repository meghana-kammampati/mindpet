import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import {
  AiUnavailableError,
  generateWeeklyInsightsSummary,
} from "../services/aiPipeline.js";
import { formatLocalDateKey } from "../utils/streaks.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const [moods, journals, habits, habitLogs, activities] = await Promise.all([
      prisma.moodEntry.findMany({
        where: { userId: req.user.id },
        orderBy: { dateKey: "asc" },
        take: 30,
      }),
      prisma.journalEntry.findMany({
        where: { userId: req.user.id },
        select: { id: true, triggers: true, moodTag: true, createdAt: true },
      }),
      prisma.habit.findMany({
        where: { userId: req.user.id },
        include: { logs: true },
      }),
      prisma.habitLog.findMany({
        where: { userId: req.user.id },
        orderBy: { dateKey: "asc" },
      }),
      prisma.activityLog.findMany({
        where: { userId: req.user.id },
      }),
    ]);

    const moodTrend = moods.map((m) => ({
      dateKey: m.dateKey,
      label: m.dateKey.slice(5),
      mood: m.mood,
      moodScore: m.moodScore,
    }));

    // Mood distribution
    const moodCountMap = {};
    for (const m of moods) {
      moodCountMap[m.mood] = (moodCountMap[m.mood] || 0) + 1;
    }
    const moodDistribution = Object.entries(moodCountMap).map(([name, count]) => ({
      name,
      count,
    }));

    // Trigger frequency from moods + journals
    const triggerMap = {};
    for (const m of moods) {
      for (const t of JSON.parse(m.triggers || "[]")) {
        triggerMap[t] = (triggerMap[t] || 0) + 1;
      }
    }
    for (const j of journals) {
      for (const t of JSON.parse(j.triggers || "[]")) {
        triggerMap[t] = (triggerMap[t] || 0) + 1;
      }
    }
    const triggerFrequency = Object.entries(triggerMap)
      .map(([trigger, count]) => ({ trigger, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Habit completion rates (last 7 days)
    const today = new Date();
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      last7.push(formatLocalDateKey(dt));
    }
    const habitRates = habits.map((h) => {
      const completedLast7 = h.logs.filter(
        (l) => l.completed && last7.includes(l.dateKey)
      ).length;
      return {
        id: h.id,
        title: h.title,
        currentStreak: h.currentStreak,
        longestStreak: h.longestStreak,
        weeklyRate: Math.round((completedLast7 / 7) * 100),
      };
    });

    // Sleep data from sleep tracker habits
    const sleepHabitIds = new Set(habits.filter((h) => h.isSleepTracker).map((h) => h.id));
    const sleepLogs = habitLogs
      .filter((l) => sleepHabitIds.has(l.habitId) && typeof l.value === "number")
      .slice(-14)
      .map((l) => ({
        dateKey: l.dateKey,
        label: l.dateKey.slice(5),
        hours: l.value,
      }));

    const avgSleep =
      sleepLogs.length > 0
        ? Number(
            (sleepLogs.reduce((acc, s) => acc + s.hours, 0) / sleepLogs.length).toFixed(1)
          )
        : null;

    const avgMoodScore =
      moods.length > 0
        ? Number((moods.reduce((acc, m) => acc + m.moodScore, 0) / moods.length).toFixed(1))
        : null;

    return res.json({
      summaryStats: {
        totalMoodCheckins: moods.length,
        totalJournals: journals.length,
        totalActivities: activities.length,
        avgMoodScore,
        avgSleep,
      },
      moodTrend,
      moodDistribution,
      triggerFrequency,
      habitRates,
      sleepLogs,
    });
  } catch (err) {
    console.error("Insights error:", err);
    return res.status(500).json({ error: "Failed to build insights." });
  }
});

router.post("/ai-summary", requireAuth, async (req, res) => {
  try {
    if (!req.user.aiConsent) {
      return res.status(403).json({
        error: "AI mood-analysis consent is currently disabled in your Profile settings.",
      });
    }

    const [moods, habits, habitLogs] = await Promise.all([
      prisma.moodEntry.findMany({
        where: { userId: req.user.id },
        orderBy: { dateKey: "desc" },
        take: 7,
      }),
      prisma.habit.findMany({ where: { userId: req.user.id } }),
      prisma.habitLog.findMany({
        where: { userId: req.user.id },
        orderBy: { dateKey: "desc" },
        take: 14,
      }),
    ]);

    const sleepIds = new Set(habits.filter((h) => h.isSleepTracker).map((h) => h.id));
    const sleepVals = habitLogs
      .filter((l) => sleepIds.has(l.habitId) && typeof l.value === "number")
      .map((l) => l.value);
    const avgSleep =
      sleepVals.length > 0
        ? sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length
        : null;

    const summary = await generateWeeklyInsightsSummary({
      userName: req.user.name,
      moods: moods.map((m) => ({
        dateKey: m.dateKey,
        mood: m.mood,
        triggers: JSON.parse(m.triggers || "[]"),
      })),
      habits,
      avgSleep,
    });

    return res.json({ summary });
  } catch (err) {
    if (err instanceof AiUnavailableError || err.status === 503) {
      return res.status(503).json({
        error: err.message,
        code: "GEMINI_KEY_MISSING",
      });
    }
    console.error("AI summary error:", err);
    return res.status(500).json({ error: "Failed to generate AI weekly summary." });
  }
});

export default router;
