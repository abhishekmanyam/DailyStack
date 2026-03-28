// localStorage-backed task store
const STORAGE_KEY = 'taskflow_tasks';

// Migrate old 3-tier priorities to new 4-tier system
const PRIORITY_MAP = { high: 'fire', medium: 'urgent', low: 'soon' };
function migratePriority(priority) {
  return PRIORITY_MAP[priority] || priority;
}

export function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const tasks = JSON.parse(raw);
    return tasks.map(t => ({ ...t, priority: migratePriority(t.priority) }));
  } catch {
    return [];
  }
}

export function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

export function addTasks(newTasks) {
  const existing = loadTasks();
  const merged = [...existing, ...newTasks];
  saveTasks(merged);
  return merged;
}

export function updateTask(taskId, updates) {
  const tasks = loadTasks();
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx !== -1) {
    tasks[idx] = { ...tasks[idx], ...updates };
    saveTasks(tasks);
  }
  return tasks;
}

export function updateSubtask(taskId, subtaskId, updates) {
  const tasks = loadTasks();
  const task = tasks.find(t => t.id === taskId);
  if (task) {
    const sub = task.subtasks?.find(s => s.id === subtaskId);
    if (sub) Object.assign(sub, updates);
    // If all subtasks done, mark parent done
    if (task.subtasks?.every(s => s.status === 'done')) {
      task.status = 'done';
      task.completedAt = new Date().toISOString();
    }
    saveTasks(tasks);
  }
  return tasks;
}

export function getTodayTasks(tasks) {
  const today = new Date().toISOString().split('T')[0];
  return tasks.filter(t => {
    // Tasks with subtasks: show if any subtask is scheduled today
    if (t.subtasks?.length > 0) {
      return t.subtasks.some(s => s.scheduledDate === today);
    }
    // Tasks without subtasks: use parent-level date
    return t.scheduledDate === today;
  });
}

export function getCompletedToday(tasks) {
  const today = new Date().toISOString().split('T')[0];
  return tasks.filter(t => t.status === 'done' && t.completedAt?.startsWith(today));
}
