import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { awardPetProgress, clampStat } from "../utils/petGrowth.js";

const router = express.Router();

export const FOOD_ITEMS = {
  berry: { id: "berry", name: "Sparkle Berry", cost: 10, hunger: 18, happiness: 5, energy: 0, xp: 8 },
  ramen: { id: "ramen", name: "Cozy Ramen", cost: 20, hunger: 34, happiness: 9, energy: 4, xp: 14 },
  matcha: { id: "matcha", name: "Iced Matcha", cost: 15, hunger: 14, happiness: 7, energy: 16, xp: 10 },
};

export const SHOP_ITEMS = [
  { id: "hat-sprout", type: "hat", name: "Leaf Crown", cost: 30, description: "Fresh botanical halo" },
  { id: "hat-beanie", type: "hat", name: "Lavender Beanie", cost: 45, description: "Cozy late-night study knit" },
  { id: "hat-headphones", type: "hat", name: "Lo-fi Headphones", cost: 60, description: "Focus beats mode" },
  { id: "hat-star", type: "hat", name: "Starry Halo", cost: 80, description: "Glowing cosmic aura" },
  { id: "bg-lavender", type: "bg", name: "Soft Lavender", cost: 0, description: "Signature MindPet glow" },
  { id: "bg-sky", type: "bg", name: "Cloudy Sky", cost: 35, description: "Breezy pastel blue" },
  { id: "bg-sunset", type: "bg", name: "Campus Sunset", cost: 50, description: "Warm golden-hour gradient" },
  { id: "bg-night", type: "bg", name: "Midnight Study", cost: 70, description: "Calm starry twilight" },
];

const COOLDOWNS_MS = {
  feed: 8000,
  play: 10000,
  nap: 15000,
  cuddle: 8000,
};

function getRemainingMs(lastAt, cooldownMs) {
  if (!lastAt) return 0;
  const elapsed = Date.now() - new Date(lastAt).getTime();
  return Math.max(0, cooldownMs - elapsed);
}

function serializePet(pet) {
  const unlockedItems = JSON.parse(pet.unlockedItems || '["bg-lavender"]');
  const now = Date.now();
  const isSleeping = pet.sleepingUntil ? new Date(pet.sleepingUntil).getTime() > now : false;
  const sleepRemainingMs = pet.sleepingUntil
    ? Math.max(0, new Date(pet.sleepingUntil).getTime() - now)
    : 0;

  return {
    ...pet,
    unlockedItems,
    isSleeping,
    sleepRemainingMs,
    cooldowns: {
      feedMs: getRemainingMs(pet.lastFedAt, COOLDOWNS_MS.feed),
      playMs: getRemainingMs(pet.lastPlayedAt, COOLDOWNS_MS.play),
      napMs: getRemainingMs(pet.lastNappedAt, COOLDOWNS_MS.nap),
      cuddleMs: getRemainingMs(pet.lastCuddledAt, COOLDOWNS_MS.cuddle),
    },
  };
}

async function getOrCreatePet(userId) {
  let pet = await prisma.pet.findUnique({ where: { userId } });
  if (!pet) {
    pet = await prisma.pet.create({ data: { userId } });
  }
  return pet;
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const pet = await getOrCreatePet(req.user.id);
    return res.json({
      pet: serializePet(pet),
      foodItems: Object.values(FOOD_ITEMS),
      shopItems: SHOP_ITEMS,
    });
  } catch (err) {
    console.error("Get pet error:", err);
    return res.status(500).json({ error: "Failed to load virtual pet." });
  }
});

router.patch("/", requireAuth, async (req, res) => {
  try {
    const pet = await getOrCreatePet(req.user.id);
    const { name, equippedHat, equippedBg } = req.body || {};
    const unlocked = JSON.parse(pet.unlockedItems || '["bg-lavender"]');
    const data = {};

    if (typeof name === "string" && name.trim()) {
      data.name = name.trim().slice(0, 24);
    }
    if (equippedHat !== undefined) {
      if (equippedHat === null || equippedHat === "") {
        data.equippedHat = null;
      } else if (unlocked.includes(equippedHat)) {
        data.equippedHat = equippedHat;
      } else {
        return res.status(400).json({ error: "Unlock this hat in the shop first!" });
      }
    }
    if (equippedBg !== undefined) {
      if (unlocked.includes(equippedBg)) {
        data.equippedBg = equippedBg;
      } else {
        return res.status(400).json({ error: "Unlock this background in the shop first!" });
      }
    }

    const updated = await prisma.pet.update({ where: { userId: req.user.id }, data });
    return res.json({ pet: serializePet(updated) });
  } catch (err) {
    console.error("Update pet error:", err);
    return res.status(500).json({ error: "Failed to update pet." });
  }
});

router.post("/feed", requireAuth, async (req, res) => {
  try {
    const pet = await getOrCreatePet(req.user.id);
    const remaining = getRemainingMs(pet.lastFedAt, COOLDOWNS_MS.feed);
    if (remaining > 0) {
      return res.status(429).json({
        error: `${pet.name} is still chewing! Ready in ${Math.ceil(remaining / 1000)}s.`,
        remainingMs: remaining,
      });
    }

    const itemId = req.body?.itemId || "berry";
    const food = FOOD_ITEMS[itemId];
    if (!food) {
      return res.status(400).json({ error: "Unknown food item." });
    }
    if (pet.coins < food.cost) {
      return res.status(400).json({
        error: `Not enough coins! ${food.name} costs ${food.cost} coins.`,
      });
    }

    await prisma.pet.update({
      where: { userId: req.user.id },
      data: { lastFedAt: new Date(), sleepingUntil: null },
    });

    const updated = await awardPetProgress(prisma, req.user.id, {
      xpDelta: food.xp,
      coinsDelta: -food.cost,
      hungerDelta: food.hunger,
      happinessDelta: food.happiness,
      energyDelta: food.energy,
    });

    return res.json({
      pet: serializePet(updated),
      message: `${updated.name} loved the ${food.name}!`,
    });
  } catch (err) {
    console.error("Feed pet error:", err);
    return res.status(500).json({ error: "Failed to feed pet." });
  }
});

