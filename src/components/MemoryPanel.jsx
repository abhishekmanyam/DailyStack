import React, { useState, useEffect } from 'react';
import { getMemory, updateMemory } from '../ai/engine.js';
import supabase from '../lib/supabase.js';

const PREF_TABS = [
  { id: 'general', label: 'General Account', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> },
  { id: 'memory', label: 'AI Memory', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a4 4 0 0 1 4 4v1a3 3 0 0 1 3 3v1a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2v-1a3 3 0 0 1 3-3V6a4 4 0 0 1 4-4z"/><line x1="8" y1="18" x2="8" y2="21"/><line x1="16" y1="18" x2="16" y2="21"/></svg> },
  { id: 'themes', label: 'Theme Selection', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg> },
  { id: 'privacy', label: 'Privacy & Security', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> },
];

// Parse markdown lines into structured items
function parseMemorySection(text) {
  if (!text) return [];
  return text
    .split('\n')
    .map(l => l.replace(/^[-*•]\s*/, '').trim())
    .filter(l => l.length > 0 && !l.startsWith('#'));
}

export default function MemoryPanel({ allTasks = [], streak = {}, profile, onSignOut }) {
  const [memory, setMemory] = useState({});
  const [editing, setEditing] = useState({});
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [editMode, setEditMode] = useState(false);
  const [focusStats, setFocusStats] = useState({ hours: 0, count: 0 });

  useEffect(() => {
    getMemory().then(data => {
      setMemory(data);
      setEditing(data);
    }).catch(() => {});
  }, []);

  // Load focus session stats from Supabase
  useEffect(() => {
    if (profile?.id) {
      supabase
        .from('focus_sessions')
        .select('duration')
        .eq('user_id', profile.id)
        .then(({ data }) => {
          const sessions = data || [];
          const totalMin = sessions.reduce((s, x) => s + (x.duration || 0), 0);
          setFocusStats({ hours: Math.round(totalMin / 60), count: sessions.length });
        });
    }
  }, [profile?.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateMemory(editing);
      setMemory(editing);
      setEditMode(false);
    } catch (err) {
      console.error('Save failed:', err);
    }
    setSaving(false);
  };

  const handleDiscard = () => {
    setEditing({ ...memory });
    setEditMode(false);
  };

  // Compute stats
  const totalDone = allTasks.reduce((sum, t) => {
    if (t.subtasks?.length > 0) return sum + t.subtasks.filter(s => s.status === 'done').length;
    return sum + (t.status === 'done' ? 1 : 0);
  }, 0);

  const stats = [
    {
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
      value: focusStats.hours,
      unit: 'hrs',
      label: 'TOTAL FOCUS TIME',
      wide: true,
    },
    {
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
      value: focusStats.count,
      label: 'SESSIONS COMPLETED',
    },
    {
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>,
      value: streak.currentStreak || 0,
      label: 'CURRENT DAY STREAK',
    },
  ];

  // Parsed memory for card display
  const memoryCards = [
    { key: 'facts', title: 'About You', icon: '👤', color: 'var(--primary)' },
    { key: 'patterns', title: 'Behavioral Patterns', icon: '🧠', color: 'var(--priority-urgent)' },
    { key: 'metrics', title: 'Performance', icon: '📊', color: 'var(--priority-fire)' },
    { key: 'preferences', title: 'Preferences', icon: '⚙️', color: 'var(--outline)' },
  ];

  const displayName = profile?.name || 'User';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="settings-page">
      {/* Header */}
      <div className="settings-top-bar">
        <span className="settings-top-title">Account Settings</span>
        <button className="btn-sm btn-ghost" onClick={onSignOut} style={{ marginLeft: 'auto', color: 'var(--priority-fire)' }}>
          Sign Out
        </button>
      </div>

      {/* Profile card */}
      <div className="settings-profile-card">
        <div className="settings-avatar">
          <span className="settings-avatar-letter">{initial}</span>
        </div>
        <div className="settings-profile-info">
          <div className="settings-profile-name-row">
            <h2 className="settings-profile-name">{displayName}</h2>
            <span className="settings-pro-badge">MEMBER</span>
          </div>
          <div className="settings-profile-subtitle">{profile?.timezone || 'Deep Work Enthusiast'}</div>
        </div>
      </div>

      {/* Stats row */}
      <div className="settings-stats-row">
        {stats.map((s, i) => (
          <div key={i} className={`settings-stat-card glass ${s.wide ? 'wide' : ''}`}>
            <div className="settings-stat-icon">{s.icon}</div>
            <div className="settings-stat-value">
              {s.value}
              {s.unit && <span className="settings-stat-unit">{s.unit}</span>}
            </div>
            <div className="settings-stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Preferences area */}
      <div className="settings-prefs-label">PREFERENCES</div>
      <div className="settings-prefs-layout">
        {/* Left nav */}
        <div className="settings-prefs-nav">
          {PREF_TABS.map(tab => (
            <button
              key={tab.id}
              className={`settings-pref-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pref-tab-arrow"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          ))}
        </div>

        {/* Right content */}
        <div className="settings-pref-content glass">
          {activeTab === 'general' && (
            <div>
              <h3 className="pref-content-title">General</h3>
              <p className="pref-content-desc">Manage your account settings and profile information.</p>
              <div className="pref-field">
                <div className="pref-field-label">Tasks Completed</div>
                <div className="pref-field-value">{totalDone}</div>
              </div>
              <div className="pref-field">
                <div className="pref-field-label">Current Streak</div>
                <div className="pref-field-value">{streak.currentStreak || 0} days</div>
              </div>
              <div className="pref-field">
                <div className="pref-field-label">Longest Streak</div>
                <div className="pref-field-value">{streak.longestStreak || 0} days</div>
              </div>
              <div className="pref-field">
                <div className="pref-field-label">Work Hours</div>
                <div className="pref-field-value">{profile?.work_hours_start || '09:00'} - {profile?.work_hours_end || '18:00'}</div>
              </div>
              <div className="pref-field">
                <div className="pref-field-label">Max Tasks/Day</div>
                <div className="pref-field-value">{profile?.max_tasks_per_day || 6}</div>
              </div>
            </div>
          )}

          {activeTab === 'memory' && (
            <div>
              <div className="pref-content-header-row">
                <div>
                  <h3 className="pref-content-title">AI Memory</h3>
                  <p className="pref-content-desc">What the AI has learned about you. This shapes task suggestions, scheduling, and coaching.</p>
                </div>
                <button className="btn-sm btn-ghost" onClick={() => setEditMode(!editMode)}>
                  {editMode ? 'View Cards' : 'Edit Raw'}
                </button>
              </div>

              {editMode ? (
                <div className="memory-edit-panel">
                  {memoryCards.map(c => (
                    <div key={c.key} className="memory-edit-section">
                      <label className="memory-edit-label">{c.icon} {c.title}</label>
                      <textarea
                        className="memory-textarea"
                        value={editing[c.key] || ''}
                        onChange={e => setEditing(prev => ({ ...prev, [c.key]: e.target.value }))}
                      />
                    </div>
                  ))}
                  <div className="memory-actions">
                    <button className="btn-sm btn-ghost" onClick={handleDiscard}>Discard Changes</button>
                    <button className="btn-sm btn-primary" onClick={handleSave} disabled={saving}>
                      {saving ? 'Saving...' : 'Save Preferences'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="memory-cards-grid">
                  {memoryCards.map(c => {
                    const items = parseMemorySection(memory[c.key]);
                    return (
                      <div key={c.key} className="memory-card glass">
                        <div className="memory-card-header">
                          <span className="memory-card-icon">{c.icon}</span>
                          <span className="memory-card-title">{c.title}</span>
                          <span className="memory-card-count">{items.length}</span>
                        </div>
                        <div className="memory-card-items">
                          {items.length === 0 ? (
                            <div className="memory-card-empty">No data yet</div>
                          ) : items.map((item, i) => (
                            <div key={i} className="memory-card-item">
                              <span className="memory-item-dot" style={{ background: c.color }} />
                              <span>{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'themes' && (
            <div>
              <h3 className="pref-content-title">Theme Selection</h3>
              <p className="pref-content-desc">Choose your visual theme.</p>
              <div className="theme-cards-row">
                <div className="theme-card active">
                  <div className="theme-swatch" style={{ background: 'linear-gradient(135deg, #0e1322, #1a1f2f)' }}>
                    <div className="theme-dot" style={{ background: '#bfcca1' }} />
                  </div>
                  <div className="theme-name">MIDNIGHT</div>
                </div>
                <div className="theme-card disabled">
                  <div className="theme-swatch" style={{ background: 'linear-gradient(135deg, #0f1f14, #1a2f1f)' }}>
                    <div className="theme-dot" style={{ background: '#7eba8b' }} />
                  </div>
                  <div className="theme-name">FOREST</div>
                </div>
                <div className="theme-card disabled">
                  <div className="theme-swatch" style={{ background: 'linear-gradient(135deg, #1f1a0f, #2f2515)' }}>
                    <div className="theme-dot" style={{ background: '#e8c87c' }} />
                  </div>
                  <div className="theme-name">AMBER</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div>
              <h3 className="pref-content-title">Privacy & Security</h3>
              <p className="pref-content-desc">Your data is stored securely in Supabase with row-level security. AI processing uses Claude Haiku 4.5.</p>
              <div className="pref-field">
                <div className="pref-field-label">Data Storage</div>
                <div className="pref-field-value">Supabase (Cloud)</div>
              </div>
              <div className="pref-field">
                <div className="pref-field-label">AI Processing</div>
                <div className="pref-field-value">Claude Haiku 4.5</div>
              </div>
              <div className="pref-field">
                <div className="pref-field-label">Authentication</div>
                <div className="pref-field-value">Supabase Auth + RLS</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
