import express from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { awardPetProgress } from "../utils/petGrowth.js";

const router = express.Router();

export const FOOD_ITEMS = {
  berry: { id: "berry", name: "Sparkle Berry", cost: 10, hunger: 18, happiness: 5, energy: 0, xp: 8 },
  ramen: { id: "ramen", name: "Cozy Ramen", cost: 20, hunger: 34, happiness: 9, energy: 4, xp: 14 },
  matcha: { id: "matcha", name: "Iced Matcha", cost: 15, hunger: 14, happiness: 7, energy: 16, xp: 10 },
};

export const CONSUMABLE_ITEMS = [
  {
    id: "treat-boba",
    type: "treat",
    category: "Treats",
    name: "Matcha Boba",
    cost: 15,
    rarity: "Common",
    energyDelta: 18,
    happinessDelta: 6,
    hungerDelta: 8,
    xpDelta: 8,
    description: "Creamy oat-milk matcha pearl boost (+18 Energy, +6 Happy)",
  },
  {
    id: "treat-ramen",
    type: "treat",
    category: "Treats",
    name: "Warm Ramen",
    cost: 25,
    rarity: "Rare",
    energyDelta: 24,
    happinessDelta: 14,
    hungerDelta: 25,
    xpDelta: 14,
    description: "Steaming comfort bowl (+24 Energy, +14 Happy, +25 Hunger)",
  },
  {
    id: "toy-laser",
    type: "treat",
    category: "Treats",
    name: "Laser Pointer",
    cost: 20,
    rarity: "Rare",
    energyDelta: 8,
    happinessDelta: 20,
    hungerDelta: -3,
    xpDelta: 12,
    description: "Playful chase session (+20 Happy, +8 Energy)",
  },
];

