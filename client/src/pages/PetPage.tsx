import { useEffect, useRef, useState } from "react";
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
  Eye,
  Lock,
  Trophy,
  Leaf,
  Headphones,
  LampDesk,
  Sprout,
  BookOpen,
  AppWindow,
  Coffee,
  Soup,
  Wand2,
  Palette,
  Crown,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ApiError, apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { PetRoomScene } from "../components/pet/PetRoomScene";
import { petAudio } from "../utils/petAudio";
import type {
  ConsumableItem,
  Pet,
  PetConsumableLog,
  PetWellnessStats,
  ShopItem,
} from "../types";

interface FoodItem {
  id: string;
  name: string;
  cost: number;
  hunger: number;
  happiness: number;
  energy: number;
  xp: number;
}

type ShopTab = "Hats" | "Rooms" | "Treats";

const RARITY_STYLES: Record<string, string> = {
  Common: "bg-slate-100 text-slate-700 border-slate-200",
  Rare: "bg-purple-100 text-purple-800 border-purple-200",
  Milestone: "bg-amber-100 text-amber-800 border-amber-300",
};

function renderItemThumbnail(id: string) {
  switch (id) {
    case "hat-sprout":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
          <Leaf className="h-4 w-4" />
        </span>
      );
    case "hat-beanie":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 border border-purple-200">
          <Crown className="h-4 w-4" />
        </span>
      );
    case "hat-headphones":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-200">
          <Headphones className="h-4 w-4" />
        </span>
      );
    case "hat-star":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
          <Star className="h-4 w-4 fill-amber-400" />
        </span>
      );
    case "decor-window":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-200">
          <AppWindow className="h-4 w-4" />
        </span>
      );
    case "decor-lamp":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
          <LampDesk className="h-4 w-4" />
        </span>
      );
    case "decor-plant":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
          <Sprout className="h-4 w-4" />
        </span>
      );
    case "decor-bookshelf":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 border border-orange-200">
          <BookOpen className="h-4 w-4" />
        </span>
      );
    case "bg-lavender":
      return (
        <span className="h-9 w-9 shrink-0 rounded-xl border border-purple-200 bg-gradient-to-br from-[#F3E8FF] to-[#E0F2FE]" />
      );
    case "bg-sky":
      return (
        <span className="h-9 w-9 shrink-0 rounded-xl border border-sky-200 bg-gradient-to-br from-[#E0F2FE] to-[#DBEAFE]" />
      );
    case "bg-sunset":
      return (
        <span className="h-9 w-9 shrink-0 rounded-xl border border-amber-200 bg-gradient-to-br from-[#FCE7F3] to-[#FDE68A]" />
      );
    case "bg-night":
      return (
        <span className="h-9 w-9 shrink-0 rounded-xl border border-indigo-400 bg-gradient-to-br from-[#1E1B4B] to-[#4C1D95]" />
      );
    case "treat-boba":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Coffee className="h-4 w-4" />
        </span>
      );
    case "treat-ramen":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
          <Soup className="h-4 w-4" />
        </span>
      );
    case "toy-laser":
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-200">
          <Wand2 className="h-4 w-4" />
        </span>
      );
    default:
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 border border-purple-200">
          <Palette className="h-4 w-4" />
        </span>
      );
  }
}

