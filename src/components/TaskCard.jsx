import React, { useState, useRef, useEffect } from 'react';

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

function formatRelativeDate(dateStr) {
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  if (dateStr === today) return 'Today';
  if (dateStr === tomorrow) return 'Tomorrow';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function TaskCard({ task, onToggle, onToggleSubtask, onDelete, onEdit, onSkip, index = 0 }) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const menuRef = useRef(null);

  const today = new Date().toISOString().split('T')[0];
  const todaySubtasks = task.subtasks?.filter(s => s.scheduledDate === today) || [];
  const todayDone = todaySubtasks.filter(s => s.status === 'done').length;
  const allTodayDone = todaySubtasks.length > 0 && todayDone === todaySubtasks.length;
  const todayMinutes = todaySubtasks.reduce((sum, s) => sum + (s.estimatedMinutes || 0), 0);

  const hasSubtasks = task.subtasks?.length > 0;
  const isDone = hasSubtasks ? allTodayDone : task.status === 'done';
  const showDateBadge = task.scheduledDate && task.scheduledDate !== today;

  // Close menu on click outside
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const handleEditSave = () => {
    if (editTitle.trim() && editTitle !== task.title) {
      onEdit?.(task.id, { title: editTitle.trim() });
    }
    setEditing(false);
  };

  return (
    <div
      className={`task-card glass ${isDone ? 'done' : ''} priority-${task.priority} ${menuOpen ? 'menu-open' : ''}`}
      style={{ '--stagger': `${index * 60}ms` }}
    >
      {!hasSubtasks && (
        <button
          className={`task-checkbox ${isDone ? 'checked' : ''}`}
          onClick={(e) => { e.stopPropagation(); onToggle(task.id); }}
        >
          <CheckIcon />
        </button>
      )}

      <div className="task-info" onClick={() => hasSubtasks && setExpanded(!expanded)}>
        {editing ? (
          <input
            className="task-edit-input"
            value={editTitle}
            onChange={e => setEditTitle(e.target.value)}
            onBlur={handleEditSave}
            onKeyDown={e => { if (e.key === 'Enter') handleEditSave(); if (e.key === 'Escape') setEditing(false); }}
            autoFocus
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <div className="task-title">{task.title}</div>
        )}
        {task.description && (
          <div className="task-description">{task.description}</div>
        )}
        <div className="task-estimate">
          {hasSubtasks
            ? `${todayMinutes}min today · ${todayDone}/${todaySubtasks.length} subtasks`
            : `${task.estimatedMinutes || 0}min`
          }
          {showDateBadge && (
            <span className="task-date-badge">{formatRelativeDate(task.scheduledDate)}</span>
          )}
        </div>
        {task.tags?.length > 0 && (
          <div className="task-tags">
            {task.tags.map(tag => (
              <span key={tag} className="task-tag">#{tag}</span>
            ))}
          </div>
        )}

        {hasSubtasks && (
          <div className={`subtask-list ${expanded ? 'expanded' : ''}`}>
            {todaySubtasks.map(sub => (
              <div key={sub.id} className={`subtask-item ${sub.status === 'done' ? 'done' : ''}`}>
                <button
                  className={`subtask-checkbox ${sub.status === 'done' ? 'checked' : ''}`}
                  onClick={(e) => { e.stopPropagation(); onToggleSubtask(task.id, sub.id); }}
                >
                  <CheckIcon />
                </button>
                <span>{sub.title}</span>
                <span className="subtask-minutes">{sub.estimatedMinutes}m</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="task-actions">
        <div className="task-meta">{hasSubtasks ? `${todayMinutes}min` : `${task.estimatedMinutes || 0}min`}</div>
        {(onDelete || onEdit || onSkip) && (
          <div className="task-overflow-menu">
            <button className="task-overflow-btn" onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}>
              ⋮
            </button>
            {menuOpen && (
              <div className="task-dropdown" ref={menuRef}>
                {onEdit && (
                  <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); setEditing(true); setEditTitle(task.title); }}>
                    Edit
                  </button>
                )}
                {onSkip && (
                  <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onSkip(task.id); }}>
                    Skip to tomorrow
                  </button>
                )}
                {onDelete && (
                  <button className="danger" onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(task.id); }}>
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