export const SHOP_ITEMS = [
  // Hats
  {
    id: "hat-sprout",
    type: "hat",
    category: "Hats",
    name: "Leaf Crown",
    cost: 30,
    rarity: "Common",
    description: "Fresh botanical halo",
  },
  {
    id: "hat-beanie",
    type: "hat",
    category: "Hats",
    name: "Lavender Beanie",
    cost: 45,
    rarity: "Rare",
    description: "Cozy late-night study knit",
  },
  {
    id: "hat-headphones",
    type: "hat",
    category: "Hats",
    name: "Lo-fi Headphones",
    cost: 0,
    rarity: "Milestone",
    milestone: {
      kind: "activities",
      target: 5,
      unitLabel: "wellness/focus activities",
    },
    description: "Focus beats mode — unlock via 5 completed activities",
  },
  {
    id: "hat-star",
    type: "hat",
    category: "Hats",
    name: "Starry Halo",
    cost: 0,
    rarity: "Milestone",
    milestone: {
      kind: "sleep7h",
      target: 7,
      unitLabel: "nights of 7h+ sleep",
    },
    description: "Glowing cosmic aura — unlock via 7 nights of 7+ hrs sleep",
  },

  // Room Decor Props
  {
    id: "decor-window",
    type: "decor",
    category: "Rooms",
    name: "Smart Window",
    cost: 0,
    rarity: "Common",
    description: "Shifts sunny, sunset & starry night with local time (+ rain toggle)",
  },
  {
    id: "decor-lamp",
    type: "decor",
    category: "Rooms",
    name: "Desk Lamp",
    cost: 25,
    rarity: "Common",
    description: "Auto-glows warmly at night (7 PM–6 AM) or click to toggle",
  },
  {
    id: "decor-plant",
    type: "decor",
    category: "Rooms",
    name: "Potted Plant",
    cost: 35,
    rarity: "Rare",
    description: "Grows from sprout to blooming based on your habit streak",
  },
  {
    id: "decor-bookshelf",
    type: "decor",
    category: "Rooms",
    name: "Bookshelf",
    cost: 45,
    rarity: "Rare",
    description: "Cozy study shelf with stacked books & warm mug",
  },

  // Room Background Themes
  {
    id: "bg-lavender",
    type: "bg",
    category: "Rooms",
    name: "Soft Lavender",
    cost: 0,
    rarity: "Common",
    description: "Signature MindPet glow",
  },
  {
    id: "bg-sky",
    type: "bg",
    category: "Rooms",
    name: "Cloudy Sky",
    cost: 35,
    rarity: "Common",
    description: "Breezy pastel blue",
  },
  {
    id: "bg-sunset",
    type: "bg",
    category: "Rooms",
    name: "Campus Sunset",
    cost: 50,
    rarity: "Rare",
    description: "Warm golden-hour gradient",
  },
  {
    id: "bg-night",
    type: "bg",
    category: "Rooms",
    name: "Midnight Study",
    cost: 70,
    rarity: "Rare",
    description: "Calm starry twilight",
  },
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

function safeJsonArray(raw, fallback) {
  try {
    const parsed = JSON.parse(raw || "");
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function serializePet(pet) {
  const unlockedRaw = safeJsonArray(pet.unlockedItems, ["bg-lavender", "decor-window"]);
  const unlockedItems = Array.from(new Set(["bg-lavender", "decor-window", ...unlockedRaw]));
  const roomDecor = safeJsonArray(pet.roomDecor, ["decor-window"]);

  const now = Date.now();
  const isSleeping = pet.sleepingUntil ? new Date(pet.sleepingUntil).getTime() > now : false;
  const sleepRemainingMs = pet.sleepingUntil
    ? Math.max(0, new Date(pet.sleepingUntil).getTime() - now)
    : 0;

  return {
    ...pet,
    unlockedItems,
    roomDecor,
    lampOverride: pet.lampOverride ?? null,
    windowWeather: pet.windowWeather || "auto",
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

async function getUserWellnessStats(userId) {
  const [habits, sleepLogs, activityCount] = await Promise.all([
    prisma.habit.findMany({
      where: { userId },
      select: { id: true, currentStreak: true, isSleepTracker: true },
    }),
    prisma.habitLog.findMany({
      where: {
        userId,
        completed: true,
        value: { gte: 7 },
        habit: { isSleepTracker: true },
      },
      select: { dateKey: true },
    }),
    prisma.activityLog.count({ where: { userId } }),
  ]);

  const topHabitStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak), 0);
  const sleep7hDays = new Set(sleepLogs.map((l) => l.dateKey)).size;

  return {
    topHabitStreak,
    sleep7hDays,
    activityCount,
  };
}

function enrichShopItems(stats) {
  return SHOP_ITEMS.map((item) => {
    if (!item.milestone) return item;
    const current =
      item.milestone.kind === "sleep7h" ? stats.sleep7hDays : stats.activityCount;
    const target = item.milestone.target;
    return {
      ...item,
      milestoneProgress: {
        current: Math.min(current, target),
        rawCurrent: current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)} / ${target} ${item.milestone.unitLabel}`,
      },
    };
  });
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
    const [pet, stats, recentConsumables] = await Promise.all([
      getOrCreatePet(req.user.id),
      getUserWellnessStats(req.user.id),
      prisma.petConsumableLog.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

    return res.json({
      pet: serializePet(pet),
      foodItems: Object.values(FOOD_ITEMS),
      shopItems: enrichShopItems(stats),
      consumableItems: CONSUMABLE_ITEMS,
      recentConsumables,
      wellnessStats: stats,
    });
  } catch (err) {
    console.error("Get pet error:", err);
    return res.status(500).json({ error: "Failed to load virtual pet." });
  }
});

router.patch("/", requireAuth, async (req, res) => {
  try {
    const pet = await getOrCreatePet(req.user.id);
    const { name, equippedHat, equippedBg, roomDecor, lampOverride, windowWeather } =
      req.body || {};
    const unlocked = serializePet(pet).unlockedItems;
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
    if (Array.isArray(roomDecor)) {
      const validDecor = roomDecor.filter(
        (id) => typeof id === "string" && id.startsWith("decor-") && unlocked.includes(id)
      );
      data.roomDecor = JSON.stringify(Array.from(new Set(validDecor)));
    }
    if (lampOverride !== undefined) {
      if (lampOverride === null || lampOverride === "on" || lampOverride === "off") {
        data.lampOverride = lampOverride;
      }
    }
    if (windowWeather === "auto" || windowWeather === "rainy") {
      data.windowWeather = windowWeather;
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
    const stats = await getUserWellnessStats(req.user.id);
    const enrichedItems = enrichShopItems(stats);
    const item = enrichedItems.find((i) => i.id === itemId);

    if (!item) {
      return res.status(404).json({ error: "Shop item not found." });
    }

    const pet = await getOrCreatePet(req.user.id);
    const serialized = serializePet(pet);
    const unlocked = serialized.unlockedItems;
    const currentDecor = serialized.roomDecor;

    // Already unlocked: equip or toggle
    if (unlocked.includes(item.id)) {
      if (item.type === "decor") {
        const isPlaced = currentDecor.includes(item.id);
        const nextDecor = isPlaced
          ? currentDecor.filter((id) => id !== item.id)
          : [...currentDecor, item.id];
        const updated = await prisma.pet.update({
          where: { userId: req.user.id },
          data: { roomDecor: JSON.stringify(nextDecor) },
        });
        return res.json({
          pet: serializePet(updated),
          message: isPlaced
            ? `Stored ${item.name} away.`
            : `Placed ${item.name} in ${pet.name}'s room!`,
        });
      }

      const equipData =
        item.type === "hat"
          ? { equippedHat: pet.equippedHat === item.id ? null : item.id }
          : { equippedBg: item.id };
      const equipped = await prisma.pet.update({
        where: { userId: req.user.id },
        data: equipData,
      });
      return res.json({
        pet: serializePet(equipped),
        message:
          item.type === "hat" && equipped.equippedHat === null
            ? `Unequipped ${item.name}.`
            : `Equipped ${item.name}!`,
      });
    }

    // Milestone-locked item verification
    if (item.milestone && item.milestoneProgress && !item.milestoneProgress.met) {
      return res.status(400).json({
        error: `Milestone locked (${item.milestoneProgress.label})!`,
      });
    }

    if (pet.coins < item.cost) {
      return res.status(400).json({
        error: `Need ${item.cost} coins to unlock ${item.name}.`,
      });
    }

    const nextUnlocked = Array.from(new Set([...unlocked, item.id]));
    const updateData = {
      coins: Math.max(0, pet.coins - item.cost),
      unlockedItems: JSON.stringify(nextUnlocked),
    };

    if (item.type === "hat") {
      updateData.equippedHat = item.id;
    } else if (item.type === "bg") {
      updateData.equippedBg = item.id;
    } else if (item.type === "decor") {
      updateData.roomDecor = JSON.stringify(Array.from(new Set([...currentDecor, item.id])));
    }

    const updated = await prisma.pet.update({
      where: { userId: req.user.id },
      data: updateData,
    });

    return res.json({
      pet: serializePet(updated),
      message: item.milestone
        ? `Milestone unlocked & equipped ${item.name}!`
        : `Unlocked and equipped ${item.name}!`,
    });
  } catch (err) {
    console.error("Buy shop item error:", err);
    return res.status(500).json({ error: "Failed to purchase item." });
  }
});

