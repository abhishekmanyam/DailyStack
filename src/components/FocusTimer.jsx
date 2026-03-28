import React, { useState, useEffect, useRef } from 'react';
import { getMantra } from '../ai/engine.js';

const PRESETS = [
  { label: '15m', seconds: 15 * 60 },
  { label: '25m', seconds: 25 * 60 },
  { label: '45m', seconds: 45 * 60 },
  { label: '60m', seconds: 60 * 60 },
];

const ENERGY_LEVELS = [
  { key: 'low', label: 'Low', suggestedSeconds: 15 * 60 },
  { key: 'medium', label: 'Medium', suggestedSeconds: 25 * 60 },
  { key: 'high', label: 'High', suggestedSeconds: 45 * 60 },
];

const SESSIONS_KEY = 'taskflow_focus_sessions';

function loadSessionLog() {
  try {
    return JSON.parse(localStorage.getItem(SESSIONS_KEY) || '[]');
  } catch { return []; }
}

function saveSession(durationMinutes) {
  const log = loadSessionLog();
  log.push({
    date: new Date().toISOString().split('T')[0],
    duration: durationMinutes,
    completedAt: new Date().toISOString(),
  });
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(log));
  return log;
}

export default function FocusTimer({ onClose, initialTask }) {
  const initDuration = initialTask?.durationSeconds || 25 * 60;
  const [duration, setDuration] = useState(initDuration);
  const [remaining, setRemaining] = useState(initDuration);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [energy, setEnergy] = useState('medium');
  const [mantra, setMantra] = useState('');
  const [sessionLog, setSessionLog] = useState(() => {
    const today = new Date().toISOString().split('T')[0];
    return loadSessionLog().filter(s => s.date === today);
  });
  const intervalRef = useRef(null);

  // Fetch daily mantra
  useEffect(() => {
    const cached = JSON.parse(localStorage.getItem('taskflow_mantra_cache') || 'null');
    const today = new Date().toISOString().split('T')[0];
    if (cached?.date === today) {
      setMantra(cached.mantra);
      return;
    }
    getMantra().then(r => {
      if (r.mantra) {
        setMantra(r.mantra);
        localStorage.setItem('taskflow_mantra_cache', JSON.stringify({ date: today, mantra: r.mantra }));
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (running && remaining > 0) {
      intervalRef.current = setInterval(() => {
        setRemaining(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            setSessions(s => s + 1);
            // Log session
            const durationMin = Math.round(duration / 60);
            const updated = saveSession(durationMin);
            const today = new Date().toISOString().split('T')[0];
            setSessionLog(updated.filter(s => s.date === today));
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, remaining, duration]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const pct = ((duration - remaining) / duration) * 100;

  const r = 130;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  const handleReset = () => {
    setRunning(false);
    setRemaining(duration);
  };

  const handlePreset = (secs) => {
    setRunning(false);
    setDuration(secs);
    setRemaining(secs);
  };

  const handleEnergy = (level) => {
    setEnergy(level.key);
    if (!initialTask) {
      handlePreset(level.suggestedSeconds);
    }
  };

  return (
    <div className="focus-overlay">
      <button className="focus-close" onClick={onClose}>&times;</button>

      <div className="focus-label">
        {initialTask?.taskTitle ? `Focus: ${initialTask.taskTitle}` : 'Focus Session'}
      </div>

      {mantra && (
        <div className="mantra-text">{mantra}</div>
      )}

      <div className="focus-ring-container">
        <svg viewBox="0 0 280 280">
          <circle className="focus-ring-bg" cx="140" cy="140" r={r} />
          <circle
            className={`focus-ring-fill ${remaining === 0 ? 'complete' : ''}`}
            cx="140"
            cy="140"
            r={r}
            strokeDasharray={c}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="focus-time">
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </div>
      </div>

      {/* Energy selector + Presets — only show when not running */}
      {!running && remaining === duration && (
        <>
          <div className="energy-selector">
            <div className="energy-label">Energy Level</div>
            <div className="energy-options">
              {ENERGY_LEVELS.map(level => (
                <button
                  key={level.key}
                  className={`energy-opt ${energy === level.key ? 'active' : ''}`}
                  onClick={() => handleEnergy(level)}
                >
                  {level.label}
                </button>
              ))}
            </div>
          </div>

          <div className="focus-presets">
            {PRESETS.map(p => (
              <button
                key={p.label}
                className={`focus-preset ${duration === p.seconds ? 'active' : ''}`}
                onClick={() => handlePreset(p.seconds)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </>
      )}

      {remaining === 0 && (
        <div className="focus-done-msg">Session complete!</div>
      )}

      {sessions > 0 && (
        <div className="focus-sessions">{sessions} session{sessions > 1 ? 's' : ''} today</div>
      )}

      <div className="focus-controls">
        <button className="focus-btn" onClick={handleReset} title="Reset">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>
        <button className="focus-btn primary" onClick={() => setRunning(!running)} title={running ? 'Pause' : 'Play'}>
          {running ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          )}
        </button>
        <button className="focus-btn" onClick={onClose} title="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Session log */}
      {sessionLog.length > 0 && (
        <div className="session-log">
          {sessionLog.slice(-3).map((s, i) => (
            <div key={i} className="session-log-entry">
              {s.duration}m session · {new Date(s.completedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
