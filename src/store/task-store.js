import supabase from '../lib/supabase.js';

// Migrate old 3-tier priorities to new 4-tier system
const PRIORITY_MAP = { high: 'fire', medium: 'urgent', low: 'soon' };
function migratePriority(priority) {
  return PRIORITY_MAP[priority] || priority;
}

// Convert DB rows (tasks + nested subtasks) to app format
function dbToApp(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: migratePriority(row.priority),
    status: row.status,
    scheduledDate: row.scheduled_date,
    estimatedMinutes: row.estimated_minutes,
    tags: row.tags || [],
    createdAt: row.created_at,
    completedAt: row.completed_at,
    subtasks: (row.subtasks || [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(s => ({
        id: s.id,
        title: s.title,
        estimatedMinutes: s.estimated_minutes,
        scheduledDate: s.scheduled_date,
        status: s.status,
      })),
  };
}

export async function loadTasks(userId) {
  const { data, error } = await supabase
    .from('tasks')
    .select('*, subtasks(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('loadTasks error:', error);
    return [];
  }
  return (data || []).map(dbToApp);
}

export async function saveTask(task, userId) {
  // Upsert parent task
  const { error: taskErr } = await supabase.from('tasks').upsert({
    id: task.id,
    user_id: userId,
    title: task.title,
    description: task.description || null,
    priority: task.priority || 'urgent',
    status: task.status || 'pending',
    scheduled_date: task.scheduledDate || null,
    estimated_minutes: task.estimatedMinutes || task.estimatedTotalMinutes || null,
    tags: task.tags || [],
    completed_at: task.completedAt || null,
  });
  if (taskErr) console.error('saveTask error:', taskErr);

  // Upsert subtasks
  if (task.subtasks?.length > 0) {
    const subtaskRows = task.subtasks.map((s, i) => ({
      id: s.id,
      task_id: task.id,
      user_id: userId,
      title: s.title,
      estimated_minutes: s.estimatedMinutes || null,
      scheduled_date: s.scheduledDate || null,
      status: s.status || 'pending',
      sort_order: i,
    }));
    const { error: subErr } = await supabase.from('subtasks').upsert(subtaskRows);
    if (subErr) console.error('saveSubtasks error:', subErr);
  }
}

export async function saveTasks(tasks, userId) {
  for (const task of tasks) {
    await saveTask(task, userId);
  }
}

export async function updateTaskField(taskId, updates) {
  const dbUpdates = {};
  if ('title' in updates) dbUpdates.title = updates.title;
  if ('status' in updates) dbUpdates.status = updates.status;
  if ('priority' in updates) dbUpdates.priority = updates.priority;
  if ('scheduledDate' in updates) dbUpdates.scheduled_date = updates.scheduledDate;
  if ('completedAt' in updates) dbUpdates.completed_at = updates.completedAt;
  if ('description' in updates) dbUpdates.description = updates.description;

  const { error } = await supabase.from('tasks').update(dbUpdates).eq('id', taskId);
  if (error) console.error('updateTaskField error:', error);
}

export async function updateSubtaskField(subtaskId, updates) {
  const dbUpdates = {};
  if ('status' in updates) dbUpdates.status = updates.status;
  if ('scheduledDate' in updates) dbUpdates.scheduled_date = updates.scheduledDate;

  const { error } = await supabase.from('subtasks').update(dbUpdates).eq('id', subtaskId);
  if (error) console.error('updateSubtaskField error:', error);
}

export async function deleteTask(taskId) {
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) console.error('deleteTask error:', error);
}

export function getTodayTasks(tasks) {
  const today = new Date().toISOString().split('T')[0];
  return tasks.filter(t => {
    if (t.subtasks?.length > 0) {
      return t.subtasks.some(s => s.scheduledDate === today);
    }
    return t.scheduledDate === today;
  });
}

export function getCompletedToday(tasks) {
  const today = new Date().toISOString().split('T')[0];
  return tasks.filter(t => t.status === 'done' && t.completedAt?.startsWith(today));
}
