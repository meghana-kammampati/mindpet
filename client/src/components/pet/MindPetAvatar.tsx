import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Sparkles } from "lucide-react";

interface MindPetAvatarProps {
  name?: string;
  stage?: string;
  state?: "idle" | "eating" | "playing" | "sleeping" | "cuddling" | "happy" | "celebrating";
  size?: "sm" | "md" | "lg";
  hat?: string | null;
  bg?: string;
  transparentBg?: boolean;
  isPetting?: boolean;
  isWaking?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  onPointerDown?: React.PointerEventHandler<HTMLButtonElement>;
  onPointerUp?: React.PointerEventHandler<HTMLButtonElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLButtonElement>;
}

const SIZE_CLASSES = {
  sm: "w-20 h-20",
  md: "w-32 h-32",
  lg: "w-48 h-48",
};

const BG_CLASSES: Record<string, string> = {
  "bg-lavender": "from-[#F3E8FF] via-[#FFFFFF] to-[#E0F2FE]",
  "bg-sky": "from-[#E0F2FE] via-[#F0F9FF] to-[#DBEAFE]",
  "bg-sunset": "from-[#FCE7F3] via-[#FEF3C7] to-[#EDE9FE]",
  "bg-night": "from-[#312E81] via-[#4C1D95] to-[#1E1B4B]",
};

