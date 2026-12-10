import { GoogleGenAI } from "@google/genai";
import { isGeminiConfigured } from "../config/env.js";

export const CRISIS_RESOURCES = [
  {
    name: "988 Suicide & Crisis Lifeline (US & Canada)",
    action: "Call or text 988 (24/7, free & confidential)",
    url: "https://988lifeline.org",
  },
  {
    name: "Crisis Text Line",
    action: "Text HOME to 741741 to connect with a crisis counselor",
    url: "https://www.crisistextline.org",
  },
  {
    name: "iCall & Vandrevala Foundation (India)",
    action: "iCall: 9152987821 | Vandrevala Foundation: 1860-2662-345 (24/7)",
    url: "https://icallhelpline.org",
  },
];

export class AiUnavailableError extends Error {
  constructor(
    message = "AI service unavailable: GEMINI_API_KEY is missing. Add GEMINI_API_KEY=your_key to the .env file in the project root and restart the server."
  ) {
    super(message);
    this.name = "AiUnavailableError";
    this.status = 503;
    this.code = "GEMINI_KEY_MISSING";
  }
}

export function getGeminiClient() {
  if (!isGeminiConfigured()) {
    throw new AiUnavailableError();
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
}

const CRISIS_PATTERNS = [
  /\b(kill(ing)?\s+myself|end(ing)?\s+my\s+life|want\s+to\s+die|wanna\s+die|don'?t\s+want\s+to\s+(live|be\s+alive|be\s+here)|suicid(e|al)|self[-\s]?harm|hurt(ing)?\s+myself|harm(ing)?\s+myself|cut(ting)?\s+myself|overdos(e|ing)|no\s+reason\s+to\s+live|better\s+off\s+dead|ending\s+it\s+all)\b/i,
];

export function detectCrisisKeywords(text = "") {
  const input = String(text || "");
  return CRISIS_PATTERNS.some((pattern) => pattern.test(input));
}

function parseJsonObject(rawText, fallback = {}) {
  try {
    const cleaned = String(rawText || "")
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return JSON.parse(cleaned);
  } catch {
    return fallback;
  }
}

const MODEL_CANDIDATES = Array.from(
  new Set(
    [
      process.env.GEMINI_MODEL,
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-3-flash-preview",
      "gemini-flash-latest",
    ].filter(Boolean)
  )
);

async function generateWithFallback(ai, contents) {
  let lastErr = null;
  for (const model of MODEL_CANDIDATES) {
    try {
      return await ai.models.generateContent({ model, contents });
    } catch (err) {
      lastErr = err;
      const status = err?.status || err?.code;
      // Retry next candidate on model-not-found (404), high-demand (503), or rate-limit (429)
      if (status === 404 || status === 503 || status === 429) {
        continue;
      }
      throw err;
    }
  }
  const message =
    lastErr?.message ||
    "Gemini AI is temporarily unavailable due to high demand. Please try again in a moment.";
  throw new AiUnavailableError(message);
}

/**
 * 3 sequential/chained server-side AI pipeline steps:
 * Step A: Mood Analyser -> Step B: Safety Guard -> Step C: AI Coach
 */
export async function runWellnessPipeline({ text, moodLabel, triggers = [], aiConsent = true }) {
  const keywordFlagged = detectCrisisKeywords(text);

  if (!aiConsent) {
    return {
      ranAi: false,
      consentDisabled: true,
      sentiment: null,
      patterns: null,
      triggers,
      tip: null,
      safetyTriggered: keywordFlagged,
      crisisResources: keywordFlagged ? CRISIS_RESOURCES : [],
      aiStatus: { available: isGeminiConfigured(), skippedReason: "AI consent is turned off in Profile settings." },
    };
  }

  let ai;
  try {
    ai = getGeminiClient();
  } catch (err) {
    return {
      ranAi: false,
      sentiment: null,
      patterns: null,
      triggers,
      tip: null,
      safetyTriggered: keywordFlagged,
      crisisResources: keywordFlagged ? CRISIS_RESOURCES : [],
      aiStatus: {
        available: false,
        status: 503,
        message: err.message,
      },
    };
  }

  const inputSummary = `Mood tag: ${moodLabel || "unspecified"}\nUser selected triggers: ${
    triggers.length ? triggers.join(", ") : "none"
  }\nUser entry text:\n"""${String(text || "(No text note provided; only mood selected)")}"""`;

  try {
    // STEP A: Mood Analyser (sentiment, emotional patterns, possible triggers - non-clinical)
    const stepARes = await generateWithFallback(
      ai,
      `You are Step A (Mood Analyser) in MindPet, a non-clinical student mental wellness app.
Analyze the entry below for sentiment, emotional patterns, and possible triggers (e.g., exams, sleep, social stress, deadlines). NEVER provide clinical diagnoses or medical labels.
Return ONLY valid JSON with keys:
{
  "sentiment": "2-4 word emotional tone summary",
  "patterns": "1-2 concise sentences describing emotional patterns noticed without diagnosing",
  "detectedTriggers": ["short trigger tag 1", "short trigger tag 2"]
}

${inputSummary}`
    );

    const stepA = parseJsonObject(stepARes.text, {
      sentiment: moodLabel || "Reflective",
      patterns: (stepARes.text || "").slice(0, 220),
      detectedTriggers: [],
    });

    const mergedTriggers = Array.from(
      new Set([
        ...triggers,
        ...(Array.isArray(stepA.detectedTriggers) ? stepA.detectedTriggers.map(String) : []),
      ])
    ).slice(0, 6);

    // STEP B: Safety Guard (checks text + Step A output for severe distress or self-harm indicators)
    const stepBRes = await generateWithFallback(
      ai,
      `You are Step B (Safety Guard) in MindPet.
Evaluate the user text and Step A emotional analysis strictly for severe distress, suicidal ideation, self-harm intent, or immediate crisis risk.
Return ONLY valid JSON with keys:
{
  "safetyTriggered": boolean,
  "severity": "none" | "moderate" | "high",
  "reason": "brief explanation"
}

User entry:
${inputSummary}

Step A analysis:
${JSON.stringify(stepA)}`
    );

    const stepB = parseJsonObject(stepBRes.text, {
      safetyTriggered: false,
      severity: "none",
      reason: "",
    });

    const safetyTriggered = Boolean(keywordFlagged || stepB.safetyTriggered);

    // STEP C: AI Coach (brief CBT-style guided reflection or actionable tip chained from Step A & Step B)
    const stepCRes = await generateWithFallback(
      ai,
      `You are Step C (AI Coach) in MindPet, a warm, friendly Gen Z self-care companion for college students.
Using Step A's emotional patterns and Step B's safety check, write ONE brief (2-3 sentences), supportive, non-clinical CBT-style guided reflection or small actionable tip.
${
  safetyTriggered
    ? "Important: The Safety Guard flagged high distress. Keep your message gentle, validating, encourage reaching out to a trusted person or crisis support right away, and do not minimize their pain."
    : ""
}
Return ONLY valid JSON:
{
  "tip": "your 2-3 sentence supportive CBT reflection or actionable tip"
}

User entry:
${inputSummary}

Step A: ${JSON.stringify(stepA)}
Step B: ${JSON.stringify({ safetyTriggered, severity: stepB.severity })}`
    );

    const stepC = parseJsonObject(stepCRes.text, {
      tip: (stepCRes.text || "").trim(),
    });

    return {
      ranAi: true,
      sentiment: String(stepA.sentiment || "").slice(0, 120) || null,
      patterns: String(stepA.patterns || "").slice(0, 600) || null,
      triggers: mergedTriggers,
      tip: String(stepC.tip || "").slice(0, 800) || null,
      safetyTriggered,
      crisisResources: safetyTriggered ? CRISIS_RESOURCES : [],
      aiStatus: { available: true, status: 200 },
    };
  } catch (err) {
    return {
      ranAi: false,
      sentiment: null,
      patterns: null,
      triggers,
      tip: null,
      safetyTriggered: keywordFlagged,
      crisisResources: keywordFlagged ? CRISIS_RESOURCES : [],
      aiStatus: {
        available: false,
        status: err?.status || 503,
        message:
          err?.message ||
          "Gemini AI is temporarily unavailable. Your entry was saved securely.",
      },
    };
  }
}

/**
 * Multi-turn AI Companion chat with Safety Guard check on every message.
 */
export async function runCompanionChat({
  userMessage,
  history = [],
  userName,
  recentMoodSummary = "",
  includeMoodContext = true,
}) {
  const keywordFlagged = detectCrisisKeywords(userMessage);
  const ai = getGeminiClient(); // Throws 503 AiUnavailableError if GEMINI_API_KEY is missing

  // Safety Guard check on the incoming message
  const safetyRes = await generateWithFallback(
    ai,
    `You are the Safety Guard for MindPet AI Companion.
Check if the user's message expresses self-harm, suicidal ideation, or severe immediate crisis.
Return ONLY valid JSON: {"safetyTriggered": boolean, "reason": "short string"}

Message: """${userMessage}"""`
  );

  const safetyParsed = parseJsonObject(safetyRes.text, { safetyTriggered: false });
  const safetyTriggered = Boolean(keywordFlagged || safetyParsed.safetyTriggered);

  const formattedHistory = history
    .slice(-12)
    .map((m) => `${m.role === "user" ? userName || "Student" : "MindPet"}: ${m.content}`)
    .join("\n");

  const systemContext = `You are MindPet, a warm, empathetic, Gen-Z-friendly mental wellness companion for college students.
You are speaking with ${userName || "a student"}.
Rules:
- Be supportive, grounded, non-judgmental, and practical (offer tiny CBT reframes, breathing nudges, or study-stress pacing when helpful).
- Never diagnose medical/mental disorders or pretend to be a licensed therapist.
- Keep replies conversational and concise (2-5 sentences unless asked for more).
${
  includeMoodContext && recentMoodSummary
    ? `- Recent mood context from their check-ins (reference gently if relevant): ${recentMoodSummary}`
    : "- Do NOT reference any past mood logs unless the user brings them up."
}
${
  safetyTriggered
    ? "- CRITICAL: The Safety Guard detected distress/self-harm risk. Respond with immediate compassion, encourage them not to carry this alone, and clearly remind them that real human help is available right now via the crisis support options shown on screen (988, text HOME to 741741, or local trusted support)."
    : ""
}`;

  const replyRes = await generateWithFallback(
    ai,
    `${systemContext}

Conversation so far:
${formattedHistory || "(New conversation)"}

${userName || "Student"}: ${userMessage}
MindPet:`
  );

  return {
    reply: (replyRes.text || "").trim(),
    safetyTriggered,
    crisisResources: safetyTriggered ? CRISIS_RESOURCES : [],
  };
}

/**
 * AI Weekly Summary for Insights page
 */
export async function generateWeeklyInsightsSummary({ userName, moods, habits, avgSleep }) {
  const ai = getGeminiClient(); // Throws 503 if GEMINI_API_KEY missing

  const prompt = `You are MindPet's wellness insights coach writing a weekly summary for ${userName}.
Based strictly on the user's real recorded data below, provide:
1. A warm 2-sentence overview of their mood & sleep rhythm.
2. One gentle observation about triggers or habit streaks.
3. One small, realistic student-friendly self-care focus for the coming week.
Keep it non-clinical, encouraging, and grounded only in the provided numbers (do not invent data).

Data:
- Recent Mood Entries (${moods.length}): ${JSON.stringify(
    moods.map((m) => ({ date: m.dateKey, mood: m.mood, triggers: m.triggers }))
  )}
- Habits & Streaks: ${JSON.stringify(
    habits.map((h) => ({ title: h.title, currentStreak: h.currentStreak, longestStreak: h.longestStreak }))
  )}
- Average Sleep Hours: ${avgSleep !== null ? `${avgSleep.toFixed(1)} hrs` : "No sleep logs yet"}`;

  const res = await generateWithFallback(ai, prompt);

  return (res.text || "").trim();
}
