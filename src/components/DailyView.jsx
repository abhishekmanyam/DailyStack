import React from 'react';
import TaskCard from './TaskCard.jsx';
import DailyFrogCard from './DailyFrogCard.jsx';
import HostageCard from './HostageCard.jsx';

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
