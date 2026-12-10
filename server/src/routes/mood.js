import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { encryptText, decryptText } from "../utils/crypto.js";
import { awardPetProgress } from "../utils/petGrowth.js";
import { formatLocalDateKey, isValidDateKey } from "../utils/streaks.js";
import { runWellnessPipeline } from "../services/aiPipeline.js";

const router = express.Router();

const MOOD_SCORE_MAP = {
  Happy: 6,
  Calm: 5,
  Neutral: 4,
  Stressed: 3,
  Anxious: 2,
  Sad: 1,
};

function formatMoodEntry(entry) {
  return {
    id: entry.id,
    dateKey: entry.dateKey,
    mood: entry.mood,
    moodScore: entry.moodScore,
    note: decryptText(entry.noteEncrypted) || "",
    triggers: JSON.parse(entry.triggers || "[]"),
    aiSentiment: entry.aiSentiment,
    aiPatterns: entry.aiPatterns,
    aiTip: entry.aiTip,
    safetyTriggered: entry.safetyTriggered,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const todayKey = isValidDateKey(req.query.dateKey)
      ? req.query.dateKey
      : formatLocalDateKey();

    const entries = await prisma.moodEntry.findMany({
      where: { userId: req.user.id },
      orderBy: { dateKey: "desc" },
      take: 60,
    });

    const formatted = entries.map(formatMoodEntry);
    const todaysEntry = formatted.find((e) => e.dateKey === todayKey) || null;

    return res.json({
      todayKey,
      todaysEntry,
      entries: formatted,
    });
  } catch (err) {
    console.error("Get mood error:", err);
    return res.status(500).json({ error: "Failed to load mood check-ins." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const { mood, note = "", triggers = [], dateKey: rawDateKey } = req.body || {};
    if (!mood || !MOOD_SCORE_MAP[mood]) {
      return res.status(400).json({
        error: "Valid mood is required (Happy, Calm, Neutral, Sad, Anxious, Stressed).",
      });
    }

    const dateKey = isValidDateKey(rawDateKey) ? rawDateKey : formatLocalDateKey();
    const cleanNote = String(note || "").trim();
    const cleanTriggers = Array.isArray(triggers)
      ? triggers.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
      : [];

    const existing = await prisma.moodEntry.findUnique({
      where: { userId_dateKey: { userId: req.user.id, dateKey } },
    });

    // Run 3-step AI pipeline (Mood Analyser -> Safety Guard -> AI Coach)
    const pipeline = await runWellnessPipeline({
      text: cleanNote,
      moodLabel: mood,
      triggers: cleanTriggers,
      aiConsent: req.user.aiConsent,
    });

    const noteEncrypted = cleanNote ? encryptText(cleanNote) : null;
    const triggersJson = JSON.stringify(
      pipeline.triggers?.length ? pipeline.triggers : cleanTriggers
    );

    let saved;
    let isUpdate = false;

    if (existing) {
      isUpdate = true;
      saved = await prisma.moodEntry.update({
        where: { id: existing.id },
        data: {
          mood,
          moodScore: MOOD_SCORE_MAP[mood],
          noteEncrypted,
          triggers: triggersJson,
          aiSentiment: pipeline.sentiment,
          aiPatterns: pipeline.patterns,
          aiTip: pipeline.tip,
          safetyTriggered: pipeline.safetyTriggered,
        },
      });
    } else {
      saved = await prisma.moodEntry.create({
        data: {
          userId: req.user.id,
          dateKey,
          mood,
          moodScore: MOOD_SCORE_MAP[mood],
          noteEncrypted,
          triggers: triggersJson,
          aiSentiment: pipeline.sentiment,
          aiPatterns: pipeline.patterns,
          aiTip: pipeline.tip,
          safetyTriggered: pipeline.safetyTriggered,
        },
      });
    }

    const pet = await awardPetProgress(prisma, req.user.id, {
      xpDelta: isUpdate ? 5 : 20,
      coinsDelta: isUpdate ? 0 : 15,
      happinessDelta: isUpdate ? 2 : 6,
    });

    return res.status(isUpdate ? 200 : 201).json({
      entry: formatMoodEntry(saved),
      isUpdate,
      pet,
      pipeline,
      crisisResources: pipeline.crisisResources,
    });
  } catch (err) {
    console.error("Save mood error:", err);
    return res.status(500).json({ error: "Failed to save mood check-in." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const existing = await prisma.moodEntry.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Mood entry not found." });
    }
    await prisma.moodEntry.delete({ where: { id: existing.id } });
    return res.json({ deleted: true });
  } catch (err) {
    console.error("Delete mood error:", err);
    return res.status(500).json({ error: "Failed to delete mood entry." });
  }
});

export default router;
