import React, { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CloudRain,
  Eye,
  Heart,
  Lightbulb,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { MindPetAvatar } from "./MindPetAvatar";

interface HeartParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

interface PetRoomSceneProps {
  name: string;
  stage: string;
  state: "idle" | "eating" | "playing" | "sleeping" | "cuddling" | "happy" | "celebrating";
  hat: string | null;
  bg: string;
  roomDecor: string[];
  lampOverride: "on" | "off" | null;
  windowWeather: "auto" | "rainy";
  topHabitStreak: number;
  previewLabel?: string | null;
  burstLabel?: string | null;
  isPetting?: boolean;
  isWaking?: boolean;
  cuddleProgress?: number;
  cuddleModeActive?: boolean;
  napProgressPct?: number;
  napSecondsLeft?: number;
  onPetTap?: () => void;
  onPetHoldStart?: () => void;
  onPetHoldEnd?: () => void;
  onWakeUp?: () => void;
  onToggleLamp?: () => void;
  onToggleWindowWeather?: () => void;
}

const WALL_THEMES: Record<string, string> = {
  "bg-lavender": "from-[#F6EEFF] via-[#F3E8FF] to-[#E0F2FE]",
  "bg-sky": "from-[#E0F2FE] via-[#ECFEFF] to-[#DBEAFE]",
  "bg-sunset": "from-[#FCE7F3] via-[#FEF3C7] to-[#EDE9FE]",
  "bg-night": "from-[#1E1B4B] via-[#312E81] to-[#4C1D95]",
};

const FLOOR_THEMES: Record<string, string> = {
  "bg-lavender": "bg-[#EDE9FE]/90 border-[#DDD6FE]",
  "bg-sky": "bg-[#DBEAFE]/90 border-[#BFDBFE]",
  "bg-sunset": "bg-[#FDE68A]/45 border-[#FCD34D]/60",
  "bg-night": "bg-[#1E1B4B]/95 border-[#4338CA]/50",
};

function getTimeOfDay(): "day" | "evening" | "night" {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "evening";
  return "night";
}

function isNightLampWindow(): boolean {
  const hour = new Date().getHours();
  return hour >= 19 || hour < 6;
}

export function PetRoomScene({
  name,
  stage,
  state,
  hat,
  bg,
  roomDecor,
  lampOverride,
  windowWeather,
  topHabitStreak,
  previewLabel = null,
  burstLabel = null,
  isPetting = false,
  isWaking = false,
  cuddleProgress = 0,
  cuddleModeActive = false,
  napProgressPct = 0,
  napSecondsLeft = 0,
  onPetTap,
  onPetHoldStart,
  onPetHoldEnd,
  onWakeUp,
  onToggleLamp,
  onToggleWindowWeather,
}: PetRoomSceneProps) {
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [clickHearts, setClickHearts] = useState<HeartParticle[]>([]);

  const isNapActive = state === "sleeping";
  const localTimeOfDay = getTimeOfDay();
  const effectiveTimeOfDay = isNapActive ? "night" : localTimeOfDay;
  const isNightBg = bg === "bg-night";

  // During nap, Desk Lamp glows warmly automatically if placed
  const isLampOn = isNapActive
    ? true
    : lampOverride === "on"
    ? true
    : lampOverride === "off"
    ? false
    : isNightLampWindow();

  const hasWindow = roomDecor.includes("decor-window");
  const hasLamp = roomDecor.includes("decor-lamp");
  const hasPlant = roomDecor.includes("decor-plant");
  const hasBookshelf = roomDecor.includes("decor-bookshelf");

  const plantStage =
    topHabitStreak >= 7 ? "blooming" : topHabitStreak >= 3 ? "leafy" : "sprout";

  const windowSkyClass =
    !isNapActive && windowWeather === "rainy"
      ? "from-slate-500 via-sky-700 to-slate-600"
      : effectiveTimeOfDay === "day"
      ? "from-sky-300 via-sky-200 to-blue-100"
      : effectiveTimeOfDay === "evening"
      ? "from-purple-500 via-rose-400 to-amber-300"
      : "from-indigo-950 via-slate-900 to-purple-950";

  const spawnHeartsAt = (clientX?: number, clientY?: number, count = 3) => {
    const rect = sceneRef.current?.getBoundingClientRect();
    const baseX =
      rect && typeof clientX === "number" && clientX > 0
        ? clientX - rect.left
        : rect
        ? rect.width / 2
        : 200;
    const baseY =
      rect && typeof clientY === "number" && clientY > 0
        ? clientY - rect.top
        : rect
        ? rect.height / 2 + 10
        : 170;

    const batch: HeartParticle[] = Array.from({ length: count }).map((_, idx) => ({
      id: Date.now() + Math.random() + idx,
      x: baseX + (Math.random() * 24 - 12),
      y: baseY + (Math.random() * 14 - 7),
      dx: Math.random() * 64 - 32,
      dy: -(36 + Math.random() * 38),
    }));

    setClickHearts((prev) => [...prev.slice(-14), ...batch]);
    setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setClickHearts((prev) => prev.filter((h) => !ids.has(h.id)));
    }, 900);
  };

  const handleAvatarClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isNapActive) return;
    spawnHeartsAt(e.clientX, e.clientY, 4);
    onPetTap?.();
  };

  const handleAvatarPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isNapActive) return;
    spawnHeartsAt(e.clientX, e.clientY, 2);
    onPetHoldStart?.();
  };

  return (
    <div
      ref={sceneRef}
      className={`relative w-full h-72 sm:h-80 rounded-3xl overflow-hidden border border-purple-200/80 bg-gradient-to-b ${
        WALL_THEMES[bg] || WALL_THEMES["bg-lavender"]
      } shadow-inner select-none`}
    >
      {/* Night Theme Background Stars */}
      {(isNightBg || isNapActive) && (
        <div className="pointer-events-none absolute inset-0 opacity-75">
          <span className="absolute left-8 top-6 h-1.5 w-1.5 rounded-full bg-amber-200 animate-pulse" />
          <span className="absolute right-12 top-8 h-1 w-1 rounded-full bg-white animate-pulse" />
          <span className="absolute left-1/2 top-5 h-1 w-1 rounded-full bg-sky-200" />
        </div>
      )}

      {/* Cozy Power-Nap Room Dimming Overlay */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 bg-[#0F172A]/40 transition-opacity duration-700 ${
          isNapActive ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Warm Lamp Ambient Glow Overlay */}
      {hasLamp && isLampOn && (
        <div
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-500"
          style={{
            background: isNapActive
              ? "radial-gradient(circle at 82% 58%, rgba(253, 224, 71, 0.5) 0%, rgba(251, 191, 36, 0.22) 42%, transparent 76%)"
              : "radial-gradient(circle at 82% 58%, rgba(253, 224, 71, 0.38) 0%, rgba(251, 191, 36, 0.14) 36%, transparent 70%)",
          }}
        />
      )}

      {/* Floor */}
      <div
        className={`absolute inset-x-0 bottom-0 h-20 border-t ${
          FLOOR_THEMES[bg] || FLOOR_THEMES["bg-lavender"]
        }`}
      />
      {/* Cozy Rug under Mochi */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 h-9 w-48 rounded-full bg-white/60 border border-purple-200/70 shadow-xs" />

      {/* Live Preview Pill */}
      <AnimatePresence>
        {previewLabel && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute top-3 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#1E1B4B]/85 px-3 py-1 text-[11px] font-bold text-white shadow-md backdrop-blur-xs"
          >
            <Eye className="h-3.5 w-3.5 text-purple-300" />
            Preview: {previewLabel}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cozy Power-Nap Bar & Wake Up Control */}
      <AnimatePresence>
        {isNapActive && !previewLabel && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 rounded-2xl bg-[#1E1B4B]/90 px-3.5 py-2 text-white shadow-lg backdrop-blur-xs border border-purple-400/30"
          >
            <Moon className="h-4 w-4 text-amber-200 shrink-0" />
            <div className="w-28 sm:w-36">
              <div className="flex justify-between text-[10px] font-bold text-purple-100">
                <span>Cozy Nap</span>
                <span>{napSecondsLeft > 0 ? `${napSecondsLeft}s` : "Rested"}</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-200 to-purple-300 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(8, napProgressPct))}%` }}
                />
              </div>
            </div>
            {onWakeUp && (
              <button
                type="button"
                onClick={onWakeUp}
                className="rounded-xl bg-amber-300 px-2.5 py-1 text-[11px] font-extrabold text-[#1E1B4B] hover:bg-amber-200 transition cursor-pointer"
              >
                Wake Up {name}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Cuddle Heart Meter */}
      <AnimatePresence>
        {!isNapActive && !previewLabel && (cuddleModeActive || cuddleProgress > 0) && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-1.5 shadow-md border border-rose-200"
          >
            <Heart className="h-4 w-4 text-rose-500 fill-rose-500 shrink-0 animate-pulse" />
            <div className="w-36 sm:w-44">
              <div className="flex justify-between text-[10px] font-bold text-rose-900">
                <span>Pet {name} (tap 3x or hold)</span>
                <span>{Math.round(cuddleProgress)}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-rose-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-400 to-pink-500 transition-all duration-150"
                  style={{ width: `${Math.min(100, cuddleProgress)}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. SMART WINDOW (Top-Left Wall) */}
      {hasWindow && (
        <button
          type="button"
          onClick={onToggleWindowWeather}
          title={`Smart Window (${effectiveTimeOfDay}${windowWeather === "rainy" && !isNapActive ? " · Rainy" : ""}) — click to toggle Rain`}
          className="group absolute left-5 top-5 z-10 flex flex-col items-center cursor-pointer"
        >
          <div
            className={`relative h-24 w-28 overflow-hidden rounded-2xl border-4 border-white bg-gradient-to-b ${windowSkyClass} shadow-md transition-transform group-hover:scale-[1.03]`}
          >
            {/* Sun / Sunset / Moon */}
            {(isNapActive || windowWeather !== "rainy") && effectiveTimeOfDay === "day" && (
              <>
                <span className="absolute right-3 top-2.5 h-5 w-5 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(253,224,71,0.9)]" />
                <span className="absolute left-3 top-6 h-3 w-8 rounded-full bg-white/85" />
                <span className="absolute right-6 top-11 h-2.5 w-6 rounded-full bg-white/75" />
              </>
            )}
            {(isNapActive || windowWeather !== "rainy") && effectiveTimeOfDay === "evening" && (
              <>
                <span className="absolute left-1/2 -translate-x-1/2 bottom-2 h-7 w-7 rounded-full bg-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.9)]" />
                <span className="absolute left-2 top-4 h-2.5 w-7 rounded-full bg-rose-100/70" />
              </>
            )}
            {(isNapActive || windowWeather !== "rainy") && effectiveTimeOfDay === "night" && (
              <>
                <span className="absolute right-3 top-2.5 h-4 w-4 rounded-full bg-amber-100 shadow-[0_0_10px_rgba(254,243,199,0.8)]" />
                <span className="absolute left-4 top-4 h-1 w-1 rounded-full bg-white animate-pulse" />
                <span className="absolute left-10 top-8 h-1.5 w-1.5 rounded-full bg-amber-200 animate-pulse" />
                <span className="absolute right-9 top-10 h-1 w-1 rounded-full bg-white" />
              </>
            )}

            {/* Rainy Streaks */}
            {!isNapActive && windowWeather === "rainy" && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {[18, 38, 58, 78].map((leftPct, i) => (
                  <motion.span
                    key={leftPct}
                    style={{ left: `${leftPct}%` }}
                    initial={{ y: -15, opacity: 0.7 }}
                    animate={{ y: 95, opacity: [0.2, 0.85, 0.2] }}
                    transition={{
                      duration: 0.9,
                      repeat: Infinity,
                      delay: i * 0.22,
                      ease: "linear",
                    }}
                    className="absolute top-0 h-4 w-0.5 rounded-full bg-sky-100"
                  />
                ))}
              </div>
            )}

            {/* Window Mullions */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-white/85" />
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-white/85" />
          </div>
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-slate-600 shadow-xs">
            {!isNapActive && windowWeather === "rainy" ? (
              <>
                <CloudRain className="h-2.5 w-2.5 text-sky-600" />
                Rainy
              </>
            ) : (
              <>
                <Sun className="h-2.5 w-2.5 text-amber-500" />
                {effectiveTimeOfDay === "day"
                  ? "Sunny"
                  : effectiveTimeOfDay === "evening"
                  ? "Sunset"
                  : "Starry"}
              </>
            )}
          </span>
        </button>
      )}

      {/* 2. BOOKSHELF (Back Right Wall) */}
      {hasBookshelf && (
        <div className="pointer-events-none absolute right-6 top-6 z-10 hidden sm:block">
          <svg width="96" height="92" viewBox="0 0 96 92" fill="none">
            <rect x="6" y="6" width="84" height="80" rx="8" fill="#FDE68A" fillOpacity="0.55" stroke="#D97706" strokeOpacity="0.35" strokeWidth="2" />
            <rect x="10" y="38" width="76" height="5" rx="2" fill="#D97706" fillOpacity="0.35" />
            <rect x="10" y="72" width="76" height="5" rx="2" fill="#D97706" fillOpacity="0.35" />
            <rect x="15" y="14" width="10" height="24" rx="2" fill="#A855F7" />
            <rect x="27" y="18" width="9" height="20" rx="2" fill="#38BDF8" />
            <rect x="38" y="12" width="11" height="26" rx="2" fill="#FB7185" />
            <rect x="51" y="19" width="8" height="19" rx="2" fill="#34D399" />
            <rect x="66" y="25" width="12" height="13" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
            <path d="M78 28C82 28 82 35 78 35" stroke="#94A3B8" strokeWidth="1.5" />
            <rect x="16" y="48" width="12" height="24" rx="2" fill="#6366F1" />
            <rect x="30" y="51" width="10" height="21" rx="2" fill="#F59E0B" />
            <rect x="42" y="46" width="10" height="26" rx="2" fill="#C084FC" />
            <rect x="56" y="54" width="22" height="18" rx="3" fill="#BAE6FD" />
          </svg>
        </div>
      )}

      {/* 3. POTTED PLANT (Bottom-Left Floor, grows with streak) */}
      {hasPlant && (
        <div
          title={`Streak Plant (${plantStage} · ${topHabitStreak}d streak)`}
          className="absolute left-5 bottom-6 z-20 flex flex-col items-center"
        >
          <svg width="72" height="86" viewBox="0 0 72 86" fill="none">
            {plantStage === "sprout" && (
              <g>
                <path d="M36 58V40" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" />
                <ellipse cx="28" cy="40" rx="8" ry="4.5" transform="rotate(-25 28 40)" fill="#86EFAC" stroke="#16A34A" strokeWidth="1.6" />
                <ellipse cx="44" cy="42" rx="8" ry="4.5" transform="rotate(25 44 42)" fill="#4ADE80" stroke="#16A34A" strokeWidth="1.6" />
              </g>
            )}
            {plantStage === "leafy" && (
              <g>
                <path d="M36 58V28" stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M36 46C28 42 22 36 20 30" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M36 44C44 40 50 34 52 28" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" />
                <ellipse cx="21" cy="30" rx="9" ry="5" transform="rotate(-28 21 30)" fill="#4ADE80" stroke="#15803D" strokeWidth="1.6" />
                <ellipse cx="51" cy="28" rx="9" ry="5" transform="rotate(28 51 28)" fill="#4ADE80" stroke="#15803D" strokeWidth="1.6" />
                <ellipse cx="36" cy="23" rx="7" ry="10" fill="#86EFAC" stroke="#15803D" strokeWidth="1.6" />
              </g>
            )}
            {plantStage === "blooming" && (
              <g>
                <path d="M36 58V24" stroke="#15803D" strokeWidth="3.8" strokeLinecap="round" />
                <path d="M36 48C26 42 20 36 17 28" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
                <path d="M36 46C46 40 52 34 55 26" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
                <ellipse cx="18" cy="31" rx="10" ry="5.5" transform="rotate(-25 18 31)" fill="#4ADE80" stroke="#15803D" strokeWidth="1.6" />
                <ellipse cx="54" cy="29" rx="10" ry="5.5" transform="rotate(25 54 29)" fill="#4ADE80" stroke="#15803D" strokeWidth="1.6" />
                <ellipse cx="28" cy="39" rx="8" ry="4.5" transform="rotate(-15 28 39)" fill="#86EFAC" stroke="#15803D" strokeWidth="1.5" />
                <ellipse cx="44" cy="39" rx="8" ry="4.5" transform="rotate(15 44 39)" fill="#86EFAC" stroke="#15803D" strokeWidth="1.5" />
                <circle cx="36" cy="20" r="6" fill="#F472B6" />
                <circle cx="36" cy="20" r="2.5" fill="#FDE68A" />
                <circle cx="17" cy="23" r="5" fill="#C084FC" />
                <circle cx="17" cy="23" r="2" fill="#FEF3C7" />
                <circle cx="55" cy="22" r="5" fill="#F472B6" />
                <circle cx="55" cy="22" r="2" fill="#FDE68A" />
              </g>
            )}
            <path d="M22 56H50L46 80H26L22 56Z" fill="#FB923C" stroke="#C2410C" strokeWidth="1.8" />
            <rect x="19" y="53" width="34" height="6" rx="3" fill="#FDBA74" stroke="#C2410C" strokeWidth="1.8" />
          </svg>
          <span className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-emerald-700 shadow-xs">
            {plantStage === "blooming"
              ? `Blooming (${topHabitStreak}d)`
              : plantStage === "leafy"
              ? `Leafy (${topHabitStreak}d)`
              : `Sprout (${topHabitStreak}d)`}
          </span>
        </div>
      )}

      {/* 4. DESK LAMP (Bottom-Right Floor, auto night/nap glow or manual click) */}
      {hasLamp && (
        <button
          type="button"
          onClick={onToggleLamp}
          title="Desk Lamp — auto-glows at night (7 PM–6 AM) or click to toggle"
          className="group absolute right-5 bottom-6 z-20 flex flex-col items-center cursor-pointer"
        >
          <svg width="70" height="96" viewBox="0 0 70 96" fill="none">
            {isLampOn && (
              <polygon points="22,36 48,36 62,78 8,78" fill="#FDE047" fillOpacity="0.32" />
            )}
            <rect x="14" y="72" width="42" height="5" rx="2.5" fill="#C084FC" />
            <rect x="20" y="77" width="4" height="16" rx="2" fill="#9333EA" />
            <rect x="46" y="77" width="4" height="16" rx="2" fill="#9333EA" />
            <ellipse cx="35" cy="70" rx="11" ry="3.5" fill="#475569" />
            <path d="M38 69C44 54 44 38 35 28" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
            <path
              d="M20 36L28 20H42L50 36H20Z"
              fill={isLampOn ? "#FEF08A" : "#E2E8F0"}
              stroke="#475569"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {isLampOn && <circle cx="35" cy="36" r="4" fill="#FACC15" />}
          </svg>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-amber-800 shadow-xs transition group-hover:bg-white">
            <Lightbulb className={`h-2.5 w-2.5 ${isLampOn ? "text-amber-500 fill-amber-400" : "text-slate-400"}`} />
            {isLampOn ? "Lit" : "Off"}
            {!isNapActive && lampOverride === null ? " · Auto" : ""}
          </span>
        </button>
      )}

      {/* Floating Tap/Hold Heart Bursts */}
      <AnimatePresence>
        {clickHearts.map((h) => (
          <motion.span
            key={h.id}
            initial={{ opacity: 1, x: h.x, y: h.y, scale: 0.5 }}
            animate={{ opacity: 0, x: h.x + h.dx, y: h.y + h.dy, scale: 1.25 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: "easeOut" }}
            className="pointer-events-none absolute left-0 top-0 z-30 text-rose-500"
          >
            <Heart className="h-5 w-5 fill-rose-400 drop-shadow-xs" />
          </motion.span>
        ))}
      </AnimatePresence>

      {/* CENTER MOCHI */}
      <div className="relative z-20 flex h-full items-end justify-center pb-5">
        <div className="relative flex flex-col items-center">
          {/* Consumable / Happy / Wake Burst Feedback */}
          <AnimatePresence>
            {burstLabel && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.8 }}
                animate={{ opacity: 1, y: -22, scale: 1.05 }}
                exit={{ opacity: 0, y: -38 }}
                transition={{ duration: 0.5 }}
                className="pointer-events-none absolute -top-6 z-30 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#9333EA] shadow-md border border-purple-200"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                {burstLabel}
              </motion.div>
            )}
          </AnimatePresence>

          <MindPetAvatar
            name={name}
            stage={stage}
            state={state}
            size="lg"
            hat={hat}
            bg={bg}
            transparentBg
            isPetting={isPetting}
            isWaking={isWaking}
            onClick={handleAvatarClick}
            onPointerDown={handleAvatarPointerDown}
            onPointerUp={onPetHoldEnd}
            onPointerLeave={onPetHoldEnd}
          />
        </div>
      </div>
    </div>
  );
}
