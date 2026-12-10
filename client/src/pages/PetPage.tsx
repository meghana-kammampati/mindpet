import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Utensils,
  Gamepad2,
  Moon,
  Heart,
  Coins,
  Sparkles,
  ShoppingBag,
  Pencil,
  Check,
  Star,
} from "lucide-react";
import { ApiError, apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { MindPetAvatar } from "../components/pet/MindPetAvatar";
import type { Pet } from "../types";

interface FoodItem {
  id: string;
  name: string;
  cost: number;
  hunger: number;
  happiness: number;
  energy: number;
  xp: number;
}

interface ShopItem {
  id: string;
  type: "hat" | "bg";
  name: string;
  cost: number;
  description: string;
}

export function PetPage() {
  const { setPet: syncGlobalPet } = useAuth();
  const [pet, setPet] = useState<Pet | null>(null);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [animState, setAnimState] = useState<
    "idle" | "eating" | "playing" | "sleeping" | "cuddling" | "happy"
  >("idle");
  const [message, setMessage] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [showFeedMenu, setShowFeedMenu] = useState(false);

  // Mini-game state (Catch the Star)
  const [miniGameOpen, setMiniGameOpen] = useState(false);
  const [gameScore, setGameScore] = useState(0);
  const [gameSecondsLeft, setGameSecondsLeft] = useState(0);
  const [starPos, setStarPos] = useState({ x: 45, y: 45 });

  const loadPet = async () => {
    try {
      const res = await apiRequest<{
        pet: Pet;
        foodItems: FoodItem[];
        shopItems: ShopItem[];
      }>("/api/pet");
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setFoodItems(res.foodItems);
      setShopItems(res.shopItems);
      setNameInput(res.pet.name);
      if (res.pet.isSleeping) setAnimState("sleeping");
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadPet();
  }, []);

  // Countdown tick for cooldowns / sleeping state
  useEffect(() => {
    const id = setInterval(() => {
      setPet((prev) => {
        if (!prev) return prev;
        const cd = prev.cooldowns;
        const nextSleepMs = Math.max(0, (prev.sleepRemainingMs || 0) - 1000);
        const stillSleeping = nextSleepMs > 0;
        if (prev.isSleeping && !stillSleeping) {
          setAnimState("idle");
        }
        return {
          ...prev,
          isSleeping: stillSleeping,
          sleepRemainingMs: nextSleepMs,
          cooldowns: cd
            ? {
                feedMs: Math.max(0, cd.feedMs - 1000),
                playMs: Math.max(0, cd.playMs - 1000),
                napMs: Math.max(0, cd.napMs - 1000),
                cuddleMs: Math.max(0, cd.cuddleMs - 1000),
              }
            : undefined,
        };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Mini-game timer
  useEffect(() => {
    if (!miniGameOpen || gameSecondsLeft <= 0) return;
    const id = setTimeout(() => {
      if (gameSecondsLeft === 1) {
        setGameSecondsLeft(0);
        finishMiniGame(gameScore);
      } else {
        setGameSecondsLeft((s) => s - 1);
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [miniGameOpen, gameSecondsLeft]);

  const finishMiniGame = async (score: number) => {
    setMiniGameOpen(false);
    try {
      const res = await apiRequest<{ pet: Pet; message: string }>("/api/pet/play", {
        method: "POST",
        body: JSON.stringify({ score: Math.max(1, score) }),
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(res.message);
      setAnimState("playing");
      setTimeout(() => setAnimState("idle"), 2600);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Could not finish play session.");
    }
  };

  const handleRename = async () => {
    if (!nameInput.trim()) return;
    try {
      const res = await apiRequest<{ pet: Pet }>("/api/pet", {
        method: "PATCH",
        body: JSON.stringify({ name: nameInput.trim() }),
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setEditingName(false);
      setMessage(`Renamed your companion to ${res.pet.name}!`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to rename.");
    }
  };

  const handleFeed = async (itemId: string) => {
    try {
      const res = await apiRequest<{ pet: Pet; message: string }>("/api/pet/feed", {
        method: "POST",
        body: JSON.stringify({ itemId }),
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(res.message);
      setShowFeedMenu(false);
      setAnimState("eating");
      setTimeout(() => setAnimState("idle"), 2500);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Failed to feed.");
    }
  };

  const startPlayMiniGame = () => {
    setGameScore(0);
    setGameSecondsLeft(8);
    setStarPos({ x: 50, y: 45 });
    setMiniGameOpen(true);
    setShowFeedMenu(false);
  };

  const catchStar = () => {
    setGameScore((s) => s + 1);
    setStarPos({
      x: 12 + Math.floor(Math.random() * 76),
      y: 15 + Math.floor(Math.random() * 68),
    });
  };

  const handleNap = async () => {
    try {
      const res = await apiRequest<{ pet: Pet; message: string }>("/api/pet/nap", {
        method: "POST",
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(res.message);
      setAnimState("sleeping");
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Could not start nap.");
    }
  };

  const handleCuddle = async () => {
    try {
      const res = await apiRequest<{ pet: Pet; message: string }>("/api/pet/cuddle", {
        method: "POST",
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(res.message);
      setAnimState("cuddling");
      setTimeout(() => setAnimState("idle"), 2600);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Cooldown active.");
    }
  };

  const handleShopItem = async (itemId: string) => {
    try {
      const res = await apiRequest<{ pet: Pet; message: string }>("/api/pet/shop/buy", {
        method: "POST",
        body: JSON.stringify({ itemId }),
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(res.message);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Shop action failed.");
    }
  };

  if (!pet) {
    return <div className="h-64 rounded-2xl bg-white/70 animate-pulse" />;
  }

  const cd = pet.cooldowns || { feedMs: 0, playMs: 0, napMs: 0, cuddleMs: 0 };
  const xpInLevel = pet.xp % 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">MyPet Care Room</h1>
          <p className="text-sm text-slate-600">
            Stage: <span className="font-bold text-purple-700">{pet.stage}</span> (Egg → Baby → Teen → Evolved Guardian)
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-4 py-1.5 text-sm font-bold text-amber-800">
          <Coins className="h-4 w-4 text-amber-500" />
          {pet.coins} Coins
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-purple-200 bg-[#F3E8FF] px-4 py-2.5 text-sm font-semibold text-purple-900">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Main Pet Stage */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 lg:col-span-3 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={24}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="rounded-xl border border-purple-300 bg-white px-3 py-1 text-sm font-bold"
                />
                <button
                  type="button"
                  onClick={handleRename}
                  className="rounded-lg bg-[#A855F7] p-1.5 text-white"
                  aria-label="Save pet name"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="inline-flex items-center gap-2 text-xl font-extrabold text-[#1E1B4B] hover:text-[#9333EA]"
              >
                {pet.name}
                <Pencil className="h-4 w-4 text-slate-400" />
              </button>
            )}

            <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-bold text-purple-800">
              <Sparkles className="h-3.5 w-3.5" />
              Lv {pet.level} · {pet.stage}
            </span>
          </div>

          <div className="my-4">
            <MindPetAvatar
              name={pet.name}
              stage={pet.stage}
              state={animState}
              size="lg"
              hat={pet.equippedHat}
              bg={pet.equippedBg}
              onClick={cd.cuddleMs === 0 ? handleCuddle : undefined}
            />
          </div>

          {/* XP + Stats Bars */}
          <div className="w-full space-y-3 mt-2">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>XP Progress (Lv {pet.level})</span>
                <span>{xpInLevel} / 100 XP</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-purple-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#38BDF8] transition-all"
                  style={{ width: `${xpInLevel}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Hunger", val: pet.hunger, bar: "bg-amber-400" },
                { label: "Happiness", val: pet.happiness, bar: "bg-rose-400" },
                { label: "Energy", val: pet.energy, bar: "bg-sky-400" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-white/85 p-3 border border-purple-100">
                  <div className="flex justify-between text-xs font-bold text-[#1E1B4B] mb-1">
                    <span>{stat.label}</span>
                    <span>{stat.val}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${stat.bar} transition-all`}
                      style={{ width: `${stat.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4 Interactive Actions */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-6">
            <button
              type="button"
              disabled={cd.feedMs > 0}
              onClick={() => setShowFeedMenu(!showFeedMenu)}
              className="flex flex-col items-center gap-1 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
            >
              <Utensils className="h-5 w-5 text-amber-600" />
              Feed {cd.feedMs > 0 ? `(${Math.ceil(cd.feedMs / 1000)}s)` : ""}
            </button>

            <button
              type="button"
              disabled={cd.playMs > 0}
              onClick={startPlayMiniGame}
              className="flex flex-col items-center gap-1 rounded-2xl border border-purple-200 bg-[#F3E8FF] p-3 text-xs font-bold text-purple-900 transition hover:bg-purple-200/70 disabled:opacity-50"
            >
              <Gamepad2 className="h-5 w-5 text-[#9333EA]" />
              Play {cd.playMs > 0 ? `(${Math.ceil(cd.playMs / 1000)}s)` : ""}
            </button>

            <button
              type="button"
              disabled={cd.napMs > 0}
              onClick={handleNap}
              className="flex flex-col items-center gap-1 rounded-2xl border border-sky-200 bg-[#E0F2FE] p-3 text-xs font-bold text-sky-900 transition hover:bg-sky-200/70 disabled:opacity-50"
            >
              <Moon className="h-5 w-5 text-sky-600" />
              Nap {cd.napMs > 0 ? `(${Math.ceil(cd.napMs / 1000)}s)` : ""}
            </button>

            <button
              type="button"
              disabled={cd.cuddleMs > 0}
              onClick={handleCuddle}
              className="flex flex-col items-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-900 transition hover:bg-rose-100 disabled:opacity-50"
            >
              <Heart className="h-5 w-5 text-rose-500" />
              Cuddle {cd.cuddleMs > 0 ? `(${Math.ceil(cd.cuddleMs / 1000)}s)` : ""}
            </button>
          </div>

          {/* Food Menu */}
          {showFeedMenu && (
            <div className="mt-4 w-full grid gap-2 sm:grid-cols-3 rounded-2xl border border-amber-200 bg-white p-3">
              {foodItems.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => handleFeed(food.id)}
                  className="rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-left transition hover:border-amber-300"
                >
                  <div className="flex justify-between text-xs font-bold text-[#1E1B4B]">
                    <span>{food.name}</span>
                    <span className="text-amber-700">{food.cost}c</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    +{food.hunger} Hunger · +{food.xp} XP
                  </p>
                </button>
              ))}
            </div>
          )}

          {/* Catch-the-Star Play Mini-Game */}
          {miniGameOpen && (
            <div className="mt-4 w-full rounded-2xl border-2 border-[#A855F7] bg-gradient-to-br from-[#1E1B4B] to-[#4C1D95] p-4 text-white">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span>Catch the Stars with {pet.name}!</span>
                <span>
                  Score: {gameScore} · {gameSecondsLeft}s left
                </span>
              </div>
              <div className="relative h-44 w-full overflow-hidden rounded-xl bg-white/10">
                <motion.button
                  type="button"
                  onClick={catchStar}
                  style={{ left: `${starPos.x}%`, top: `${starPos.y}%` }}
                  whileTap={{ scale: 1.4 }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300 p-2.5 text-amber-900 shadow-lg"
                >
                  <Star className="h-5 w-5 fill-amber-500" />
                </motion.button>
              </div>
            </div>
          )}
        </div>

        {/* Cosmetic Shop */}
        <div className="glass-card rounded-3xl p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#A855F7]" />
            <h2 className="text-lg font-extrabold text-[#1E1B4B]">Cosmetic Shop</h2>
          </div>
          <p className="text-xs text-slate-500">
            Unlock hats and cozy backgrounds using coins earned from wellness check-ins.
          </p>

          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {shopItems.map((item) => {
              const unlocked = pet.unlockedItems.includes(item.id);
              const equipped =
                (item.type === "hat" && pet.equippedHat === item.id) ||
                (item.type === "bg" && pet.equippedBg === item.id);

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-purple-100 bg-white/90 p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1E1B4B]">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{item.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleShopItem(item.id)}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      equipped
                        ? "bg-emerald-100 text-emerald-800"
                        : unlocked
                        ? "bg-[#F3E8FF] text-purple-800 hover:bg-purple-200"
                        : "bg-[#A855F7] text-white hover:bg-[#9333EA]"
                    }`}
                  >
                    {equipped ? "Equipped" : unlocked ? "Equip" : `${item.cost} Coins`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
