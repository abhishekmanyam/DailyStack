import React, { useState, useEffect } from 'react';
import TaskCard from './TaskCard.jsx';
import DailyFrogCard from './DailyFrogCard.jsx';
import HostageCard from './HostageCard.jsx';
import { getMantra } from '../ai/engine.js';

const PRIORITY_META = {
  fire: { label: 'FIRE', desc: 'DO IT NOW' },
  urgent: { label: 'URGENT', desc: 'TODAY' },
  frog: { label: 'DAILY FROG', desc: 'HARDEST TASK' },
  soon: { label: 'SOON', desc: 'NEXT ACTIONS' },
};

export default function DailyView({ tasks, allTasks, completed, total, streak, onToggleTask, onToggleSubtask, onStartFrogFocus, onDeleteTask, onEditTask, onSkipTask, villainSettings }) {
  const frogTask = tasks.find(t => t.priority === 'frog' && t.status !== 'done');

  // Left column: fire + urgent tasks
  const fireTasks = tasks.filter(t => t.priority === 'fire');
  const urgentTasks = tasks.filter(t => t.priority === 'urgent');

  // Right column: frog card + soon tasks
  const soonTasks = tasks.filter(t => t.priority === 'soon');

  // Dashboard mantra
  const [mantra, setMantra] = useState('');
  const [mantraLoading, setMantraLoading] = useState(false);

  useEffect(() => {
    const cached = JSON.parse(localStorage.getItem('taskflow_mantra_cache') || 'null');
    const today = new Date().toISOString().split('T')[0];
    if (cached?.date === today) {
      setMantra(cached.mantra);
      return;
    }
    setMantraLoading(true);
    getMantra().then(r => {
      if (r.mantra) {
        setMantra(r.mantra);
        localStorage.setItem('taskflow_mantra_cache', JSON.stringify({ date: today, mantra: r.mantra }));
      }
    }).catch(() => {}).finally(() => setMantraLoading(false));
  }, []);

  const refreshMantra = () => {
    setMantraLoading(true);
    localStorage.removeItem('taskflow_mantra_cache');
    getMantra().then(r => {
      if (r.mantra) {
        setMantra(r.mantra);
        const today = new Date().toISOString().split('T')[0];
        localStorage.setItem('taskflow_mantra_cache', JSON.stringify({ date: today, mantra: r.mantra }));
      }
    }).catch(() => {}).finally(() => setMantraLoading(false));
  };

  return (
    <div className="daily-view">
      {/* Header */}
      <div className="daily-header">
        <div className="daily-header-left">
          <div className="daily-focus-label">CURRENT FOCUS</div>
          <h1 className="daily-stack-title">The Daily Stack.</h1>
        </div>
        <div className="daily-header-right">
          <div className="daily-stat">
            <div className="daily-stat-label">COMPLETED</div>
            <div className="daily-stat-value">
              <span className="daily-stat-done">{completed}</span>
              <span className="daily-stat-sep"> / </span>
              <span className="daily-stat-total">{total}</span>
            </div>
          </div>
          <div className="daily-stat">
            <div className="daily-stat-label">STREAK</div>
            <div className="daily-stat-value">
              <span className="daily-stat-streak">{String(streak || 0).padStart(2, '0')}</span>
              <span className="daily-stat-fire"> 🔥</span>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Mantra */}
      {mantra && (
        <div className="daily-mantra-card glass">
          <div className="daily-mantra-text">{mantra}</div>
          <button className="daily-mantra-refresh" onClick={refreshMantra} disabled={mantraLoading} title="New mantra">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={mantraLoading ? 'spinning' : ''}>
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
          </button>
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="empty-state">
          <h3>No tasks for today</h3>
          <p>Tap the + button to dump your thoughts. AI will handle the rest — breaking them down, scheduling, and surfacing what matters.</p>
        </div>
      ) : (
        <div className="daily-grid">
          {/* Left column — Fire + Urgent */}
          <div className="daily-col-left">
            {fireTasks.length > 0 && (
              <div className="priority-section">
                <div className="priority-header">
                  <span className="priority-pip fire" />
                  <span className="priority-label">{PRIORITY_META.fire.label}</span>
                  <span className="priority-desc">({PRIORITY_META.fire.desc})</span>
                </div>
                <div className="task-list">
                  {fireTasks.map((t, i) => (
                    <TaskCard key={t.id} task={t} index={i} onToggle={onToggleTask} onToggleSubtask={onToggleSubtask} onDelete={onDeleteTask} onEdit={onEditTask} onSkip={onSkipTask} />
                  ))}
                </div>
              </div>
            )}

            {urgentTasks.length > 0 && (
              <div className="priority-section">
                <div className="priority-header">
                  <span className="priority-pip urgent" />
                  <span className="priority-label">{PRIORITY_META.urgent.label}</span>
                  <span className="priority-desc">({PRIORITY_META.urgent.desc})</span>
                </div>
                <div className="task-list">
                  {urgentTasks.map((t, i) => (
                    <TaskCard key={t.id} task={t} index={i} onToggle={onToggleTask} onToggleSubtask={onToggleSubtask} onDelete={onDeleteTask} onEdit={onEditTask} onSkip={onSkipTask} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right column — Hostage + Frog + Soon */}
          <div className="daily-col-right">
            {villainSettings?.hostageEnabled && villainSettings?.hostageImagePath && (
              <HostageCard settings={villainSettings} />
            )}
            {frogTask && (
              <div className="priority-section">
                <div className="priority-header">
                  <span className="priority-pip frog" />
                  <span className="priority-label">THE DAILY FROG</span>
                  <span className="priority-desc">(HARDEST TASK)</span>
                </div>
                <DailyFrogCard task={frogTask} onStartFocus={onStartFrogFocus} />
              </div>
            )}

            {soonTasks.length > 0 && (
              <div className="priority-section">
                <div className="priority-header">
                  <span className="priority-pip soon" />
                  <span className="priority-label">{PRIORITY_META.soon.label}</span>
                  <span className="priority-desc">({PRIORITY_META.soon.desc})</span>
                </div>
                <div className="task-list">
                  {soonTasks.map((t, i) => (
                    <TaskCard key={t.id} task={t} index={i} onToggle={onToggleTask} onToggleSubtask={onToggleSubtask} onDelete={onDeleteTask} onEdit={onEditTask} onSkip={onSkipTask} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
