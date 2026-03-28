import { useState, useEffect, useCallback } from 'react';
import supabase from '../lib/supabase.js';

async function loadStreak(userId) {
  if (!userId) return { currentStreak: 0, lastActiveDate: null, longestStreak: 0 };
  const { data } = await supabase
    .from('user_streaks')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!data) return { currentStreak: 0, lastActiveDate: null, longestStreak: 0 };
  return {
    currentStreak: data.current_streak,
    lastActiveDate: data.last_active_date,
    longestStreak: data.longest_streak,
  };
}

export async function updateStreak(userId) {
  if (!userId) return;
  const today = new Date().toISOString().split('T')[0];
  const streak = await loadStreak(userId);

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

  await supabase.from('user_streaks').upsert({
    user_id: userId,
    current_streak: streak.currentStreak,
    longest_streak: streak.longestStreak,
    last_active_date: today,
  });

  return streak;
}

export default function useStreak(userId, tasks) {
  const [streak, setStreak] = useState({ currentStreak: 0, lastActiveDate: null, longestStreak: 0 });

  const refresh = useCallback(async () => {
    if (userId) {
      const s = await loadStreak(userId);
      setStreak(s);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh, tasks]);

  return streak;
}
