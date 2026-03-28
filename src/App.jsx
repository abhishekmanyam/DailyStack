import React, { useState, useEffect, useCallback } from 'react';
import { loadTasks, saveTask, updateTaskField, updateSubtaskField, deleteTask as deleteTaskDb, getTodayTasks } from './store/task-store.js';
import { reflect } from './ai/engine.js';
import useStreak, { updateStreak } from './hooks/useStreak.js';
import useAuth from './hooks/useAuth.js';
import Sidebar from './components/Sidebar.jsx';
import DailyView from './components/DailyView.jsx';
import DumpModal from './components/DumpModal.jsx';
import FocusTimer from './components/FocusTimer.jsx';
import MemoryPanel from './components/MemoryPanel.jsx';
import AllTasksView from './components/AllTasksView.jsx';
import HabitsView from './components/HabitsView.jsx';
import QuickCaptureView from './components/QuickCaptureView.jsx';
import Celebration from './components/Celebration.jsx';
import AuthPage from './components/AuthPage.jsx';
import OnboardingFlow from './components/OnboardingFlow.jsx';
import LandingPage from './components/LandingPage.jsx';
import VillainSetup from './components/VillainSetup.jsx';
import useVillain from './hooks/useVillain.js';

export default function App() {
  const auth = useAuth();
  const { user, profile, loading: authLoading } = auth;
  const [showAuth, setShowAuth] = useState(false);

  // Show loading
  if (authLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  // Not logged in: landing or auth
  if (!user) {
    if (showAuth) {
      return <AuthPage onAuth={auth} onBack={() => setShowAuth(false)} />;
    }
    return <LandingPage onGetStarted={() => setShowAuth(true)} />;
  }

  // Show onboarding
  if (!profile?.onboarded) {
    return <OnboardingFlow user={user} onComplete={() => auth.refreshProfile()} />;
  }

  // Main app
  return <MainApp user={user} profile={profile} onSignOut={auth.signOut} />;
}

function MainApp({ user, profile, onSignOut }) {
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [activeView, setActiveView] = useState('dashboard');
  const [showDump, setShowDump] = useState(false);
  const [showFocus, setShowFocus] = useState(false);
  const [focusInitialTask, setFocusInitialTask] = useState(null);
  const [celebration, setCelebration] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');
  const streak = useStreak(user.id, tasks);
  const villain = useVillain(user.id);

  // Load tasks from Supabase
  useEffect(() => {
    loadTasks(user.id).then(t => {
      setTasks(t);
      setTasksLoading(false);
    });
  }, [user.id]);

  const triggerReflect = useCallback((allTasks) => {
    const completed = allTasks.filter(t => t.status === 'done' && t.completedAt);
    const skipped = allTasks.filter(t => t.status === 'skipped');
    if (completed.length === 0 && skipped.length === 0) return;
    reflect(completed, skipped).catch(err => {
      console.error('[Reflect] Failed:', err);
    });
  }, []);

  const handleToggleTask = useCallback((taskId) => {
    setTasks(prev => {
      const updated = prev.map(t => {
        if (t.id === taskId) {
          const newStatus = t.status === 'done' ? 'pending' : 'done';
          const wasJustCompleted = newStatus === 'done';
          if (wasJustCompleted) {
            setCelebration({ type: 'task', taskId });
            setTimeout(() => setCelebration(null), 2000);
            updateStreak(user.id);
          }
          const newTask = {
            ...t,
            status: newStatus,
            completedAt: wasJustCompleted ? new Date().toISOString() : null,
          };
          updateTaskField(taskId, { status: newStatus, completedAt: newTask.completedAt });
          return newTask;
        }
        return t;
      });
      if (updated.find(t => t.id === taskId)?.status === 'done') {
        triggerReflect(updated);
      }
      return updated;
    });
  }, [user.id, triggerReflect, villain]);

  const handleToggleSubtask = useCallback((taskId, subtaskId) => {
    setTasks(prev => {
      const updated = prev.map(t => {
        if (t.id === taskId) {
          const newSubtasks = t.subtasks.map(s => {
            if (s.id === subtaskId) {
              const newStatus = s.status === 'done' ? 'pending' : 'done';
              updateSubtaskField(subtaskId, { status: newStatus });
              return { ...s, status: newStatus };
            }
            return s;
          });
          const justCompleted = newSubtasks.find(s => s.id === subtaskId)?.status === 'done';
          if (justCompleted) {
            setCelebration({ type: 'task', taskId });
            setTimeout(() => setCelebration(null), 2000);
            updateStreak(user.id);
          }
          const allDone = newSubtasks.every(s => s.status === 'done');
          const newTask = {
            ...t,
            subtasks: newSubtasks,
            status: allDone ? 'done' : 'pending',
            completedAt: allDone ? new Date().toISOString() : null,
          };
          if (allDone) {
            updateTaskField(taskId, { status: 'done', completedAt: newTask.completedAt });
          }
          return newTask;
        }
        return t;
      });
      const toggledSub = updated.find(t => t.id === taskId)?.subtasks?.find(s => s.id === subtaskId);
      if (toggledSub?.status === 'done') {
        triggerReflect(updated);
      }
      return updated;
    });
  }, [user.id, triggerReflect, villain]);

  const handleNewTasks = useCallback(async (newTasks) => {
    // Save each new task to Supabase
    for (const task of newTasks) {
      await saveTask(task, user.id);
    }
    setTasks(prev => [...prev, ...newTasks]);
    setShowDump(false);
  }, [user.id]);

  const handleStartFrogFocus = useCallback((initialTask) => {
    setFocusInitialTask(initialTask);
    setShowFocus(true);
  }, []);

  const handleDeleteTask = useCallback(async (taskId) => {
    await deleteTaskDb(taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
  }, []);

  const handleEditTask = useCallback(async (taskId, updates) => {
    await updateTaskField(taskId, updates);
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates } : t));
  }, []);

  const handleSkipTask = useCallback(async (taskId) => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const skippedTask = tasks.find(t => t.id === taskId);
    setTasks(prev => {
      const updated = prev.map(t => {
        if (t.id === taskId) {
          const newTask = { ...t, status: 'skipped' };
          if (t.subtasks?.length > 0) {
            newTask.subtasks = t.subtasks.map(s => {
              if (s.status !== 'done') {
                updateSubtaskField(s.id, { scheduledDate: tomorrow });
                return { ...s, scheduledDate: tomorrow };
              }
              return s;
            });
          } else {
            updateTaskField(taskId, { scheduledDate: tomorrow, status: 'skipped' });
            newTask.scheduledDate = tomorrow;
          }
          return newTask;
        }
        return t;
      });
      triggerReflect(updated);
      return updated;
    });

    // Villain Mode: shame notification
    if (villain.settings?.nemesisEnabled && villain.settings?.nemesisEmail) {
      villain.sendShame(profile.name, skippedTask?.title);
    }
  }, [triggerReflect, tasks, villain, profile]);

  const todayTasks = getTodayTasks(tasks);
  const today = new Date().toISOString().split('T')[0];

  let completedToday = 0;
  let totalToday = 0;
  for (const t of todayTasks) {
    if (t.subtasks?.length > 0) {
      const todaySubs = t.subtasks.filter(s => s.scheduledDate === today);
      totalToday += todaySubs.length;
      completedToday += todaySubs.filter(s => s.status === 'done').length;
    } else {
      totalToday += 1;
      if (t.status === 'done') completedToday += 1;
    }
  }

  // Sync hostage blur level based on today's completion percentage
  // Blur goes from 100 (fully blurred) to 0 (fully clear) as tasks are completed
  useEffect(() => {
    if (!villain.settings?.hostageEnabled || !villain.settings?.hostageImagePath) return;
    if (totalToday === 0) return;
    const completionPct = completedToday / totalToday;
    const newBlur = Math.round(100 - completionPct * 100);
    if (newBlur !== villain.settings.hostageBlurLevel) {
      villain.adjustBlur(newBlur - (villain.settings.hostageBlurLevel ?? 100));
    }
  }, [completedToday, totalToday, villain]);

  if (tasksLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <>
      <div className="app-bg" />
      <div className="app-layout">
        <Sidebar
          activeView={activeView}
          streak={streak.currentStreak}
          onViewChange={(view) => {
            if (view === 'focus') {
              setFocusInitialTask(null);
              setShowFocus(true);
            } else {
              setActiveView(view);
            }
          }}
        />
        <div className="main-content glass-strong">
          <div className="main-header">
            <div className="main-header-right">
              <div className="header-search">
                <svg className="header-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  className="header-search-input"
                  placeholder="Search tasks..."
                  value={searchFilter}
                  onChange={e => {
                    setSearchFilter(e.target.value);
                    if (e.target.value) setActiveView('all-tasks');
                  }}
                />
              </div>
            </div>
          </div>
          <div className="view-enter" key={activeView}>
          {activeView === 'dashboard' && (
            <DailyView
              tasks={todayTasks}
              allTasks={tasks}
              completed={completedToday}
              total={totalToday}
              streak={streak.currentStreak}
              onToggleTask={handleToggleTask}
              onToggleSubtask={handleToggleSubtask}
              onStartFrogFocus={handleStartFrogFocus}
              onDeleteTask={handleDeleteTask}
              onEditTask={handleEditTask}
              onSkipTask={handleSkipTask}
              villainSettings={villain.settings}
            />
          )}
          {activeView === 'all-tasks' && (
            <AllTasksView
              tasks={tasks}
              searchFilter={searchFilter}
              onToggleTask={handleToggleTask}
              onToggleSubtask={handleToggleSubtask}
              onDeleteTask={handleDeleteTask}
              onEditTask={handleEditTask}
              onSkipTask={handleSkipTask}
            />
          )}
          {activeView === 'quick-capture' && (
            <QuickCaptureView
              existingTasks={tasks}
              onTasksCreated={handleNewTasks}
              userId={user.id}
            />
          )}
          {activeView === 'habits' && (
            <HabitsView userId={user.id} />
          )}
          {activeView === 'villain' && (
            <VillainSetup
              userId={user.id}
              profile={profile}
              settings={villain.settings}
              shameLog={villain.shameLog}
              onUpdate={villain.updateSettings}
              onUploadHostage={villain.uploadHostage}
              onRemoveHostage={villain.removeHostage}
              onTestShame={() => villain.sendShame(profile.name, 'Test Task')}
            />
          )}
          {activeView === 'settings' && (
            <MemoryPanel allTasks={tasks} streak={streak} profile={profile} onSignOut={onSignOut} />
          )}
          </div>
        </div>
      </div>

      <button className={`fab ${todayTasks.length === 0 ? 'pulse' : ''}`} onClick={() => setShowDump(true)} title="Brain Dump">
        +
      </button>

      {showDump && (
        <DumpModal
          onClose={() => setShowDump(false)}
          onTasksCreated={handleNewTasks}
          existingTasks={tasks}
        />
      )}

      {showFocus && (
        <FocusTimer
          onClose={() => { setShowFocus(false); setFocusInitialTask(null); }}
          initialTask={focusInitialTask}
          userId={user.id}
          villainSettings={villain.settings}
          onAdjustBlur={villain.adjustBlur}
          sendShame={villain.sendShame}
          profileName={profile.name}
        />
      )}

      {celebration && <Celebration type={celebration.type} />}
    </>
  );
}
