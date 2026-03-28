import { useState, useEffect } from 'react';

const STREAK_KEY = 'taskflow_streak';

function loadStreak() {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    return raw ? JSON.parse(raw) : { currentStreak: 0, lastActiveDate: null, longestStreak: 0 };
  } catch {
    return { currentStreak: 0, lastActiveDate: null, longestStreak: 0 };
  }
}

function saveStreak(streak) {
  localStorage.setItem(STREAK_KEY, JSON.stringify(streak));
}

export function updateStreak() {
  const today = new Date().toISOString().split('T')[0];
  const streak = loadStreak();

  if (streak.lastActiveDate === today) return streak;

  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  if (streak.lastActiveDate === yesterday) {
    streak.currentStreak += 1;
  } else {
    streak.currentStreak = 1;
  }

  streak.lastActiveDate = today;
  if (streak.currentStreak > streak.longestStreak) {
    streak.longestStreak = streak.currentStreak;
  }

  saveStreak(streak);
  return streak;
}

export default function useStreak(tasks) {
  const [streak, setStreak] = useState(() => loadStreak());

  useEffect(() => {
    setStreak(loadStreak());
  }, [tasks]);

  return streak;
}
