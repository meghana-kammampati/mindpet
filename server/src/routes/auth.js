import express from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { requireAuth, signAuthToken } from "../middleware/auth.js";
import { isGeminiConfigured } from "../config/env.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, petName } = req.body || {};
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");
    const cleanPetName = String(petName || "Mochi").trim() || "Mochi";

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ error: "Please enter your name (at least 2 characters)." });
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (cleanPassword.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(cleanPassword, 10);

    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        passwordHash,
        aiConsent: true,
        pet: {
          create: {
            name: cleanPetName.slice(0, 24),
            level: 1,
            xp: 0,
            coins: 60,
            hunger: 80,
            happiness: 80,
            energy: 85,
            stage: "Egg",
            equippedBg: "bg-lavender",
            unlockedItems: JSON.stringify(["bg-lavender", "decor-window"]),
            roomDecor: JSON.stringify(["decor-window"]),
          },
        },
        habits: {
          create: {
            title: "Sleep Hours",
            category: "sleep",
            isSleepTracker: true,
            targetValue: 8,
            unit: "hrs",
          },
        },
      },
      include: { pet: true },
    });

    const token = signAuthToken(user.id);

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        aiConsent: user.aiConsent,
        createdAt: user.createdAt,
      },
      pet: user.pet,
      aiConfigured: isGeminiConfigured(),
    });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ error: "Failed to create account." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (!cleanEmail || !cleanPassword) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: { pet: true },
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(cleanPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    let pet = user.pet;
    if (!pet) {
      pet = await prisma.pet.create({ data: { userId: user.id } });
    }

    const token = signAuthToken(user.id);

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        aiConsent: user.aiConsent,
        createdAt: user.createdAt,
      },
      pet,
      aiConfigured: isGeminiConfigured(),
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Failed to sign in." });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    let pet = await prisma.pet.findUnique({ where: { userId: req.user.id } });
    if (!pet) {
      pet = await prisma.pet.create({ data: { userId: req.user.id } });
    }

    return res.json({
      user: req.user,
      pet,
      aiConfigured: isGeminiConfigured(),
    });
  } catch (err) {
    console.error("Auth me error:", err);
    return res.status(500).json({ error: "Failed to fetch profile." });
  }
});

router.patch("/profile", requireAuth, async (req, res) => {
  try {
    const { name, aiConsent, petName } = req.body || {};
    const userUpdates = {};

    if (typeof name === "string") {
      const cleanName = name.trim();
      if (cleanName.length < 2) {
        return res.status(400).json({ error: "Display name must be at least 2 characters." });
      }
      userUpdates.name = cleanName.slice(0, 50);
    }

    if (typeof aiConsent === "boolean") {
      userUpdates.aiConsent = aiConsent;
    }

    const updatedUser =
      Object.keys(userUpdates).length > 0
        ? await prisma.user.update({
            where: { id: req.user.id },
            data: userUpdates,
            select: {
              id: true,
              name: true,
              email: true,
              aiConsent: true,
              createdAt: true,
            },
          })
        : req.user;

    let pet = await prisma.pet.findUnique({ where: { userId: req.user.id } });
    if (typeof petName === "string" && petName.trim()) {
      pet = await prisma.pet.update({
        where: { userId: req.user.id },
        data: { name: petName.trim().slice(0, 24) },
      });
    }

    return res.json({
      user: updatedUser,
      pet,
      aiConfigured: isGeminiConfigured(),
    });
  } catch (err) {
    console.error("Profile update error:", err);
    return res.status(500).json({ error: "Failed to update profile." });
  }
});

export default router;
