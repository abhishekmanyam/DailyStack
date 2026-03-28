import React, { useState, useEffect } from 'react';
import useAIPipeline from '../hooks/useAIPipeline.js';
import supabase from '../lib/supabase.js';

const PRIORITIES = [
  { id: 'fire', label: 'Fire', color: 'var(--priority-fire)' },
  { id: 'urgent', label: 'Urgent', color: 'var(--priority-urgent)' },
  { id: 'frog', label: 'Frog', color: 'var(--priority-frog)' },
  { id: 'soon', label: 'Soon', color: 'var(--priority-soon)' },
];

async function loadThoughts(userId) {
  const { data, error } = await supabase
    .from('thoughts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) {
    console.error('loadThoughts error:', error);
    return [];
  }
  return (data || []).map(row => ({
    id: row.id,
    text: row.text,
    timestamp: row.created_at,
    taskCount: row.task_count,
    tags: row.tags || [],
    priority: row.priority,
  }));
}

async function saveThought(thought, userId) {
  const { error } = await supabase.from('thoughts').insert({
    user_id: userId,
    text: thought.text,
    task_count: thought.taskCount || 0,
    tags: thought.tags || [],
    priority: thought.priority || null,
  });
  if (error) console.error('saveThought error:', error);
}

function formatTimestamp(iso) {
  const d = new Date(iso);
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const dateStr = d.toISOString().split('T')[0];
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false });

  if (dateStr === today) return `${time} — TODAY`;
  if (dateStr === yesterday) return 'YESTERDAY';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
}

