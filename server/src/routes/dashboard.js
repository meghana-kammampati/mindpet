import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { formatLocalDateKey, isValidDateKey } from "../utils/streaks.js";
import { decryptText } from "../utils/crypto.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const todayKey = isValidDateKey(req.query.dateKey)
      ? req.query.dateKey
      : formatLocalDateKey();

    const [pet, todaysMood, recentMoods, habits, todaysHabitLogs, todaysActivities, journalCount] =
      await Promise.all([
        prisma.pet.findUnique({ where: { userId: req.user.id } }),
        prisma.moodEntry.findUnique({
          where: { userId_dateKey: { userId: req.user.id, dateKey: todayKey } },
        }),
        prisma.moodEntry.findMany({
          where: { userId: req.user.id },
          orderBy: { dateKey: "desc" },
          take: 7,
        }),
        prisma.habit.findMany({
          where: { userId: req.user.id },
          orderBy: [{ isSleepTracker: "desc" }, { createdAt: "asc" }],
        }),
        prisma.habitLog.findMany({
          where: { userId: req.user.id, dateKey: todayKey },
        }),
        prisma.activityLog.findMany({
          where: {
            userId: req.user.id,
            createdAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0)),
            },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.journalEntry.count({ where: { userId: req.user.id } }),
      ]);

    const completedHabitIds = new Set(todaysHabitLogs.map((l) => l.habitId));
    const habitsWithToday = habits.map((h) => ({
      ...h,
      completedToday: completedHabitIds.has(h.id),
      todayValue: todaysHabitLogs.find((l) => l.habitId === h.id)?.value ?? null,
    }));

    const topStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak), 0);

    const formattedRecentMoods = recentMoods
      .slice()
      .reverse()
      .map((m) => ({
        id: m.id,
        dateKey: m.dateKey,
        mood: m.mood,
        moodScore: m.moodScore,
        note: decryptText(m.noteEncrypted),
        aiTip: m.aiTip,
      }));

    return res.json({
      user: req.user,
      pet,
      todayKey,
      todaysMood: todaysMood
        ? {
            id: todaysMood.id,
            dateKey: todaysMood.dateKey,
            mood: todaysMood.mood,
            moodScore: todaysMood.moodScore,
            note: decryptText(todaysMood.noteEncrypted),
            triggers: JSON.parse(todaysMood.triggers || "[]"),
            aiSentiment: todaysMood.aiSentiment,
            aiPatterns: todaysMood.aiPatterns,
            aiTip: todaysMood.aiTip,
            safetyTriggered: todaysMood.safetyTriggered,
          }
        : null,
      weeklyMoods: formattedRecentMoods,
      habits: habitsWithToday,
      stats: {
        topStreak,
        habitsCompletedToday: todaysHabitLogs.length,
        totalHabits: habits.length,
        activitiesToday: todaysActivities.length,
        journalCount,
      },
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    return res.status(500).json({ error: "Failed to load dashboard data." });
  }
});

export default router;
