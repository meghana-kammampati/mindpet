import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { encryptText, decryptText } from "../utils/crypto.js";
import { awardPetProgress } from "../utils/petGrowth.js";
import { runWellnessPipeline } from "../services/aiPipeline.js";

const router = express.Router();

function formatJournal(entry) {
  return {
    id: entry.id,
    title: decryptText(entry.titleEncrypted) || "",
    content: decryptText(entry.contentEncrypted) || "",
    moodTag: entry.moodTag,
    triggers: JSON.parse(entry.triggers || "[]"),
    aiSentiment: entry.aiSentiment,
    aiPatterns: entry.aiPatterns,
    aiTip: entry.aiTip,
    safetyTriggered: entry.safetyTriggered,
    encryptedAtRest: true,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const entries = await prisma.journalEntry.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ entries: entries.map(formatJournal) });
  } catch (err) {
    console.error("Get journal error:", err);
    return res.status(500).json({ error: "Failed to load journal entries." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const { title = "", content, moodTag = null, triggers = [] } = req.body || {};
    const cleanContent = String(content || "").trim();
    const cleanTitle = String(title || "").trim();

    if (!cleanContent) {
      return res.status(400).json({ error: "Journal content cannot be empty." });
    }

    const cleanTriggers = Array.isArray(triggers)
      ? triggers.map((t) => String(t).trim()).filter(Boolean)
      : [];

    // Encrypt at rest (AES-256-GCM)
    const titleEncrypted = cleanTitle ? encryptText(cleanTitle) : null;
    const contentEncrypted = encryptText(cleanContent);

    // 3-step AI pipeline
    const pipeline = await runWellnessPipeline({
      text: `${cleanTitle ? cleanTitle + "\n" : ""}${cleanContent}`,
      moodLabel: moodTag,
      triggers: cleanTriggers,
      aiConsent: req.user.aiConsent,
    });

    const entry = await prisma.journalEntry.create({
      data: {
        userId: req.user.id,
        titleEncrypted,
        contentEncrypted,
        moodTag: moodTag || null,
        triggers: JSON.stringify(
          pipeline.triggers?.length ? pipeline.triggers : cleanTriggers
        ),
        aiSentiment: pipeline.sentiment,
        aiPatterns: pipeline.patterns,
        aiTip: pipeline.tip,
        safetyTriggered: pipeline.safetyTriggered,
      },
    });

    const pet = await awardPetProgress(prisma, req.user.id, {
      xpDelta: 25,
      coinsDelta: 20,
      happinessDelta: 7,
    });

    return res.status(201).json({
      entry: formatJournal(entry),
      pet,
      pipeline,
      crisisResources: pipeline.crisisResources,
    });
  } catch (err) {
    console.error("Create journal error:", err);
    return res.status(500).json({ error: "Failed to save journal entry." });
  }
});

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const existing = await prisma.journalEntry.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Journal entry not found." });
    }

    const { title, content, moodTag, triggers } = req.body || {};
    const nextContent =
      typeof content === "string" ? content.trim() : decryptText(existing.contentEncrypted);
    if (!nextContent) {
      return res.status(400).json({ error: "Journal content cannot be empty." });
    }

    const nextTitle =
      typeof title === "string" ? title.trim() : decryptText(existing.titleEncrypted) || "";
    const nextMoodTag = moodTag !== undefined ? moodTag : existing.moodTag;
    const nextTriggers = Array.isArray(triggers)
      ? triggers.map((t) => String(t).trim()).filter(Boolean)
      : JSON.parse(existing.triggers || "[]");

    const pipeline = await runWellnessPipeline({
      text: `${nextTitle ? nextTitle + "\n" : ""}${nextContent}`,
      moodLabel: nextMoodTag,
      triggers: nextTriggers,
      aiConsent: req.user.aiConsent,
    });

    const updated = await prisma.journalEntry.update({
      where: { id: existing.id },
      data: {
        titleEncrypted: nextTitle ? encryptText(nextTitle) : null,
        contentEncrypted: encryptText(nextContent),
        moodTag: nextMoodTag || null,
        triggers: JSON.stringify(
          pipeline.triggers?.length ? pipeline.triggers : nextTriggers
        ),
        aiSentiment: pipeline.sentiment,
        aiPatterns: pipeline.patterns,
        aiTip: pipeline.tip,
        safetyTriggered: pipeline.safetyTriggered,
      },
    });

    return res.json({
      entry: formatJournal(updated),
      pipeline,
      crisisResources: pipeline.crisisResources,
    });
  } catch (err) {
    console.error("Update journal error:", err);
    return res.status(500).json({ error: "Failed to update journal entry." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const existing = await prisma.journalEntry.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Journal entry not found." });
    }
    await prisma.journalEntry.delete({ where: { id: existing.id } });
    return res.json({ deleted: true });
  } catch (err) {
    console.error("Delete journal error:", err);
    return res.status(500).json({ error: "Failed to delete journal entry." });
  }
});

export default router;
