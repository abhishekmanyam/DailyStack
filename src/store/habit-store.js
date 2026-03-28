const HABITS_KEY = 'taskflow_habits';

export function loadHabits() {
  try {
    const raw = localStorage.getItem(HABITS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveHabits(habits) {
  localStorage.setItem(HABITS_KEY, JSON.stringify(habits));
}

function computeStreak(completions) {
  if (!completions || completions.length === 0) return 0;
  const sorted = [...completions].sort().reverse();
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  let streak = 0;
  let checkDate = today;

  for (const date of sorted) {
    if (date === checkDate) {
      streak++;
      checkDate = new Date(new Date(checkDate + 'T00:00:00').getTime() - 86400000).toISOString().split('T')[0];
    } else if (streak === 0 && date === yesterday) {
      // Allow starting from yesterday
      streak++;
      checkDate = new Date(new Date(yesterday + 'T00:00:00').getTime() - 86400000).toISOString().split('T')[0];
    } else {
      break;
    }
  }

  return streak;
}

export function toggleHabitCompletion(habitId, date) {
  const habits = loadHabits();
  const habit = habits.find(h => h.id === habitId);
  if (!habit) return habits;

  const idx = habit.completions.indexOf(date);
  if (idx >= 0) {
    habit.completions.splice(idx, 1);
  } else {
    habit.completions.push(date);
  }

  habit.streak = computeStreak(habit.completions);
  if (habit.streak > habit.longestStreak) {
    habit.longestStreak = habit.streak;
  }

  saveHabits(habits);
  return habits;
}

export function addHabit(title) {
  const habits = loadHabits();
  habits.push({
    id: crypto.randomUUID(),
    title,
    createdAt: new Date().toISOString().split('T')[0],
    completions: [],
    streak: 0,
    longestStreak: 0,
  });
  saveHabits(habits);
  return habits;
}

export function deleteHabit(habitId) {
  const habits = loadHabits().filter(h => h.id !== habitId);
  saveHabits(habits);
  return habits;
}
