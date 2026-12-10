export function formatLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isValidDateKey(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function parseDateKeyUTC(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function diffDays(dateKeyA, dateKeyB) {
  const ms = parseDateKeyUTC(dateKeyB) - parseDateKeyUTC(dateKeyA);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function recalculateHabitStreaks(completedDateKeys, referenceTodayKey = formatLocalDateKey()) {
  const sorted = Array.from(new Set(completedDateKeys)).sort();
  if (sorted.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
    };
  }

  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (diffDays(sorted[i - 1], sorted[i]) === 1) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  const latest = sorted[sorted.length - 1];
  const gapFromToday = diffDays(latest, referenceTodayKey);

  let currentStreak = 0;
  if (gapFromToday <= 1) {
    currentStreak = 1;
    for (let i = sorted.length - 1; i > 0; i--) {
      if (diffDays(sorted[i - 1], sorted[i]) === 1) {
        currentStreak += 1;
      } else {
        break;
      }
    }
  }

  return {
    currentStreak,
    longestStreak,
    lastCompletedDate: latest,
  };
}
