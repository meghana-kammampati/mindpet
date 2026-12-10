import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { encryptText, decryptText } from "../utils/crypto.js";
import { awardPetProgress } from "../utils/petGrowth.js";

const router = express.Router();

const ACTIVITY_REWARDS = {
  "box-breathing": { xp: 20, coins: 15, happiness: 8 },
  meditation: { xp: 25, coins: 20, happiness: 10 },
  grounding: { xp: 20, coins: 15, happiness: 8 },
  "cbt-reflection": { xp: 30, coins: 25, happiness: 10 },
  gratitude: { xp: 25, coins: 20, happiness: 10 },
  "desk-break": { xp: 20, coins: 15, happiness: 8 },
};

router.get("/", requireAuth, async (req, res) => {
  try {
    const logs = await prisma.activityLog.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    });

    const formatted = logs.map((log) => {
      let payload = null;
      if (log.payloadEncrypted) {
        try {
          payload = JSON.parse(decryptText(log.payloadEncrypted));
        } catch {
          payload = null;
        }
      }
      return {
        id: log.id,
        activityType: log.activityType,
        durationSeconds: log.durationSeconds,
        payload,
        xpEarned: log.xpEarned,
        coinsEarned: log.coinsEarned,
        createdAt: log.createdAt,
      };
    });

    return res.json({ logs: formatted });
  } catch (err) {
    console.error("Get activities error:", err);
    return res.status(500).json({ error: "Failed to load activity logs." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const { activityType, durationSeconds = 60, payload = null } = req.body || {};
    const reward = ACTIVITY_REWARDS[activityType];

    if (!reward) {
      return res.status(400).json({ error: "Invalid activity type." });
    }

    const payloadEncrypted = payload ? encryptText(JSON.stringify(payload)) : null;

    const log = await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        activityType,
        durationSeconds: Math.max(1, Number(durationSeconds) || 60),
        payloadEncrypted,
        xpEarned: reward.xp,
        coinsEarned: reward.coins,
      },
    });

    const pet = await awardPetProgress(prisma, req.user.id, {
      xpDelta: reward.xp,
      coinsDelta: reward.coins,
      happinessDelta: reward.happiness,
    });

    return res.status(201).json({
      log: {
        id: log.id,
        activityType: log.activityType,
        durationSeconds: log.durationSeconds,
        payload,
        xpEarned: log.xpEarned,
        coinsEarned: log.coinsEarned,
        createdAt: log.createdAt,
      },
      pet,
    });
  } catch (err) {
    console.error("Complete activity error:", err);
    return res.status(500).json({ error: "Failed to log activity." });
  }
});

export default router;