router.post("/play", requireAuth, async (req, res) => {
  try {
    const pet = await getOrCreatePet(req.user.id);
    const remaining = getRemainingMs(pet.lastPlayedAt, COOLDOWNS_MS.play);
    if (remaining > 0) {
      return res.status(429).json({
        error: `${pet.name} is catching its breath! Ready in ${Math.ceil(remaining / 1000)}s.`,
        remainingMs: remaining,
      });
    }

    const score = Math.max(1, Math.min(20, Number(req.body?.score) || 5));
    const bonusXp = 12 + score * 2;
    const bonusCoins = 8 + score;

    await prisma.pet.update({
      where: { userId: req.user.id },
      data: { lastPlayedAt: new Date(), sleepingUntil: null },
    });

    const updated = await awardPetProgress(prisma, req.user.id, {
      xpDelta: bonusXp,
      coinsDelta: bonusCoins,
      happinessDelta: 16,
      energyDelta: -8,
      hungerDelta: -5,
    });

    return res.json({
      pet: serializePet(updated),
      rewards: { xp: bonusXp, coins: bonusCoins },
      message: `Fun game! +${bonusXp} XP & +${bonusCoins} coins!`,
    });
  } catch (err) {
    console.error("Play pet error:", err);
    return res.status(500).json({ error: "Failed to record play session." });
  }
});

router.post("/nap", requireAuth, async (req, res) => {
  try {
    const pet = await getOrCreatePet(req.user.id);
    const remaining = getRemainingMs(pet.lastNappedAt, COOLDOWNS_MS.nap);
    if (remaining > 0) {
      return res.status(429).json({
        error: `${pet.name} already napped recently! Ready in ${Math.ceil(remaining / 1000)}s.`,
        remainingMs: remaining,
      });
    }

    const sleepingUntil = new Date(Date.now() + COOLDOWNS_MS.nap);
    await prisma.pet.update({
      where: { userId: req.user.id },
      data: {
        lastNappedAt: new Date(),
        sleepingUntil,
      },
    });

    const updated = await awardPetProgress(prisma, req.user.id, {
      xpDelta: 8,
      energyDelta: 30,
      happinessDelta: 4,
    });

    return res.json({
      pet: serializePet(updated),
      message: `${updated.name} is taking a cozy power nap! +30 Energy`,
    });
  } catch (err) {
    console.error("Nap pet error:", err);
    return res.status(500).json({ error: "Failed to start nap." });
  }
});

router.post("/cuddle", requireAuth, async (req, res) => {
  try {
    const pet = await getOrCreatePet(req.user.id);
    const remaining = getRemainingMs(pet.lastCuddledAt, COOLDOWNS_MS.cuddle);
    if (remaining > 0) {
      return res.status(429).json({
        error: `Cuddle cooldown active (${Math.ceil(remaining / 1000)}s).`,
        remainingMs: remaining,
      });
    }

    await prisma.pet.update({
      where: { userId: req.user.id },
      data: { lastCuddledAt: new Date(), sleepingUntil: null },
    });

    const updated = await awardPetProgress(prisma, req.user.id, {
      xpDelta: 8,
      coinsDelta: 5,
      happinessDelta: 12,
    });

    return res.json({
      pet: serializePet(updated),
      message: `${updated.name} feels so loved! +12 Happiness`,
    });
  } catch (err) {
    console.error("Cuddle pet error:", err);
    return res.status(500).json({ error: "Failed to cuddle pet." });
  }
});

router.post("/shop/buy", requireAuth, async (req, res) => {
  try {
    const { itemId } = req.body || {};
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) {
      return res.status(404).json({ error: "Shop item not found." });
    }

    const pet = await getOrCreatePet(req.user.id);
    const unlocked = JSON.parse(pet.unlockedItems || '["bg-lavender"]');

    if (unlocked.includes(item.id)) {
      const equipData = item.type === "hat" ? { equippedHat: item.id } : { equippedBg: item.id };
      const equipped = await prisma.pet.update({
        where: { userId: req.user.id },
        data: equipData,
      });
      return res.json({ pet: serializePet(equipped), message: `Equipped ${item.name}!` });
    }

    if (pet.coins < item.cost) {
      return res.status(400).json({ error: `Need ${item.cost} coins to unlock ${item.name}.` });
    }

    const nextUnlocked = [...unlocked, item.id];
    const equipData = item.type === "hat" ? { equippedHat: item.id } : { equippedBg: item.id };

    const updated = await prisma.pet.update({
      where: { userId: req.user.id },
      data: {
        coins: clampStat(pet.coins) >= 0 ? pet.coins - item.cost : 0,
        unlockedItems: JSON.stringify(nextUnlocked),
        ...equipData,
      },
    });

    return res.json({
      pet: serializePet(updated),
      message: `Unlocked and equipped ${item.name}!`,
    });
  } catch (err) {
    console.error("Buy shop item error:", err);
    return res.status(500).json({ error: "Failed to purchase item." });
  }
});

export default router;
