import React, { useState, useEffect } from 'react';
import { loadHabits, addHabit, deleteHabit, toggleHabitCompletion } from '../store/habit-store.js';

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

function getWeekDates() {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7)); // Go to Monday

  const days = [];
  const labels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push({
      label: labels[i],
      date: d.toISOString().split('T')[0],
      dayNum: d.getDate(),
      isToday: d.toISOString().split('T')[0] === today.toISOString().split('T')[0],
      isFuture: d > today,
    });
  }
  return days;
}

export default function HabitsView({ userId }) {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const weekDays = getWeekDates();

  useEffect(() => {
    loadHabits(userId).then(h => {
      setHabits(h);
      setLoading(false);
    });
  }, [userId]);

  const handleToggle = async (habitId, date) => {
    const updated = await toggleHabitCompletion(habitId, date, userId);
    setHabits(updated);
  };

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    const updated = await addHabit(newTitle.trim(), userId);
    setHabits(updated);
    setNewTitle('');
    setShowAdd(false);
  };

  const handleDelete = async (habitId) => {
    const updated = await deleteHabit(habitId, userId);
    setHabits(updated);
  };

  // Calculate total completion for this week
  const totalChecks = habits.length * weekDays.filter(d => !d.isFuture).length;
  const doneChecks = habits.reduce((sum, h) => {
    return sum + weekDays.filter(d => !d.isFuture && h.completions.includes(d.date)).length;
  }, 0);
  const completionPct = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;

  if (loading) {
    return (
      <div className="habits-view">
        <div className="loading-screen"><div className="loading-spinner" /></div>
      </div>
    );
  }

  return (
    <div className="habits-view">
      {/* Header */}
      <div className="habits-header">
        <div className="habits-header-left">
          <h1 className="habits-title">Momentum <span className="habits-title-bold">Engine</span></h1>
          <div className="habits-subtitle">Systematize your excellence. High-performing habits are built on consistent atmospheric precision.</div>
        </div>
        <div className="habits-header-right">
          <div className="habits-completion-card glass">
            <div className="habits-completion-label">TOTAL COMPLETION</div>
            <div className="habits-completion-value">{completionPct}%</div>
          </div>
          <button className="habit-add-btn glass" onClick={() => setShowAdd(!showAdd)}>
            + NEW PROTOCOL
          </button>
        </div>
      </div>

      {showAdd && (
        <div className="habit-add-form glass">
          <input
            className="habit-add-input"
            placeholder="What habit do you want to build?"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setShowAdd(false); }}
            autoFocus
          />
          <div className="habit-add-actions">
            <button className="btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleAdd}>Add Protocol</button>
          </div>
        </div>
      )}

      {habits.length === 0 ? (
        <div className="empty-state">
          <h3>No protocols yet</h3>
          <p>Create your first habit protocol to start building streaks and tracking consistency.</p>
        </div>
      ) : (
        <div className="habits-grid glass">
          {/* Grid header */}
          <div className="habits-grid-header">
            <div className="habits-grid-name-col">PROTOCOL NAME</div>
            {weekDays.map(day => (
              <div key={day.date} className={`habits-grid-day-col ${day.isToday ? 'today' : ''}`}>
                <div className="habits-day-label">{day.label}</div>
                <div className="habits-day-num">{day.dayNum}</div>
              </div>
            ))}
            <div className="habits-grid-streak-col">STREAK</div>
          </div>

          {/* Habit rows */}
          {habits.map((habit, i) => (
            <div
              key={habit.id}
              className="habits-grid-row"
              style={{ animation: 'slideUp 400ms var(--ease) both', animationDelay: `${i * 60}ms` }}
            >
              <div className="habits-grid-name-col">
                <div className="habit-row-title">{habit.title}</div>
                <button className="habit-delete" onClick={() => handleDelete(habit.id)} title="Delete">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
              {weekDays.map(day => {
                const isDone = habit.completions.includes(day.date);
                const canToggle = !day.isFuture;
                return (
                  <div key={day.date} className={`habits-grid-day-col ${day.isToday ? 'today' : ''}`}>
                    <button
                      className={`habit-day-check ${isDone ? 'checked' : ''} ${!canToggle ? 'disabled' : ''}`}
                      onClick={() => canToggle && handleToggle(habit.id, day.date)}
                      disabled={!canToggle}
                    >
                      {isDone && <CheckIcon />}
                    </button>
                  </div>
                );
              })}
              <div className="habits-grid-streak-col">
                <div className="habit-streak-value">{habit.streak}</div>
                <div className="habit-streak-best">BEST {habit.longestStreak}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
