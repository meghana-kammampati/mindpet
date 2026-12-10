import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { awardPetProgress } from "../utils/petGrowth.js";
import {
  formatLocalDateKey,
  isValidDateKey,
  recalculateHabitStreaks,
} from "../utils/streaks.js";

const router = express.Router();

function buildRecentDateKeys(days = 30, endDateKey = formatLocalDateKey()) {
  const [y, m, d] = endDateKey.split("-").map(Number);
  const keys = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(y, m - 1, d - i);
    keys.push(formatLocalDateKey(dt));
  }
  return keys;
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const todayKey = isValidDateKey(req.query.dateKey)
      ? req.query.dateKey
      : formatLocalDateKey();
    const last30Keys = buildRecentDateKeys(30, todayKey);
    const last7Keys = last30Keys.slice(-7);

    const habits = await prisma.habit.findMany({
      where: { userId: req.user.id },
      include: {
        logs: {
          orderBy: { dateKey: "asc" },
        },
      },
      orderBy: [{ isSleepTracker: "desc" }, { createdAt: "asc" }],
    });

    const formatted = habits.map((habit) => {
      const completedSet = new Set(
        habit.logs.filter((l) => l.completed).map((l) => l.dateKey)
      );
      const streakStats = recalculateHabitStreaks(Array.from(completedSet), todayKey);

      const weeklyCount = last7Keys.filter((k) => completedSet.has(k)).length;
      const monthlyCount = last30Keys.filter((k) => completedSet.has(k)).length;
      const todayLog = habit.logs.find((l) => l.dateKey === todayKey) || null;

      return {
        id: habit.id,
        title: habit.title,
        category: habit.category,
        isSleepTracker: habit.isSleepTracker,
        targetValue: habit.targetValue,
        unit: habit.unit,
        currentStreak: streakStats.currentStreak,
        longestStreak: Math.max(habit.longestStreak, streakStats.longestStreak),
        lastCompletedDate: streakStats.lastCompletedDate,
        completedToday: Boolean(todayLog?.completed),
        todayValue: todayLog?.value ?? null,
        weeklyRate: Math.round((weeklyCount / 7) * 100),
        monthlyRate: Math.round((monthlyCount / 30) * 100),
        weeklyHistory: last7Keys.map((k) => ({
          dateKey: k,
          completed: completedSet.has(k),
          value: habit.logs.find((l) => l.dateKey === k)?.value ?? null,
        })),
      };
    });

    return res.json({ todayKey, habits: formatted });
  } catch (err) {
    console.error("Get habits error:", err);
    return res.status(500).json({ error: "Failed to load habits." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const {
      title,
      category = "wellness",
      isSleepTracker = false,
      targetValue = null,
      unit = null,
    } = req.body || {};

    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) {
      return res.status(400).json({ error: "Habit title is required." });
    }

    const habit = await prisma.habit.create({
      data: {
        userId: req.user.id,
        title: cleanTitle.slice(0, 60),
        category: String(category || "wellness"),
        isSleepTracker: Boolean(isSleepTracker),
        targetValue: targetValue !== null && targetValue !== "" ? Number(targetValue) : null,
        unit: unit ? String(unit).trim().slice(0, 16) : null,
      },
    });

    return res.status(201).json({ habit });
  } catch (err) {
    console.error("Create habit error:", err);
    return res.status(500).json({ error: "Failed to create habit." });
  }
});

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const existing = await prisma.habit.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Habit not found." });
    }

    const { title, category, targetValue, unit } = req.body || {};
    const updated = await prisma.habit.update({
      where: { id: existing.id },
      data: {
        ...(typeof title === "string" && title.trim()
          ? { title: title.trim().slice(0, 60) }
          : {}),
        ...(typeof category === "string" ? { category } : {}),
        ...(targetValue !== undefined
          ? { targetValue: targetValue === null || targetValue === "" ? null : Number(targetValue) }
          : {}),
        ...(unit !== undefined ? { unit: unit ? String(unit).trim().slice(0, 16) : null } : {}),
      },
    });

    return res.json({ habit: updated });
  } catch (err) {
    console.error("Update habit error:", err);
    return res.status(500).json({ error: "Failed to update habit." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const existing = await prisma.habit.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Habit not found." });
    }
    await prisma.habit.delete({ where: { id: existing.id } });
    return res.json({ deleted: true });
  } catch (err) {
    console.error("Delete habit error:", err);
    return res.status(500).json({ error: "Failed to delete habit." });
  }
});

router.post("/:id/checkin", requireAuth, async (req, res) => {
  try {
    const habit = await prisma.habit.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!habit) {
      return res.status(404).json({ error: "Habit not found." });
    }

    const { dateKey: rawDateKey, completed, value } = req.body || {};
    const dateKey = isValidDateKey(rawDateKey) ? rawDateKey : formatLocalDateKey();

    const existingLog = await prisma.habitLog.findUnique({
      where: { habitId_dateKey: { habitId: habit.id, dateKey } },
    });

    const numericValue =
      value !== undefined && value !== null && value !== "" ? Number(value) : null;

    let action = "checked";
    let awardedPet = null;

    if (existingLog) {
      if (completed === false || (completed === undefined && numericValue === null)) {
        // Toggle off today's check-in
        await prisma.habitLog.delete({ where: { id: existingLog.id } });
        action = "unchecked";
      } else {
        // Update today's numeric value (e.g. Sleep Hours) without double-incrementing streak or XP
        await prisma.habitLog.update({
          where: { id: existingLog.id },
          data: {
            completed: true,
            ...(numericValue !== null ? { value: numericValue } : {}),
          },
        });
        action = "updated";
      }
    } else {
      await prisma.habitLog.create({
        data: {
          habitId: habit.id,
          userId: req.user.id,
          dateKey,
          completed: true,
          value: numericValue,
        },
      });
      awardedPet = await awardPetProgress(prisma, req.user.id, {
        xpDelta: 15,
        coinsDelta: 10,
        happinessDelta: 4,
      });
    }

    const allLogs = await prisma.habitLog.findMany({
      where: { habitId: habit.id, completed: true },
      select: { dateKey: true },
    });

    const streakStats = recalculateHabitStreaks(
      allLogs.map((l) => l.dateKey),
      dateKey
    );

    const updatedHabit = await prisma.habit.update({
      where: { id: habit.id },
      data: {
        currentStreak: streakStats.currentStreak,
        longestStreak: Math.max(habit.longestStreak, streakStats.longestStreak),
        lastCompletedDate: streakStats.lastCompletedDate,
      },
    });

    return res.json({
      action,
      habit: updatedHabit,
      pet: awardedPet,
    });
  } catch (err) {
    console.error("Habit check-in error:", err);
    return res.status(500).json({ error: "Failed to record habit check-in." });
  }
});

export default router;