export function MindPetAvatar({
  name = "Mochi",
  stage = "Baby",
  state = "idle",
  size = "md",
  hat = null,
  bg = "bg-lavender",
  transparentBg = false,
  isPetting = false,
  isWaking = false,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
}: MindPetAvatarProps) {
  const isNight = bg === "bg-night";
  const isSleeping = state === "sleeping";
  const isEgg = stage === "Egg";
  const isTeen = stage === "Teen";
  const isGuardian = stage === "Evolved Guardian";
  const showHappyBlush = isPetting || state === "cuddling" || state === "celebrating";

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
      aria-label={`${name} (${stage})`}
      className={`relative flex items-center justify-center ${
        transparentBg
          ? "bg-transparent"
          : `rounded-full bg-gradient-to-br ${
              BG_CLASSES[bg] || BG_CLASSES["bg-lavender"]
            } border-2 border-[#E9D5FF] shadow-[0_14px_34px_-10px_rgba(168,85,247,0.32)]`
      } ${SIZE_CLASSES[size]} ${
        onClick || onPointerDown ? "cursor-pointer" : "cursor-default"
      } select-none touch-none`}
      animate={
        isWaking
          ? { scaleY: [0.94, 1.09, 1], scaleX: [1.04, 0.96, 1], y: [0, -10, 0] }
          : isPetting
          ? { scaleX: [1, 1.09, 0.96, 1.05, 1], scaleY: [1, 0.92, 1.05, 0.96, 1] }
          : state === "playing" || state === "celebrating"
          ? { y: [0, -18, 0], rotate: [0, -7, 7, 0], scale: [1, 1.08, 1] }
          : state === "eating"
          ? { scale: [1, 1.07, 0.97, 1.04, 1] }
          : state === "cuddling"
          ? { scale: [1, 1.07, 1], rotate: [-3, 3, -3, 0] }
          : isSleeping
          ? { scale: [1, 1.035, 1], y: [0, 2, 0] }
          : { y: [0, -5, 0] }
      }
      transition={{
        duration: isPetting
          ? 0.45
          : state === "playing" || state === "celebrating"
          ? 0.7
          : isSleeping
          ? 3.8
          : 3.2,
        repeat: isWaking ? 1 : Infinity,
        ease: "easeInOut",
      }}
      whileHover={onClick || onPointerDown ? { scale: 1.04 } : undefined}
      whileTap={onClick || onPointerDown ? { scaleX: 1.08, scaleY: 0.92 } : undefined}
    >
      {/* Night stars */}
      {isNight && !transparentBg && (
        <span className="pointer-events-none absolute inset-3 rounded-full opacity-70">
          <span className="absolute left-3 top-3 h-1.5 w-1.5 rounded-full bg-amber-200 animate-pulse" />
          <span className="absolute right-5 top-5 h-1 w-1 rounded-full bg-white animate-pulse" />
          <span className="absolute left-5 bottom-6 h-1 w-1 rounded-full bg-sky-200" />
        </span>
      )}

      {/* Stage badge sparkle */}
      {!transparentBg && (
        <motion.span
          className="absolute -top-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#A855F7] shadow-sm border border-[#E9D5FF]"
          animate={{ rotate: [0, 12, -10, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
        >
          <Sparkles className="h-3.5 w-3.5" />
        </motion.span>
      )}

      {/* Sleeping Zzz */}
      <AnimatePresence>
        {isSleeping && (
          <div className="pointer-events-none absolute -top-4 right-3 flex items-end gap-1">
            {["Z", "z", "z"].map((letter, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0, y: 6, scale: 0.7 }}
                animate={{
                  opacity: [0, 1, 0],
                  y: [4, -18 - idx * 6],
                  x: [0, idx * 4],
                  scale: [0.8, 1.15, 0.9],
                }}
                transition={{
                  duration: 2.4,
                  repeat: Infinity,
                  delay: idx * 0.45,
                  ease: "easeOut",
                }}
                className="font-extrabold text-purple-300 drop-shadow-xs"
                style={{ fontSize: idx === 0 ? "16px" : idx === 1 ? "13px" : "11px" }}
              >
                {letter}
              </motion.span>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Cuddling Hearts */}
      <AnimatePresence>
        {state === "cuddling" && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.6 }}
            animate={{ opacity: [0, 1, 0], y: -26, scale: [0.8, 1.2, 0.9] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, repeat: Infinity }}
            className="pointer-events-none absolute -top-3 left-3 text-rose-400"
          >
            <Heart className="h-5 w-5 fill-rose-400" />
          </motion.div>
        )}
      </AnimatePresence>

      <svg
        viewBox="0 0 120 120"
        className="h-[82%] w-[82%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="mindpetBody" x1="60" y1="30" x2="60" y2="105" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" />
            <stop offset="0.55" stopColor="#F3E8FF" />
            <stop offset="1" stopColor="#DDD6FE" />
          </linearGradient>
          <linearGradient id="guardianAura" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop stopColor="#C084FC" stopOpacity="0.45" />
            <stop offset="1" stopColor="#38BDF8" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* Evolved Guardian Wings & Aura */}
        {isGuardian && (
          <g>
            <circle cx="60" cy="64" r="46" fill="url(#guardianAura)" />
            <path d="M24 62C12 52 10 68 24 76" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="2" />
            <path d="M96 62C108 52 110 68 96 76" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="2" />
          </g>
        )}

        {isEgg ? (
          /* EGG STAGE */
          <g>
            <ellipse
              cx="60"
              cy="66"
              rx="28"
              ry="34"
              fill="url(#mindpetBody)"
              stroke="#C084FC"
              strokeWidth="2.5"
            />
            <path
              d="M36 58L46 53L54 60L64 52L73 59L84 55"
              stroke="#A855F7"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.65"
            />
            <circle cx="49" cy="70" r="3" fill="#1E1B4B" />
            <circle cx="71" cy="70" r="3" fill="#1E1B4B" />
            <path d="M55 77C58 80 62 80 65 77" stroke="#1E1B4B" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        ) : (
          /* BABY / TEEN / EVOLVED GUARDIAN */
          <g>
            {/* Sprout or Ears */}
            {isTeen || isGuardian ? (
              <>
                <ellipse cx="40" cy="36" rx="7" ry="13" transform="rotate(-18 40 36)" fill="#E9D5FF" stroke="#A855F7" strokeWidth="2" />
                <ellipse cx="80" cy="36" rx="7" ry="13" transform="rotate(18 80 36)" fill="#E9D5FF" stroke="#A855F7" strokeWidth="2" />
              </>
            ) : null}

            {/* Top sprout */}
            <path d="M60 32C60 23 64 17 72 15" stroke="#22C55E" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="73" cy="17" rx="9" ry="5" transform="rotate(-20 73 17)" fill="#86EFAC" stroke="#22C55E" strokeWidth="1.8" />

            {/* Soft round body */}
            <ellipse
              cx="60"
              cy="68"
              rx={isGuardian ? 36 : isTeen ? 34 : 31}
              ry={isGuardian ? 33 : isTeen ? 31 : 29}
              fill="url(#mindpetBody)"
              stroke="#A855F7"
              strokeWidth="2.4"
            />

            {/* Blush cheeks */}
            <ellipse
              cx="39"
              cy="70"
              rx={showHappyBlush ? 7.2 : 5.5}
              ry={showHappyBlush ? 4.2 : 3.2}
              fill={showHappyBlush ? "#F472B6" : "#F9A8D4"}
              opacity={showHappyBlush ? 0.92 : 0.75}
            />
            <ellipse
              cx="81"
              cy="70"
              rx={showHappyBlush ? 7.2 : 5.5}
              ry={showHappyBlush ? 4.2 : 3.2}
              fill={showHappyBlush ? "#F472B6" : "#F9A8D4"}
              opacity={showHappyBlush ? 0.92 : 0.75}
            />

            {/* Eyes */}
            {isSleeping ? (
              <>
                <path d="M42 61C44.5 64 48.5 64 51 61" stroke="#1E1B4B" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M69 61C71.5 64 75.5 64 78 61" stroke="#1E1B4B" strokeWidth="2.8" strokeLinecap="round" />
              </>
            ) : showHappyBlush || state === "happy" ? (
              <>
                <path d="M42 62C44 57.5 49 57.5 51 62" stroke="#1E1B4B" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M69 62C71 57.5 76 57.5 78 62" stroke="#1E1B4B" strokeWidth="2.8" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="46" cy="60" r="4.3" fill="#1E1B4B" />
                <circle cx="74" cy="60" r="4.3" fill="#1E1B4B" />
                <circle cx="47.4" cy="58.5" r="1.4" fill="#FFFFFF" />
                <circle cx="75.4" cy="58.5" r="1.4" fill="#FFFFFF" />
              </>
            )}

            {/* Mouth */}
            {isWaking ? (
              <ellipse cx="60" cy="72" rx="4.2" ry="5.2" fill="#FDA4AF" stroke="#1E1B4B" strokeWidth="1.8" />
            ) : state === "eating" || state === "playing" || state === "celebrating" ? (
              <ellipse cx="60" cy="72" rx="5" ry="4.5" fill="#FB7185" stroke="#1E1B4B" strokeWidth="1.8" />
            ) : isSleeping ? (
              <circle cx="60" cy="72" r="2.2" fill="#1E1B4B" opacity="0.6" />
            ) : (
              <path d="M53 71C56 75 64 75 67 71" stroke="#1E1B4B" strokeWidth="2.6" strokeLinecap="round" />
            )}

            {/* Cozy scarf for Teen & Guardian */}
            {(isTeen || isGuardian) && (
              <path
                d="M35 86C48 93 72 93 85 86C86 90 84 94 80 95C68 100 52 100 40 95C36 94 34 90 35 86Z"
                fill="#38BDF8"
                stroke="#0284C7"
                strokeWidth="1.8"
              />
            )}
          </g>
        )}

        {/* Equipped Hats */}
        {hat === "hat-sprout" && (
          <g>
            <ellipse cx="52" cy="31" rx="7" ry="4" transform="rotate(-15 52 31)" fill="#4ADE80" stroke="#16A34A" strokeWidth="1.6" />
            <ellipse cx="68" cy="31" rx="7" ry="4" transform="rotate(15 68 31)" fill="#4ADE80" stroke="#16A34A" strokeWidth="1.6" />
          </g>
        )}
        {hat === "hat-beanie" && (
          <g>
            <path d="M38 42C40 24 80 24 82 42Z" fill="#A855F7" stroke="#7E22CE" strokeWidth="2" />
            <rect x="35" y="38" width="50" height="8" rx="4" fill="#C084FC" stroke="#7E22CE" strokeWidth="1.8" />
            <circle cx="60" cy="24" r="4.5" fill="#F3E8FF" stroke="#7E22CE" strokeWidth="1.5" />
          </g>
        )}
        {hat === "hat-headphones" && (
          <g>
            <path d="M27 58C27 32 93 32 93 58" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
            <rect x="22" y="53" width="9" height="17" rx="4" fill="#0284C7" />
            <rect x="89" y="53" width="9" height="17" rx="4" fill="#0284C7" />
          </g>
        )}
        {hat === "hat-star" && (
          <g>
            <ellipse cx="60" cy="22" rx="18" ry="5" stroke="#FBBF24" strokeWidth="3" fill="none" />
            <circle cx="60" cy="22" r="2.5" fill="#FDE68A" />
          </g>
        )}
      </svg>
    </motion.button>
  );
}