export default function QuickCaptureView({ existingTasks, onTasksCreated, userId }) {
  const [thoughts, setThoughts] = useState([]);
  const [showPriorityPicker, setShowPriorityPicker] = useState(false);
  const [coords, setCoords] = useState(null);
  const [focused, setFocused] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);

  useEffect(() => {
    if (userId) {
      loadThoughts(userId).then(setThoughts);
      // Get focus session count
      supabase
        .from('focus_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .then(({ count }) => setSessionCount(count || 0));
    }
  }, [userId]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude.toFixed(4), lon: pos.coords.longitude.toFixed(4) }),
        () => setCoords(null)
      );
    }
  }, []);

  const handleTasksCreated = async (newTasks) => {
    const thought = {
      text: pipeline.dump,
      taskCount: newTasks.length,
      tags: newTasks.flatMap(t => t.tags || []).filter((v, i, a) => a.indexOf(v) === i),
      priority: pipeline.priorityOverride,
    };
    await saveThought(thought, userId);
    const updated = await loadThoughts(userId);
    setThoughts(updated);
    onTasksCreated(newTasks);
    pipeline.reset();
  };

  const pipeline = useAIPipeline({ existingTasks, onTasksCreated: handleTasksCreated });

  const handleClear = () => {
    pipeline.reset();
    setShowPriorityPicker(false);
  };

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && pipeline.dump) handleClear();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [pipeline.dump]);

  return (
    <div className="capture-page">
      {/* Radial gradient overlay */}
      <div className="capture-gradient" />

      {/* Header */}
      <div className="capture-header">
        <div>
          <span className="capture-label">Quick Capture</span>
          <h1 className="capture-title">The Brain Dump</h1>
        </div>
        {coords && (
          <div className="capture-coords">
            <div>LAT: {coords.lat}&deg; N</div>
            <div>LON: {coords.lon}&deg; W</div>
          </div>
        )}
      </div>

      {/* Focused Input Area */}
      <div className={`capture-input-wrapper ${focused ? 'focused' : ''}`}>
        <div className="capture-glow" />
        <div className="capture-card">
          <textarea
            className="capture-textarea"
            placeholder="What's on your mind?"
            value={pipeline.dump}
            onChange={e => pipeline.setDump(e.target.value)}
            disabled={pipeline.phase !== 'dump'}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            rows={4}
            autoFocus
          />

          {pipeline.chatLog.length > 0 && (
            <div className="capture-chat-area">
              {pipeline.chatLog.map((msg, i) => (
                <div key={i} className={`chat-bubble ${msg.role}`}>
                  {msg.text}
                </div>
              ))}
              {pipeline.phase === 'answering' && (
                <>
                  <div className="chat-input-row">
                    <input
                      className="chat-input"
                      value={pipeline.answerInput}
                      onChange={e => pipeline.setAnswerInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && pipeline.handleAnswer()}
                      placeholder="Type your answer..."
                      autoFocus
                    />
                    <button className="chat-send-btn" onClick={pipeline.handleAnswer}>Send</button>
                  </div>
                  <button className="chat-send-btn" onClick={pipeline.handleSkip} style={{ alignSelf: 'flex-end', marginTop: 4 }}>
                    Skip remaining
                  </button>
                </>
              )}
            </div>
          )}

          {pipeline.error && (
            <div className="capture-error">{pipeline.error}</div>
          )}

          {/* Toolbar */}
          <div className={`capture-toolbar ${focused || pipeline.dump ? 'visible' : ''}`}>
            <div className="capture-toolbar-left">
              <span className="capture-pill" title="Tags are auto-generated by AI">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" />
                  <line x1="7" y1="7" x2="7.01" y2="7" />
                </svg>
                <span>Tags (auto)</span>
              </span>
              <button
                className={`capture-pill ${pipeline.priorityOverride ? 'active' : ''}`}
                onClick={() => setShowPriorityPicker(!showPriorityPicker)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>Priority{pipeline.priorityOverride ? `: ${pipeline.priorityOverride}` : ''}</span>
              </button>
            </div>
            <div className="capture-toolbar-right">
              {pipeline.dump.trim() && (
                <span className="capture-esc" onClick={handleClear}>ESC TO CLEAR</span>
              )}
              <button
                className="capture-btn"
                onClick={pipeline.handleProcess}
                disabled={pipeline.loading || !pipeline.dump.trim() || pipeline.phase === 'answering'}
              >
                {pipeline.loading ? (
                  <>
                    <span className="spinner" />
                    {pipeline.phase === 'clarifying' ? 'Analyzing...' : 'Creating...'}
                  </>
                ) : (
                  'Capture'
                )}
              </button>
            </div>
          </div>

          {/* Priority picker */}
          {showPriorityPicker && (
            <div className="priority-picker">
              <button
                className={`priority-pick-opt ${!pipeline.priorityOverride ? 'active' : ''}`}
                onClick={() => { pipeline.setPriorityOverride(null); setShowPriorityPicker(false); }}
              >
                <span className="priority-pick-dot" style={{ background: 'var(--outline)' }} />
                Auto (AI decides)
              </button>
              {PRIORITIES.map(p => (
                <button
                  key={p.id}
                  className={`priority-pick-opt ${pipeline.priorityOverride === p.id ? 'active' : ''}`}
                  onClick={() => { pipeline.setPriorityOverride(p.id); setShowPriorityPicker(false); }}
                >
                  <span className="priority-pick-dot" style={{ background: p.color }} />
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Thought Stream — Bento Grid */}
      {thoughts.length > 0 && (
        <div className="thought-stream">
          <div className="thought-stream-header-row">
            <h2 className="thought-stream-header">Recent Thought Stream</h2>
            <div className="thought-stream-dots">
              <span className="ts-dot" style={{ opacity: 0.4 }} />
              <span className="ts-dot" style={{ opacity: 0.2 }} />
              <span className="ts-dot" style={{ opacity: 0.1 }} />
            </div>
          </div>
          <div className="thought-bento">
            {thoughts.map((thought, i) => (
              <div
                key={thought.id}
                className={`thought-card ${i === 0 || i === 3 ? 'wide' : ''}`}
              >
                <div className="thought-card-top">
                  <span className="thought-timestamp">{formatTimestamp(thought.timestamp)}</span>
                  {thought.taskCount > 0 && (
                    <span className="thought-task-count">{thought.taskCount} tasks</span>
                  )}
                </div>
                <p className="thought-body">{thought.text}</p>
                {thought.tags?.length > 0 && (
                  <div className="thought-tags">
                    {thought.tags.map(t => (
                      <span key={t} className="thought-tag">#{t}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer stats */}
      <footer className="capture-footer">
        <div className="capture-footer-stats">
          <div className="capture-footer-stat">
            <span className="capture-footer-label">Session Notes</span>
            <span className="capture-footer-value">{thoughts.length}</span>
          </div>
          <div className="capture-footer-stat">
            <span className="capture-footer-label">Focus Sessions</span>
            <span className="capture-footer-value">{sessionCount}</span>
          </div>
        </div>
        <span className="capture-footer-version">DAILYSTACK V.1.0</span>
      </footer>
    </div>
  );
}
