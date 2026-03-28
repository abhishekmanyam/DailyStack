// Seed demo data into localStorage — run once via import or console
const today = new Date();
const fmt = (d) => d.toISOString().split('T')[0];
const daysAgo = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return d; };
const daysFromNow = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };

const TASKS = [
  {
    id: 'demo-1',
    title: 'Finalize Q2 budget proposal',
    description: 'Review numbers with finance team and submit final version before EOD Friday.',
    priority: 'fire',
    status: 'pending',
    scheduledDate: fmt(today),
    estimatedTotalMinutes: 90,
    subtasks: [
      { id: 'demo-1-a', title: 'Pull latest revenue figures from dashboard', estimatedMinutes: 15, scheduledDate: fmt(today), status: 'done' },
      { id: 'demo-1-b', title: 'Update spreadsheet with revised projections', estimatedMinutes: 30, scheduledDate: fmt(today), status: 'pending' },
      { id: 'demo-1-c', title: 'Send draft to CFO for review', estimatedMinutes: 10, scheduledDate: fmt(today), status: 'pending' },
    ],
  },
  {
    id: 'demo-2',
    title: 'Ship onboarding flow v2',
    description: 'New user onboarding with progressive disclosure — designs approved, just needs implementation.',
    priority: 'frog',
    status: 'pending',
    scheduledDate: fmt(today),
    estimatedTotalMinutes: 120,
    subtasks: [
      { id: 'demo-2-a', title: 'Build step-by-step wizard component', estimatedMinutes: 45, scheduledDate: fmt(today), status: 'pending' },
      { id: 'demo-2-b', title: 'Wire up API calls for profile setup', estimatedMinutes: 40, scheduledDate: fmt(today), status: 'pending' },
      { id: 'demo-2-c', title: 'Add analytics events for each step', estimatedMinutes: 20, scheduledDate: fmt(daysFromNow(1)), status: 'pending' },
    ],
  },
  {
    id: 'demo-3',
    title: 'Respond to partnership inquiry',
    description: 'Reply to the Acme Corp email with pricing info and availability for a call.',
    priority: 'urgent',
    status: 'pending',
    scheduledDate: fmt(today),
    estimatedTotalMinutes: 25,
    subtasks: [
      { id: 'demo-3-a', title: 'Draft response email with pricing tiers', estimatedMinutes: 15, scheduledDate: fmt(today), status: 'pending' },
      { id: 'demo-3-b', title: 'Share calendar link for next week', estimatedMinutes: 10, scheduledDate: fmt(today), status: 'pending' },
    ],
  },
  {
    id: 'demo-4',
    title: 'Research competitor landing pages',
    description: 'Gather screenshots and notes on 5 competitor sites for the redesign meeting.',
    priority: 'soon',
    status: 'pending',
    scheduledDate: fmt(daysFromNow(1)),
    estimatedTotalMinutes: 40,
    subtasks: [
      { id: 'demo-4-a', title: 'Screenshot top 5 competitor homepages', estimatedMinutes: 15, scheduledDate: fmt(daysFromNow(1)), status: 'pending' },
      { id: 'demo-4-b', title: 'Write comparison notes in shared doc', estimatedMinutes: 25, scheduledDate: fmt(daysFromNow(1)), status: 'pending' },
    ],
  },
  {
    id: 'demo-5',
    title: 'Fix auth token refresh bug',
    description: 'Users getting logged out randomly — likely a race condition in the refresh flow.',
    priority: 'fire',
    status: 'pending',
    scheduledDate: fmt(today),
    estimatedTotalMinutes: 60,
    subtasks: [
      { id: 'demo-5-a', title: 'Add logging to token refresh interceptor', estimatedMinutes: 15, scheduledDate: fmt(today), status: 'done' },
      { id: 'demo-5-b', title: 'Reproduce the race condition locally', estimatedMinutes: 20, scheduledDate: fmt(today), status: 'pending' },
      { id: 'demo-5-c', title: 'Implement mutex lock on refresh call', estimatedMinutes: 25, scheduledDate: fmt(today), status: 'pending' },
    ],
  },
  {
    id: 'demo-6',
    title: 'Weekly team standup prep',
    description: 'Prepare talking points and blockers list for Monday standup.',
    priority: 'urgent',
    status: 'done',
    scheduledDate: fmt(today),
    completedAt: today.toISOString(),
    estimatedTotalMinutes: 15,
    subtasks: [
      { id: 'demo-6-a', title: 'Review last week\'s action items', estimatedMinutes: 5, scheduledDate: fmt(today), status: 'done' },
      { id: 'demo-6-b', title: 'List this week\'s priorities', estimatedMinutes: 10, scheduledDate: fmt(today), status: 'done' },
    ],
  },
  {
    id: 'demo-7',
    title: 'Plan weekend hiking trip',
    description: 'Pick a trail, check weather, pack gear.',
    priority: 'soon',
    status: 'pending',
    scheduledDate: fmt(daysFromNow(2)),
    estimatedTotalMinutes: 30,
    subtasks: [
      { id: 'demo-7-a', title: 'Research trails within 2hr drive', estimatedMinutes: 15, scheduledDate: fmt(daysFromNow(2)), status: 'pending' },
      { id: 'demo-7-b', title: 'Check weather forecast and pack bag', estimatedMinutes: 15, scheduledDate: fmt(daysFromNow(3)), status: 'pending' },
    ],
  },
];