export function PetPage() {
  const { setPet: syncGlobalPet } = useAuth();
  const [pet, setPet] = useState<Pet | null>(null);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [consumableItems, setConsumableItems] = useState<ConsumableItem[]>([]);
  const [recentConsumables, setRecentConsumables] = useState<PetConsumableLog[]>([]);
  const [wellnessStats, setWellnessStats] = useState<PetWellnessStats>({
    topHabitStreak: 0,
    sleep7hDays: 0,
    activityCount: 0,
  });

  const [animState, setAnimState] = useState<
    "idle" | "eating" | "playing" | "sleeping" | "cuddling" | "happy" | "celebrating"
  >("idle");
  const [burstLabel, setBurstLabel] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [showFeedMenu, setShowFeedMenu] = useState(false);

  // Interactive Cuddle & Cozy Power-Nap states
  const POWER_NAP_SECONDS = 8;
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isPetting, setIsPetting] = useState(false);
  const [isWaking, setIsWaking] = useState(false);
  const [cuddleProgress, setCuddleProgress] = useState(0);
  const [cuddleModeActive, setCuddleModeActive] = useState(false);
  const [napSecondsLeft, setNapSecondsLeft] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const petSquishTimeoutRef = useRef<number | null>(null);
  const cuddleSubmittingRef = useRef(false);
  const suppressNextTapRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
      if (petSquishTimeoutRef.current) window.clearTimeout(petSquishTimeoutRef.current);
      petAudio.cleanup();
    };
  }, []);

  // Shop Tabs & Live Preview
  const [activeTab, setActiveTab] = useState<ShopTab>("Hats");
  const [previewItem, setPreviewItem] = useState<ShopItem | null>(null);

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
        consumableItems: ConsumableItem[];
        recentConsumables: PetConsumableLog[];
        wellnessStats: PetWellnessStats;
      }>("/api/pet");
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setFoodItems(res.foodItems);
      setShopItems(res.shopItems);
      setConsumableItems(res.consumableItems || []);
      setRecentConsumables(res.recentConsumables || []);
      if (res.wellnessStats) setWellnessStats(res.wellnessStats);
      setNameInput(res.pet.name);
      if (res.pet.isSleeping) {
        setAnimState("sleeping");
        setNapSecondsLeft(
          Math.max(1, Math.min(POWER_NAP_SECONDS, Math.ceil((res.pet.sleepRemainingMs || 8000) / 1000)))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadPet();
  }, []);

  // Countdown tick for cooldowns
  useEffect(() => {
    const id = setInterval(() => {
      setPet((prev) => {
        if (!prev) return prev;
        const cd = prev.cooldowns;
        const nextSleepMs = Math.max(0, (prev.sleepRemainingMs || 0) - 1000);
        const stillSleeping = nextSleepMs > 0;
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

  // Cozy Power-Nap countdown timer
  useEffect(() => {
    if (animState !== "sleeping" || napSecondsLeft <= 0) return;
    const id = window.setTimeout(() => {
      if (napSecondsLeft <= 1) {
        handleWakeUp(false);
      } else {
        setNapSecondsLeft((s) => s - 1);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [animState, napSecondsLeft]);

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

  const triggerBurst = (label: string, state: "celebrating" | "eating" | "cuddling" | "playing" = "celebrating") => {
    setAnimState(state);
    setBurstLabel(label);
    setTimeout(() => {
      setAnimState("idle");
      setBurstLabel(null);
    }, 2000);
  };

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
      triggerBurst(`Score ${score}!`, "playing");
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
      triggerBurst("Yum!", "eating");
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
    void petAudio.unlock();
    try {
      const res = await apiRequest<{ pet: Pet; message: string }>("/api/pet/nap", {
        method: "POST",
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(res.message);
      setCuddleModeActive(false);
      setCuddleProgress(0);
      setNapSecondsLeft(POWER_NAP_SECONDS);
      setAnimState("sleeping");
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Could not start nap.");
    }
  };

  const handleWakeUp = (early = true) => {
    setNapSecondsLeft(0);
    setAnimState("idle");
    setIsWaking(true);
    void petAudio.playWakeChime(soundEnabledRef.current);
    setBurstLabel(early ? "Awake & Cozy!" : "Rested! +30 Energy");
    setMessage(
      `${pet?.name || "Mochi"} stretched awake feeling refreshed!`
    );
    window.setTimeout(() => {
      setIsWaking(false);
      setBurstLabel(null);
    }, 1800);
  };

  const completeCuddleReward = async (fromHold = false) => {
    if (cuddleSubmittingRef.current) return;
    cuddleSubmittingRef.current = true;
    if (fromHold) {
      suppressNextTapRef.current = true;
      window.setTimeout(() => {
        suppressNextTapRef.current = false;
      }, 350);
    }
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsPetting(false);
    setCuddleModeActive(false);
    setCuddleProgress(0);

    try {
      const res = await apiRequest<{ pet: Pet; message: string }>("/api/pet/cuddle", {
        method: "POST",
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(res.message);
      void petAudio.playCuddleCelebration(soundEnabledRef.current);
      triggerBurst("+12 Happy! +8 XP", "celebrating");
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Cooldown active.");
    } finally {
      cuddleSubmittingRef.current = false;
    }
  };

  const advanceCuddleMeter = (delta: number) => {
    if (!pet || animState === "sleeping") return;
    const cooldownLeft = pet.cooldowns?.cuddleMs || 0;

    setIsPetting(true);
    if (petSquishTimeoutRef.current) window.clearTimeout(petSquishTimeoutRef.current);
    petSquishTimeoutRef.current = window.setTimeout(() => setIsPetting(false), 450);

    if (cooldownLeft > 0) {
      void petAudio.playPurrTap(0, soundEnabledRef.current);
      setMessage(
        `${pet.name} loves the attention! Next heart reward ready in ${Math.ceil(cooldownLeft / 1000)}s.`
      );
      return;
    }

    setCuddleModeActive(true);
    setCuddleProgress((prev) => {
      const next = Math.min(100, prev + delta);
      const step = next >= 68 ? 2 : next >= 34 ? 1 : 0;
      void petAudio.playPurrTap(step, soundEnabledRef.current);
      if (next >= 100) {
        window.setTimeout(() => {
          void completeCuddleReward();
        }, 60);
      }
      return next;
    });
  };

  const handlePetHoldStart = () => {
    if (!pet || animState === "sleeping") return;
    void petAudio.unlock();
    const cooldownLeft = pet.cooldowns?.cuddleMs || 0;
    if (cooldownLeft > 0) return;

    setCuddleModeActive(true);
    setIsPetting(true);
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    holdTimerRef.current = window.setInterval(() => {
      setCuddleProgress((prev) => {
        const next = Math.min(100, prev + 7); // ~1.45s hold to fill
        if (Math.floor(prev / 33) < Math.floor(next / 33) && next < 100) {
          void petAudio.playPurrTap(Math.floor(next / 33), soundEnabledRef.current);
        }
        if (next >= 100) {
          window.setTimeout(() => {
            void completeCuddleReward(true);
          }, 50);
        }
        return next;
      });
    }, 100);
  };

  const handlePetHoldEnd = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    window.setTimeout(() => setIsPetting(false), 250);
  };

  const handleCuddleButton = () => {
    void petAudio.unlock();
    advanceCuddleMeter(34);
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
      setPreviewItem(null);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Shop action failed.");
    }
  };

  const handleConsumeTreat = async (item: ConsumableItem) => {
    try {
      const res = await apiRequest<{
        pet: Pet;
        recentConsumables: PetConsumableLog[];
        message: string;
      }>("/api/pet/shop/consume", {
        method: "POST",
        body: JSON.stringify({ itemId: item.id }),
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setRecentConsumables(res.recentConsumables || []);
      setMessage(res.message);
      triggerBurst(`${item.name}! +${item.energyDelta}⚡`, "celebrating");
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Could not use item.");
    }
  };

  const handleToggleLamp = async () => {
    if (!pet) return;
    // Cycle: auto (null) -> on -> off -> auto (null)
    const nextOverride =
      pet.lampOverride === null ? "on" : pet.lampOverride === "on" ? "off" : null;
    try {
      const res = await apiRequest<{ pet: Pet }>("/api/pet", {
        method: "PATCH",
        body: JSON.stringify({ lampOverride: nextOverride }),
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(
        nextOverride === null
          ? "Desk Lamp set to Auto (glows 7 PM–6 AM)."
          : `Desk Lamp turned ${nextOverride.toUpperCase()}.`
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleWindowWeather = async () => {
    if (!pet) return;
    const nextWeather = pet.windowWeather === "rainy" ? "auto" : "rainy";
    try {
      const res = await apiRequest<{ pet: Pet }>("/api/pet", {
        method: "PATCH",
        body: JSON.stringify({ windowWeather: nextWeather }),
      });
      setPet(res.pet);
      syncGlobalPet(res.pet);
      setMessage(
        nextWeather === "rainy"
          ? "Smart Window set to cozy rainy mood."
          : "Smart Window synced to local time of day."
      );
    } catch (err) {
      console.error(err);
    }
  };

  if (!pet) {
    return <div className="h-64 rounded-2xl bg-white/70 animate-pulse" />;
  }

  const cd = pet.cooldowns || { feedMs: 0, playMs: 0, napMs: 0, cuddleMs: 0 };
  const xpInLevel = pet.xp % 100;
  const currentDecor = pet.roomDecor || ["decor-window"];

  // Compute live preview overrides
  const effectiveHat =
    previewItem?.type === "hat" ? previewItem.id : pet.equippedHat;
  const effectiveBg =
    previewItem?.type === "bg" ? previewItem.id : pet.equippedBg;
  const effectiveDecor =
    previewItem?.type === "decor"
      ? Array.from(new Set([...currentDecor, previewItem.id]))
      : currentDecor;

  const filteredShopItems = shopItems.filter((i) => i.category === activeTab);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
            MyPet Care Room
          </h1>
          <p className="text-sm text-slate-600">
            Stage: <span className="font-bold text-purple-700">{pet.stage}</span> (Egg → Baby → Teen → Evolved Guardian)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) void petAudio.unlock();
            }}
            aria-label={soundEnabled ? "Mute pet sounds" : "Unmute pet sounds"}
            className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-white px-3 py-1.5 text-xs font-bold text-purple-800 hover:bg-purple-50"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[#A855F7]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            )}
            {soundEnabled ? "SFX On" : "Muted"}
          </button>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-4 py-1.5 text-sm font-bold text-amber-800">
            <Coins className="h-4 w-4 text-amber-500" />
            {pet.coins} Coins
          </div>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-purple-200 bg-[#F3E8FF] px-4 py-2.5 text-sm font-semibold text-purple-900">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Main Pet Room Stage */}
        <div className="glass-card rounded-3xl p-5 sm:p-7 lg:col-span-3 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-3">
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

            <div className="flex items-center gap-2">
              {previewItem && (
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
                >
                  Clear preview
                </button>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-bold text-purple-800">
                <Sparkles className="h-3.5 w-3.5" />
                Lv {pet.level} · {pet.stage}
              </span>
            </div>
          </div>

          {/* Interactive Cozy Room Scene */}
          <PetRoomScene
            name={pet.name}
            stage={pet.stage}
            state={animState}
            hat={effectiveHat}
            bg={effectiveBg}
            roomDecor={effectiveDecor}
            lampOverride={pet.lampOverride ?? null}
            windowWeather={pet.windowWeather || "auto"}
            topHabitStreak={wellnessStats.topHabitStreak}
            previewLabel={previewItem ? previewItem.name : null}
            burstLabel={burstLabel}
            isPetting={isPetting}
            isWaking={isWaking}
            cuddleProgress={cuddleProgress}
            cuddleModeActive={cuddleModeActive}
            napProgressPct={
              animState === "sleeping"
                ? ((POWER_NAP_SECONDS - napSecondsLeft) / POWER_NAP_SECONDS) * 100
                : 0
            }
            napSecondsLeft={napSecondsLeft}
            onPetTap={() => {
              if (suppressNextTapRef.current) {
                suppressNextTapRef.current = false;
                return;
              }
              advanceCuddleMeter(34);
            }}
            onPetHoldStart={handlePetHoldStart}
            onPetHoldEnd={handlePetHoldEnd}
            onWakeUp={() => handleWakeUp(true)}
            onToggleLamp={handleToggleLamp}
            onToggleWindowWeather={handleToggleWindowWeather}
          />

          {/* XP + Stats Bars */}
          <div className="w-full space-y-3 mt-4">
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
                <div
                  key={stat.label}
                  className="rounded-xl bg-white/85 p-3 border border-purple-100"
                >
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
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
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
              disabled={cd.cuddleMs > 0 || animState === "sleeping"}
              onClick={handleCuddleButton}
              className="flex flex-col items-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-900 transition hover:bg-rose-100 disabled:opacity-50"
            >
              <Heart className="h-5 w-5 text-rose-500" />
              {cd.cuddleMs > 0
                ? `Cuddle (${Math.ceil(cd.cuddleMs / 1000)}s)`
                : cuddleProgress > 0
                ? `Cuddle (${Math.round(cuddleProgress)}%)`
                : "Cuddle"}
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

        {/* Upgraded Cosmetic & Room Shop */}
        <div className="glass-card rounded-3xl p-6 lg:col-span-2 flex flex-col space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-[#A855F7]" />
              <h2 className="text-lg font-extrabold text-[#1E1B4B]">Cosmetic Shop</h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              Hover/tap <Eye className="inline h-3 w-3" /> to preview
            </span>
          </div>

          {/* Shop Category Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F3E8FF]/70 p-1 border border-purple-100">
            {(["Hats", "Rooms", "Treats"] as ShopTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  setPreviewItem(null);
                }}
                className={`rounded-xl py-2 text-xs font-bold transition ${
                  activeTab === tab
                    ? "bg-white text-[#9333EA] shadow-xs"
                    : "text-slate-600 hover:text-[#1E1B4B]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Hats & Rooms Tab Content */}
          {activeTab !== "Treats" ? (
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {filteredShopItems.map((item) => {
                const unlocked = pet.unlockedItems.includes(item.id);
                const isDecorPlaced =
                  item.type === "decor" && currentDecor.includes(item.id);
                const equipped =
                  (item.type === "hat" && pet.equippedHat === item.id) ||
                  (item.type === "bg" && pet.equippedBg === item.id) ||
                  isDecorPlaced;

                const milestone = item.milestoneProgress;
                const lockedByMilestone = Boolean(
                  !unlocked && milestone && !milestone.met
                );
                const isPreviewing = previewItem?.id === item.id;

                return (
                  <div
                    key={item.id}
                    onMouseEnter={() => setPreviewItem(item)}
                    onMouseLeave={() =>
                      setPreviewItem((cur) => (cur?.id === item.id ? null : cur))
                    }
                    className={`rounded-2xl border p-3.5 transition ${
                      isPreviewing
                        ? "border-[#A855F7] bg-[#F3E8FF]/45 shadow-xs"
                        : "border-purple-100 bg-white/90"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {renderItemThumbnail(item.id)}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-bold text-[#1E1B4B] truncate">
                              {item.name}
                            </p>
                            <span
                              className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                RARITY_STYLES[item.rarity] || RARITY_STYLES.Common
                              }`}
                            >
                              {item.rarity === "Milestone" && (
                                <Trophy className="h-2.5 w-2.5" />
                              )}
                              {item.rarity}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem((cur) =>
                              cur?.id === item.id ? null : item
                            )
                          }
                          aria-label={`Preview ${item.name}`}
                          title="Live preview on Mochi"
                          className={`rounded-xl p-1.5 border transition ${
                            isPreviewing
                              ? "border-[#A855F7] bg-[#A855F7] text-white"
                              : "border-purple-100 bg-white text-slate-500 hover:text-purple-700"
                          }`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={lockedByMilestone}
                          onClick={() => handleShopItem(item.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            lockedByMilestone
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed inline-flex items-center gap-1"
                              : equipped
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200/70"
                              : unlocked
                              ? "bg-[#F3E8FF] text-purple-800 hover:bg-purple-200"
                              : "bg-[#A855F7] text-white hover:bg-[#9333EA]"
                          }`}
                        >
                          {lockedByMilestone ? (
                            <>
                              <Lock className="h-3 w-3" />
                              Locked
                            </>
                          ) : item.type === "decor" ? (
                            isDecorPlaced ? (
                              "In Room"
                            ) : unlocked ? (
                              "Place"
                            ) : (
                              `${item.cost} Coins`
                            )
                          ) : equipped ? (
                            item.type === "hat" ? (
                              "Equipped"
                            ) : (
                              "Active"
                            )
                          ) : unlocked ? (
                            "Equip"
                          ) : item.cost === 0 ? (
                            "Claim Free"
                          ) : (
                            `${item.cost} Coins`
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Milestone Progress Bar */}
                    {milestone && !unlocked && (
                      <div className="mt-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70 px-3 py-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
                          <span>Milestone Progress</span>
                          <span>{milestone.label}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-200/60">
                          <div
                            className="h-full rounded-full bg-amber-500 transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round((milestone.current / milestone.target) * 100)
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* Treats & Toys Tab */
            <div className="space-y-4">
              <div className="space-y-2.5">
                {consumableItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-purple-100 bg-white/90 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderItemThumbnail(item.id)}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-[#1E1B4B]">
                              {item.name}
                            </p>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                RARITY_STYLES[item.rarity]
                              }`}
                            >
                              {item.rarity}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleConsumeTreat(item)}
                        className="shrink-0 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-95"
                      >
                        Use · {item.cost}c
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent Consumable Log */}
              <div className="rounded-2xl border border-purple-100 bg-white/75 p-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                  Recent Treats &amp; Toys
                </h3>
                {recentConsumables.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Treat {pet.name} to Boba, Ramen, or Laser play above!
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {recentConsumables.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between text-[11px] text-slate-600"
                      >
                        <span className="font-semibold text-[#1E1B4B]">
                          {log.itemName} (-{log.coinsSpent}c)
                        </span>
                        <span>
                          +{log.energyDelta}⚡ +{log.happinessDelta}💖
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
