import React, { useState, useEffect, useCallback } from 'react';
import { loadTasks, saveTasks, updateTask, updateSubtask, getTodayTasks } from './store/task-store.js';
import { reflect } from './ai/engine.js';
import useStreak, { updateStreak } from './hooks/useStreak.js';
import Sidebar from './components/Sidebar.jsx';
import DailyView from './components/DailyView.jsx';
import DumpModal from './components/DumpModal.jsx';
import FocusTimer from './components/FocusTimer.jsx';
import MemoryPanel from './components/MemoryPanel.jsx';
import AllTasksView from './components/AllTasksView.jsx';
import HabitsView from './components/HabitsView.jsx';
import QuickCaptureView from './components/QuickCaptureView.jsx';
import Celebration from './components/Celebration.jsx';
import { seedIfEmpty } from './store/seed-demo.js';

// Seed demo data on first visit
seedIfEmpty();

export default function App() {
  const [tasks, setTasks] = useState(() => loadTasks());
  const [activeView, setActiveView] = useState('dashboard');
  const [showDump, setShowDump] = useState(false);
  const [showFocus, setShowFocus] = useState(false);
  const [focusInitialTask, setFocusInitialTask] = useState(null);
  const [celebration, setCelebration] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');
  const streak = useStreak(tasks);

  // Trigger reflector to update metrics after task completion
  const triggerReflect = useCallback((allTasks) => {
    const completed = allTasks.filter(t => t.status === 'done' && t.completedAt);
    const skipped = allTasks.filter(t => t.status === 'skipped');
    if (completed.length === 0 && skipped.length === 0) return;
    console.log(`%c[Reflect] Triggering with ${completed.length} completed, ${skipped.length} skipped`, 'color: #fbbf24; font-weight: bold');
    reflect(completed, skipped).catch(err => {
      console.error('[Reflect] Failed:', err);
    });
  }, []);

  // Persist tasks whenever they change
  useEffect(() => {
    if (tasks.length > 0) saveTasks(tasks);
  }, [tasks]);

  const handleToggleTask = useCallback((taskId) => {
    setTasks(prev => {
      const updated = prev.map(t => {
        if (t.id === taskId) {
          const newStatus = t.status === 'done' ? 'pending' : 'done';
          const wasJustCompleted = newStatus === 'done';
          if (wasJustCompleted) {
            setCelebration({ type: 'task', taskId });
            setTimeout(() => setCelebration(null), 2000);
            updateStreak();
          }
          return {
            ...t,
            status: newStatus,
            completedAt: wasJustCompleted ? new Date().toISOString() : null,
          };
        }
        return t;
      });
      saveTasks(updated);
      if (updated.find(t => t.id === taskId)?.status === 'done') {
        triggerReflect(updated);
      }
      return updated;
    });
  }, [triggerReflect]);

  const handleToggleSubtask = useCallback((taskId, subtaskId) => {
    setTasks(prev => {
      const updated = prev.map(t => {
        if (t.id === taskId) {
          const newSubtasks = t.subtasks.map(s => {
            if (s.id === subtaskId) {
              return { ...s, status: s.status === 'done' ? 'pending' : 'done' };
            }
            return s;
          });
          const justCompleted = newSubtasks.find(s => s.id === subtaskId)?.status === 'done';
          if (justCompleted) {
            setCelebration({ type: 'task', taskId });
            setTimeout(() => setCelebration(null), 2000);
            updateStreak();
          }
          const allDone = newSubtasks.every(s => s.status === 'done');
          return {
            ...t,
            subtasks: newSubtasks,
            status: allDone ? 'done' : 'pending',
            completedAt: allDone ? new Date().toISOString() : null,
          };
        }
        return t;
      });
      saveTasks(updated);
      const toggledSub = updated.find(t => t.id === taskId)?.subtasks?.find(s => s.id === subtaskId);
      if (toggledSub?.status === 'done') {
        triggerReflect(updated);
      }
      return updated;
    });
  }, [triggerReflect]);

  const handleNewTasks = useCallback((newTasks) => {
    setTasks(prev => {
      const merged = [...prev, ...newTasks];
      saveTasks(merged);
      return merged;
    });
    setShowDump(false);
  }, []);

  const handleStartFrogFocus = useCallback((initialTask) => {
    setFocusInitialTask(initialTask);
    setShowFocus(true);
  }, []);

  const handleDeleteTask = useCallback((taskId) => {
    setTasks(prev => {
      const updated = prev.filter(t => t.id !== taskId);
      saveTasks(updated);
      return updated;
    });
  }, []);

  const handleEditTask = useCallback((taskId, updates) => {
    setTasks(prev => {
      const updated = prev.map(t => t.id === taskId ? { ...t, ...updates } : t);
      saveTasks(updated);
      return updated;
    });
  }, []);

  const handleSkipTask = useCallback((taskId) => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    setTasks(prev => {
      const updated = prev.map(t => {
        if (t.id === taskId) {
          const newTask = { ...t, status: 'skipped' };
          if (t.subtasks?.length > 0) {
            newTask.subtasks = t.subtasks.map(s =>
              s.status !== 'done' ? { ...s, scheduledDate: tomorrow } : s
            );
          } else {
            newTask.scheduledDate = tomorrow;
          }
          return newTask;
        }
        return t;
      });
      saveTasks(updated);
      triggerReflect(updated);
      return updated;
    });
  }, [triggerReflect]);

  const todayTasks = getTodayTasks(tasks);
  const today = new Date().toISOString().split('T')[0];

  // Count today's subtasks for the progress ring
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
            />
          )}
          {activeView === 'habits' && (
            <HabitsView />
          )}
          {activeView === 'settings' && (
            <MemoryPanel allTasks={tasks} streak={streak} />
          )}
          </div>
        </div>
      </div>

      {/* Floating dump button */}
      <button className={`fab ${todayTasks.length === 0 ? 'pulse' : ''}`} onClick={() => setShowDump(true)} title="Brain Dump">
        +
      </button>

      {/* Brain Dump Modal */}
      {showDump && (
        <DumpModal
          onClose={() => setShowDump(false)}
          onTasksCreated={handleNewTasks}
          existingTasks={tasks}
        />
      )}

      {/* Focus Timer */}
      {showFocus && (
        <FocusTimer
          onClose={() => { setShowFocus(false); setFocusInitialTask(null); }}
          initialTask={focusInitialTask}
        />
      )}

      {/* Celebrations */}
      {celebration && <Celebration type={celebration.type} />}
    </>
  );
}