// Habits with realistic completions across this week
function getWeekDates() {
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    if (d <= today) dates.push(fmt(d));
  }
  return dates;
}
const pastDays = getWeekDates();

const HABITS = [
  {
    id: 'habit-1',
    title: 'Morning meditation',
    createdAt: fmt(daysAgo(30)),
    completions: pastDays.slice(0, -1), // all days except today
    streak: pastDays.length - 1,
    longestStreak: 12,
  },
  {
    id: 'habit-2',
    title: 'Read 20 pages',
    createdAt: fmt(daysAgo(21)),
    completions: [pastDays[0], pastDays[1], pastDays[3]], // Mon, Tue, Thu
    streak: 0,
    longestStreak: 5,
  },
  {
    id: 'habit-3',
    title: 'Exercise 30 min',
    createdAt: fmt(daysAgo(14)),
    completions: pastDays.filter((_, i) => i % 2 === 0), // every other day
    streak: 1,
    longestStreak: 4,
  },
  {
    id: 'habit-4',
    title: 'No social media before noon',
    createdAt: fmt(daysAgo(7)),
    completions: pastDays.slice(0, 3), // Mon-Wed
    streak: 0,
    longestStreak: 3,
  },
  {
    id: 'habit-5',
    title: 'Journal before bed',
    createdAt: fmt(daysAgo(45)),
    completions: pastDays, // every day this week
    streak: pastDays.length,
    longestStreak: 18,
  },
];

const STREAK = {
  currentStreak: 5,
  lastActiveDate: fmt(today),
  longestStreak: 12,
};

const THOUGHTS = [
  {
    id: 'thought-1',
    text: 'Need to finalize the Q2 budget, ship onboarding v2, and respond to that Acme partnership email. Also the auth bug is driving users crazy.',
    timestamp: daysAgo(0).toISOString(),
    taskCount: 4,
    processed: true,
  },
  {
    id: 'thought-2',
    text: 'Should plan the hiking trip this weekend, maybe Big Sur or Point Reyes. Also need to prep for Monday standup.',
    timestamp: daysAgo(1).toISOString(),
    taskCount: 2,
    processed: true,
  },
  {
    id: 'thought-3',
    text: 'Competitor research for the landing page redesign — grab screenshots of Linear, Notion, Coda, Height, Amie.',
    timestamp: daysAgo(3).toISOString(),
    taskCount: 1,
    processed: true,
  },
];

const FOCUS_SESSIONS = [
  { task: 'Ship onboarding flow v2', duration: 25, completedAt: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 9, 30).toISOString() },
  { task: 'Fix auth token refresh bug', duration: 15, completedAt: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 11, 0).toISOString() },
];

export function seedDemoData() {
  localStorage.setItem('taskflow_tasks', JSON.stringify(TASKS));
  localStorage.setItem('taskflow_habits', JSON.stringify(HABITS));
  localStorage.setItem('taskflow_streak', JSON.stringify(STREAK));
  localStorage.setItem('taskflow_thought_stream', JSON.stringify(THOUGHTS));
  localStorage.setItem('taskflow_focus_sessions', JSON.stringify(FOCUS_SESSIONS));
}

// Auto-seed if stores are empty or contain empty arrays
export function seedIfEmpty() {
  const rawTasks = localStorage.getItem('taskflow_tasks');
  const rawHabits = localStorage.getItem('taskflow_habits');
  const tasksEmpty = !rawTasks || rawTasks === '[]';
  const habitsEmpty = !rawHabits || rawHabits === '[]';
  if (tasksEmpty && habitsEmpty) {
    seedDemoData();
    return true;
  }
  return false;
}
