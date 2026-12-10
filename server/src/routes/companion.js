import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { encryptText, decryptText } from "../utils/crypto.js";
import { awardPetProgress } from "../utils/petGrowth.js";
import {
  AiUnavailableError,
  CRISIS_RESOURCES,
  detectCrisisKeywords,
  runCompanionChat,
} from "../services/aiPipeline.js";

const router = express.Router();

function formatMessage(msg) {
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    role: msg.role,
    content: decryptText(msg.contentEncrypted) || "",
    safetyTriggered: msg.safetyTriggered,
    createdAt: msg.createdAt,
  };
}

router.get("/conversations", requireAuth, async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId: req.user.id },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { messages: true } },
      },
    });
    return res.json({ conversations });
  } catch (err) {
    console.error("List conversations error:", err);
    return res.status(500).json({ error: "Failed to load conversations." });
  }
});

router.post("/conversations", requireAuth, async (req, res) => {
  try {
    const { title = "New Conversation", includeMoodContext = true } = req.body || {};
    const conversation = await prisma.conversation.create({
      data: {
        userId: req.user.id,
        title: String(title).trim().slice(0, 80) || "New Conversation",
        includeMoodContext: Boolean(includeMoodContext),
      },
    });
    return res.status(201).json({ conversation });
  } catch (err) {
    console.error("Create conversation error:", err);
    return res.status(500).json({ error: "Failed to create conversation." });
  }
});

router.patch("/conversations/:id", requireAuth, async (req, res) => {
  try {
    const existing = await prisma.conversation.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Conversation not found." });
    }
    const { title, includeMoodContext } = req.body || {};
    const updated = await prisma.conversation.update({
      where: { id: existing.id },
      data: {
        ...(typeof title === "string" && title.trim()
          ? { title: title.trim().slice(0, 80) }
          : {}),
        ...(typeof includeMoodContext === "boolean" ? { includeMoodContext } : {}),
      },
    });
    return res.json({ conversation: updated });
  } catch (err) {
    console.error("Update conversation error:", err);
    return res.status(500).json({ error: "Failed to update conversation." });
  }
});

router.delete("/conversations/:id", requireAuth, async (req, res) => {
  try {
    const existing = await prisma.conversation.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ error: "Conversation not found." });
    }
    await prisma.conversation.delete({ where: { id: existing.id } });
    return res.json({ deleted: true });
  } catch (err) {
    console.error("Delete conversation error:", err);
    return res.status(500).json({ error: "Failed to delete conversation." });
  }
});

router.get("/conversations/:id/messages", requireAuth, async (req, res) => {
  try {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found." });
    }
    const messages = await prisma.chatMessage.findMany({
      where: { conversationId: conversation.id, userId: req.user.id },
      orderBy: { createdAt: "asc" },
    });
    return res.json({
      conversation,
      messages: messages.map(formatMessage),
    });
  } catch (err) {
    console.error("Get messages error:", err);
    return res.status(500).json({ error: "Failed to load messages." });
  }
});

router.post("/conversations/:id/messages", requireAuth, async (req, res) => {
  try {
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found." });
    }

    const content = String(req.body?.content || "").trim();
    const includeMoodContext =
      typeof req.body?.includeMoodContext === "boolean"
        ? req.body.includeMoodContext
        : conversation.includeMoodContext;

    if (!content) {
      return res.status(400).json({ error: "Message cannot be empty." });
    }

    const priorMessages = await prisma.chatMessage.findMany({
      where: { conversationId: conversation.id, userId: req.user.id },
      orderBy: { createdAt: "asc" },
      take: 20,
    });

    const keywordFlagged = detectCrisisKeywords(content);

    const savedUserMsg = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        userId: req.user.id,
        role: "user",
        contentEncrypted: encryptText(content),
        safetyTriggered: keywordFlagged,
      },
    });

    // Update conversation title from first user message if generic
    if (priorMessages.length === 0 && conversation.title === "New Conversation") {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          title: content.slice(0, 42) + (content.length > 42 ? "..." : ""),
          includeMoodContext,
        },
      });
    } else if (includeMoodContext !== conversation.includeMoodContext) {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { includeMoodContext },
      });
    }

    let recentMoodSummary = "";
    if (includeMoodContext) {
      const recentMoods = await prisma.moodEntry.findMany({
        where: { userId: req.user.id },
        orderBy: { dateKey: "desc" },
        take: 5,
      });
      if (recentMoods.length > 0) {
        recentMoodSummary = recentMoods
          .map((m) => `${m.dateKey}: ${m.mood}`)
          .join(", ");
      }
    }

    const history = priorMessages.map((m) => ({
      role: m.role,
      content: decryptText(m.contentEncrypted) || "",
    }));

    const aiResult = await runCompanionChat({
      userMessage: content,
      history,
      userName: req.user.name,
      recentMoodSummary,
      includeMoodContext,
    });

    const savedAssistantMsg = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        userId: req.user.id,
        role: "assistant",
        contentEncrypted: encryptText(aiResult.reply),
        safetyTriggered: aiResult.safetyTriggered,
      },
    });

    const pet = await awardPetProgress(prisma, req.user.id, {
      xpDelta: 5,
      coinsDelta: 3,
      happinessDelta: 2,
    });

    return res.status(201).json({
      userMessage: formatMessage(savedUserMsg),
      assistantMessage: formatMessage(savedAssistantMsg),
      safetyTriggered: aiResult.safetyTriggered,
      crisisResources: aiResult.crisisResources,
      pet,
    });
  } catch (err) {
    if (err instanceof AiUnavailableError || err.status === 503) {
      const content = String(req.body?.content || "");
      const keywordFlagged = detectCrisisKeywords(content);
      return res.status(503).json({
        error: err.message,
        code: "GEMINI_KEY_MISSING",
        safetyTriggered: keywordFlagged,
        crisisResources: keywordFlagged ? CRISIS_RESOURCES : [],
      });
    }
    console.error("Companion chat error:", err);
    return res.status(500).json({ error: "Failed to process companion message." });
  }
});

export default router;
