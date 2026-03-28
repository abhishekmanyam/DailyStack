import React from 'react';

export default function DailyFrogCard({ task, onStartFocus }) {
  const minutes = task.subtasks?.length > 0
    ? task.subtasks.reduce((sum, s) => sum + (s.estimatedMinutes || 0), 0)
    : task.estimatedMinutes || 25;

  return (
    <div className="frog-card glass">
      <div className="frog-top-row">
        <span className="frog-icon">🐸</span>
        <span className="frog-badge">DEEP WORK SESSION</span>
      </div>
      <div className="frog-title">{task.title}</div>
      {task.description ? (
        <div className="frog-description">{task.description}</div>
      ) : (
        <div className="frog-description">This is the task you've been avoiding. Facing it now will clear your mental load.</div>
      )}
      <button
        className="frog-focus-btn"
        onClick={() => onStartFocus({ durationSeconds: Math.min(minutes, 90) * 60, taskTitle: task.title })}
      >
        <span className="frog-btn-arrow">▶</span> START FROG FOCUS
      </button>
    </div>
  );
}