router.post("/shop/consume", requireAuth, async (req, res) => {
  try {
    const { itemId } = req.body || {};
    const item = CONSUMABLE_ITEMS.find((i) => i.id === itemId);
    if (!item) {
      return res.status(404).json({ error: "Consumable item not found." });
    }

    const pet = await getOrCreatePet(req.user.id);
    if (pet.coins < item.cost) {
      return res.status(400).json({
        error: `Not enough coins! ${item.name} costs ${item.cost} coins.`,
      });
    }

    await prisma.pet.update({
      where: { userId: req.user.id },
      data: { sleepingUntil: null },
    });

    const updated = await awardPetProgress(prisma, req.user.id, {
      xpDelta: item.xpDelta,
      coinsDelta: -item.cost,
      energyDelta: item.energyDelta,
      happinessDelta: item.happinessDelta,
      hungerDelta: item.hungerDelta,
    });

    const log = await prisma.petConsumableLog.create({
      data: {
        userId: req.user.id,
        petId: updated.id,
        itemId: item.id,
        itemName: item.name,
        coinsSpent: item.cost,
        energyDelta: item.energyDelta,
        happinessDelta: item.happinessDelta,
        hungerDelta: item.hungerDelta,
      },
    });

    const recentConsumables = await prisma.petConsumableLog.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      take: 8,
    });

    return res.status(201).json({
      pet: serializePet(updated),
      log,
      recentConsumables,
      item,
      message: `${updated.name} enjoyed ${item.name}! (+${item.energyDelta} Energy, +${item.happinessDelta} Happy)`,
    });
  } catch (err) {
    console.error("Consume shop item error:", err);
    return res.status(500).json({ error: "Failed to use treat or toy." });
  }
});

export default router;
