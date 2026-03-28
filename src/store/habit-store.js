import supabase from '../lib/supabase.js';

function computeStreak(completionDates) {
  if (!completionDates || completionDates.length === 0) return 0;
  const sorted = [...completionDates].sort().reverse();
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  let streak = 0;
  let checkDate = today;

  for (const date of sorted) {
    if (date === checkDate) {
      streak++;
      checkDate = new Date(new Date(checkDate + 'T00:00:00').getTime() - 86400000).toISOString().split('T')[0];
    } else if (streak === 0 && date === yesterday) {
      streak++;
      checkDate = new Date(new Date(yesterday + 'T00:00:00').getTime() - 86400000).toISOString().split('T')[0];
    } else {
      break;
    }
  }
  return streak;
}

// Convert DB rows to app format
function dbToApp(row) {
  const completions = (row.habit_completions || []).map(c => c.completed_date);
  const streak = computeStreak(completions);
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at?.split('T')[0],
    completions,
    streak,
    longestStreak: Math.max(streak, 0),
  };
}

export async function loadHabits(userId) {
  const { data, error } = await supabase
    .from('habits')
    .select('*, habit_completions(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('loadHabits error:', error);
    return [];
  }
  return (data || []).map(dbToApp);
}

export async function addHabit(title, userId) {
  const id = crypto.randomUUID();
  const { error } = await supabase.from('habits').insert({
    id,
    user_id: userId,
    title,
  });
  if (error) console.error('addHabit error:', error);
  return loadHabits(userId);
}

export async function deleteHabit(habitId, userId) {
  const { error } = await supabase.from('habits').delete().eq('id', habitId);
  if (error) console.error('deleteHabit error:', error);
  return loadHabits(userId);
}

export async function toggleHabitCompletion(habitId, date, userId) {
  // Check if completion exists
  const { data } = await supabase
    .from('habit_completions')
    .select('id')
    .eq('habit_id', habitId)
    .eq('completed_date', date)
    .single();

  if (data) {
    // Remove completion
    await supabase.from('habit_completions').delete().eq('id', data.id);
  } else {
    // Add completion
    await supabase.from('habit_completions').insert({
      habit_id: habitId,
      user_id: userId,
      completed_date: date,
    });
  }

  return loadHabits(userId);
}
