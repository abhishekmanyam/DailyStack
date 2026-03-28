import React, { useState } from 'react';

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

function groupByDate(tasks) {
  const groups = {};
  for (const task of tasks) {
    if (task.subtasks?.length > 0) {
      for (const sub of task.subtasks) {
        const date = sub.scheduledDate || 'Unscheduled';
        if (!groups[date]) groups[date] = [];
        groups[date].push({ ...sub, parentTitle: task.title, parentId: task.id, priority: task.priority });
      }
    } else {
      const date = task.scheduledDate || 'Unscheduled';
      if (!groups[date]) groups[date] = [];
      groups[date].push({ ...task, parentTitle: null, parentId: task.id });
    }
  }
  // Sort dates
  const sorted = Object.entries(groups).sort(([a], [b]) => {
    if (a === 'Unscheduled') return 1;
    if (b === 'Unscheduled') return -1;
    return a.localeCompare(b);
  });
  return sorted;
}

function formatDateLabel(dateStr) {
  if (dateStr === 'Unscheduled') return 'Unscheduled';
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  if (dateStr === today) return 'Today';
  if (dateStr === tomorrow) return 'Tomorrow';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function AllTasksView({ tasks, searchFilter, onToggleTask, onToggleSubtask, onDeleteTask, onEditTask, onSkipTask }) {
  const [filter, setFilter] = useState('all'); // all | pending | done
  const grouped = groupByDate(tasks);

  const filteredGrouped = grouped.map(([date, items]) => {
    const filtered = items.filter(item => {
      if (searchFilter && !item.title.toLowerCase().includes(searchFilter.toLowerCase())) return false;
      if (filter === 'pending') return item.status !== 'done';
      if (filter === 'done') return item.status === 'done';
      return true;
    });
    return [date, filtered];
  }).filter(([, items]) => items.length > 0);

  const totalItems = tasks.reduce((sum, t) => sum + (t.subtasks?.length > 0 ? t.subtasks.length : 1), 0);
  const doneItems = tasks.reduce((sum, t) => {
    if (t.subtasks?.length > 0) return sum + t.subtasks.filter(s => s.status === 'done').length;
    return sum + (t.status === 'done' ? 1 : 0);
  }, 0);

  return (
    <div>
      <div className="header">
        <div className="greeting">
          <h1>All Tasks</h1>
          <div className="date">{doneItems}/{totalItems} completed</div>
        </div>
      </div>

      <div className="all-tasks-filters">
        {['all', 'pending', 'done'].map(f => (
          <button
            key={f}
            className={`all-tasks-filter ${filter === f ? 'active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filteredGrouped.length === 0 ? (
        <div className="empty-state">
          <h3>No tasks yet</h3>
          <p>Hit the + button to brain dump your thoughts.</p>
        </div>
      ) : (
        filteredGrouped.map(([date, items]) => (
          <div key={date} className="all-tasks-date-group">
            <div className="all-tasks-date-header">
              {formatDateLabel(date)}
              <span className="all-tasks-date-count">
                {items.filter(i => i.status === 'done').length}/{items.length}
              </span>
            </div>
            <div className="task-list">
              {items.map((item, i) => {
                const isDone = item.status === 'done';
                const isSubtask = !!item.parentTitle;
                return (
                  <div key={item.id} className={`task-card glass ${isDone ? 'done' : ''} priority-${item.priority || 'urgent'}`} style={{ '--stagger': `${i * 60}ms` }}>
                    <button
                      className={`task-checkbox ${isDone ? 'checked' : ''}`}
                      onClick={() => {
                        if (isSubtask) {
                          onToggleSubtask(item.parentId, item.id);
                        } else {
                          onToggleTask(item.id);
                        }
                      }}
                    >
                      <CheckIcon />
                    </button>
                    <div className="task-info">
                      <div className="task-title">{item.title}</div>
                      {isSubtask && (
                        <div className="task-estimate">{item.parentTitle}</div>
                      )}
                    </div>
                    <div className="task-meta">{item.estimatedMinutes || 0}min</div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
