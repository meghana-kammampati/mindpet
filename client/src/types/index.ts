export interface User {
  id: string;
  name: string;
  email: string;
  aiConsent: boolean;
  createdAt: string;
}

export interface Pet {
  id: string;
  userId: string;
  name: string;
  level: number;
  xp: number;
  coins: number;
  hunger: number;
  happiness: number;
  energy: number;
  stage: "Egg" | "Baby" | "Teen" | "Evolved Guardian" | string;
  equippedHat: string | null;
  equippedBg: string;
  unlockedItems: string[];
  roomDecor?: string[];
  lampOverride?: "on" | "off" | null;
  windowWeather?: "auto" | "rainy";
  isSleeping?: boolean;
  sleepRemainingMs?: number;
  cooldowns?: {
    feedMs: number;
    playMs: number;
    napMs: number;
    cuddleMs: number;
  };
}

export interface ShopItem {
  id: string;
  type: "hat" | "bg" | "decor";
  category: "Hats" | "Rooms";
  name: string;
  cost: number;
  rarity: "Common" | "Rare" | "Milestone";
  description: string;
  milestone?: {
    kind: "sleep7h" | "activities";
    target: number;
    unitLabel: string;
  };
  milestoneProgress?: {
    current: number;
    rawCurrent: number;
    target: number;
    met: boolean;
    label: string;
  };
}

export interface ConsumableItem {
  id: string;
  type: "treat";
  category: "Treats";
  name: string;
  cost: number;
  rarity: "Common" | "Rare";
  energyDelta: number;
  happinessDelta: number;
  hungerDelta: number;
  xpDelta: number;
  description: string;
}

export interface PetConsumableLog {
  id: string;
  itemId: string;
  itemName: string;
  coinsSpent: number;
  energyDelta: number;
  happinessDelta: number;
  hungerDelta: number;
  createdAt: string;
}

export interface PetWellnessStats {
  topHabitStreak: number;
  sleep7hDays: number;
  activityCount: number;
}

export interface CrisisResource {
  name: string;
  action: string;
  url: string;
}

export interface AiPipelineResult {
  ranAi: boolean;
  consentDisabled?: boolean;
  sentiment: string | null;
  patterns: string | null;
  triggers: string[];
  tip: string | null;
  safetyTriggered: boolean;
  crisisResources: CrisisResource[];
  aiStatus?: {
    available: boolean;
    status?: number;
    message?: string;
    skippedReason?: string;
  };
}

export interface MoodEntry {
  id: string;
  dateKey: string;
  mood: "Happy" | "Calm" | "Neutral" | "Sad" | "Anxious" | "Stressed";
  moodScore: number;
  note: string;
  triggers: string[];
  aiSentiment: string | null;
  aiPatterns: string | null;
  aiTip: string | null;
  safetyTriggered: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  moodTag: string | null;
  triggers: string[];
  aiSentiment: string | null;
  aiPatterns: string | null;
  aiTip: string | null;
  safetyTriggered: boolean;
  encryptedAtRest: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  title: string;
  category: string;
  isSleepTracker: boolean;
  targetValue: number | null;
  unit: string | null;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  completedToday: boolean;
  todayValue: number | null;
  weeklyRate: number;
  monthlyRate: number;
  weeklyHistory: { dateKey: string; completed: boolean; value: number | null }[];
}

export interface Conversation {
  id: string;
  title: string;
  includeMoodContext: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  safetyTriggered: boolean;
  createdAt: string;
}
