import React, { useState, useEffect, useRef } from 'react';
import { getMantra } from '../ai/engine.js';
import supabase from '../lib/supabase.js';
import { getHostagePublicUrl } from '../store/villain-store.js';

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

const VILLAIN_MESSAGES = [
  "Your nemesis is watching. Don't you dare quit.",
  "Every second you waste, the blur gets worse.",
  "Finish this or face the shame notification.",
  "Your hostage is counting on you. Focus.",
  "Quit now and everyone will know.",
  "The clock is ticking. So is your reputation.",
  "Pain is temporary. Shame emails are forever.",
];

const QUIT_STAGES = [
  {
    title: "Seriously?",
    roast: "You haven't even finished yet. Your nemesis is going to love this.",
    confirm: "Yes, I'm a quitter",
    cancel: "Fine, I'll stay",
  },
  {
    title: "Wow. You're actually doing this.",
    roast: "A shame email is being drafted as we speak. Your hostage just felt a chill. You're really going to let everyone down like this?",
    confirm: "I don't care, let me out",
    cancel: "OK OK I'll keep going",
  },
  {
    title: "Last chance.",
    roast: "After this, there's no going back. The email sends. The blur increases. And you'll know — deep down — that you gave up when it got uncomfortable. Just like always.",
    confirm: "Send it. I'm done.",
    cancel: "...you're right. I'll finish.",
  },
];

const FOCUS_QUOTES = {
  start: [
    "The hardest part is starting. You've already done that.",
    "One minute at a time. You've got this.",
    "Small steps compound into big results.",
    "Your future self will thank you for this session.",
    "Begin. The rest will follow.",
  ],
  middle: [
    "You're in the zone. Keep the momentum.",
    "Halfway there. Don't let up now.",
    "Discomfort is temporary. Progress is permanent.",
    "Push through. The resistance is lying to you.",
    "Deep breath. You're doing better than you think.",
  ],
  end: [
    "Almost there. Finish what you started.",
    "The final stretch. You can taste the victory.",
    "Don't stop now — you're minutes away from done.",
    "Strong finish. Close it out.",
    "One last push. You've earned this.",
  ],
};

async function loadTodaySessions(userId) {
  const today = new Date().toISOString().split('T')[0];
  const { data, error } = await supabase
    .from('focus_sessions')
    .select('*')
    .eq('user_id', userId)
    .gte('completed_at', today + 'T00:00:00')
    .order('completed_at', { ascending: true });
  if (error) {
    console.error('loadTodaySessions error:', error);
    return [];
  }
  return (data || []).map(row => ({
    duration: row.duration,
    completedAt: row.completed_at,
  }));
}

async function saveSession(durationMinutes, taskTitle, userId) {
  const { error } = await supabase.from('focus_sessions').insert({
    user_id: userId,
    duration: durationMinutes,
    task_title: taskTitle || null,
  });
  if (error) console.error('saveSession error:', error);
}

export default function FocusTimer({ onClose, initialTask, userId, villainSettings, onAdjustBlur, sendShame, profileName }) {
  const initDuration = initialTask?.durationSeconds || 25 * 60;
  const [focusMode, setFocusMode] = useState(null); // null = selector, 'normal', 'villain'
  const [duration, setDuration] = useState(initDuration);
  const [remaining, setRemaining] = useState(initDuration);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [energy, setEnergy] = useState('medium');
  const [mantra, setMantra] = useState('');
  const [sessionLog, setSessionLog] = useState([]);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [focusQuote, setFocusQuote] = useState('');
  const [quitStage, setQuitStage] = useState(-1); // -1 = no dialog, 0/1/2 = escalating stages
  const [customMinutes, setCustomMinutes] = useState('');
  const intervalRef = useRef(null);
  const startedRef = useRef(false);

  // Villain availability & hostage state
  const villainAvailable = villainSettings?.hostageEnabled || villainSettings?.nemesisEnabled;
  const hostageActive = villainSettings?.hostageEnabled && villainSettings?.hostageImagePath;
  const hostageUrl = hostageActive ? getHostagePublicUrl(villainSettings.hostageImagePath) : null;
  const baseBlur = villainSettings?.hostageBlurLevel ?? 100;
  const timerPct = duration > 0 ? ((duration - remaining) / duration) : 0;
  // Linearly interpolate: baseBlur → 0 as timer goes from start → finish
  const focusBlurLevel = running ? Math.max(0, Math.round(baseBlur * (1 - timerPct))) : baseBlur;
  const focusBlurPx = (focusBlurLevel / 100) * 30;

  // Random villain message (stable per mount)
  const [villainMessage] = useState(() =>
    VILLAIN_MESSAGES[Math.floor(Math.random() * VILLAIN_MESSAGES.length)]
  );

  // Load today's sessions from Supabase
  useEffect(() => {
    if (userId) {
      loadTodaySessions(userId).then(s => {
        setSessionLog(s);
        setSessions(s.length);
      });
    }
  }, [userId]);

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

  // Time-based motivational quotes (normal mode only)
  const pct = ((duration - remaining) / duration) * 100;
  const phase = !running ? null : (pct < 33 ? 'start' : pct < 67 ? 'middle' : 'end');

  useEffect(() => {
    if (!running || focusMode === 'villain' || !phase) return;
    const pool = FOCUS_QUOTES[phase];
    setFocusQuote(pool[Math.floor(Math.random() * pool.length)]);
    const interval = setInterval(() => {
      setFocusQuote(pool[Math.floor(Math.random() * pool.length)]);
    }, 90000);
    return () => clearInterval(interval);
  }, [running, phase, focusMode]);

  // Timer interval
  useEffect(() => {
    if (running) startedRef.current = true;
    if (running && remaining > 0) {
      intervalRef.current = setInterval(() => {
        setRemaining(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            setSessionComplete(true);
            setSessions(s => s + 1);
            const durationMin = Math.round(duration / 60);
            saveSession(durationMin, initialTask?.taskTitle, userId).then(() => {
              loadTodaySessions(userId).then(setSessionLog);
            });
            if (hostageActive && onAdjustBlur) {
              onAdjustBlur(-10);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, remaining, duration, userId, initialTask, hostageActive, onAdjustBlur]);

  const handleClose = () => {
    // Villain mode + running = trigger quit gauntlet
    if (focusMode === 'villain' && startedRef.current && running && !sessionComplete) {
      setQuitStage(0);
      return;
    }
    // Normal mode penalty
    if (startedRef.current && running && !sessionComplete && hostageActive && onAdjustBlur) {
      onAdjustBlur(+10);
    }
    onClose();
  };

  const handleQuitConfirm = () => {
    if (quitStage < QUIT_STAGES.length - 1) {
      // Escalate to next stage
      setQuitStage(prev => prev + 1);
      return;
    }
    // Final confirm — apply penalties and close
    if (hostageActive && onAdjustBlur) onAdjustBlur(+10);
    if (sendShame && profileName) sendShame(profileName, initialTask?.taskTitle || 'Focus Session');
    setQuitStage(-1);
    onClose();
  };

  const handleQuitCancel = () => {
    setQuitStage(-1);
  };

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const r = 130;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  const handleReset = () => {
    setRunning(false);
    setRemaining(duration);
    setSessionComplete(false);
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

  // ─── Mode Selector Screen ───
  if (focusMode === null) {
    return (
      <div className="focus-overlay">
        <button className="focus-close" onClick={onClose}>&times;</button>
        <div className="focus-mode-header">Choose Your Focus Mode</div>
        <div className="focus-mode-selector">
          <button className="focus-mode-card" onClick={() => setFocusMode('normal')}>
            <svg className="focus-mode-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
            <div className="focus-mode-title">Normal</div>
            <div className="focus-mode-desc">Calm, focused session with motivational quotes</div>
          </button>
          {villainAvailable && (
            <button className="focus-mode-card villain" onClick={() => setFocusMode('villain')}>
              <svg className="focus-mode-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a9 9 0 0 0-9 9c0 3.9 3.1 8.1 9 13 5.9-4.9 9-9.1 9-13a9 9 0 0 0-9-9z" />
                <circle cx="9" cy="10" r="1.5" fill="currentColor" />
                <circle cx="15" cy="10" r="1.5" fill="currentColor" />
                <path d="M8 15c1 1 2.5 1.5 4 1.5s3-.5 4-1.5" />
              </svg>
              <div className="focus-mode-title">Villain Mode</div>
              <div className="focus-mode-desc">Stakes are real. Quit and your nemesis knows.</div>
            </button>
          )}
        </div>
      </div>
    );
  }

  // ─── Timer Screen ───
  const isVillain = focusMode === 'villain';

  const timerRing = (
    <>
      <svg viewBox="0 0 280 280">
        <circle className="focus-ring-bg" cx="140" cy="140" r={r} />
        <circle
          className={`focus-ring-fill ${remaining === 0 ? 'complete' : ''} ${isVillain ? 'villain' : ''}`}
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
    </>
  );

  return (
    <div className={`focus-overlay ${isVillain ? 'villain-mode' : ''}`}>
      <button className="focus-close" onClick={handleClose}>&times;</button>

      <div className="focus-label">
        {initialTask?.taskTitle ? `Focus: ${initialTask.taskTitle}` : 'Focus Session'}
        {isVillain && <span className="focus-mode-badge">VILLAIN MODE</span>}
      </div>

      {/* Mantra / Villain threat */}
      {isVillain ? (
        <div className="mantra-text villain-threat">{villainMessage}</div>
      ) : (
        mantra && <div className="mantra-text">{mantra}</div>
      )}

      {/* Timer area — villain shows hostage on side */}
      {isVillain && hostageUrl ? (
        <div className="villain-focus-layout">
          <div className="villain-hostage-side">
            <img
              src={hostageUrl}
              alt={villainSettings.hostageLabel || 'Your hostage'}
              className="villain-hostage-img"
              style={{
                filter: `blur(${focusBlurPx}px) grayscale(${focusBlurLevel / 200})`,
              }}
            />
            <div className="villain-hostage-label">{villainSettings.hostageLabel || 'Your hostage'}</div>
            <div className="villain-hostage-visibility">{Math.round(100 - focusBlurLevel)}% visible</div>
          </div>
          <div className="focus-ring-container">
            {timerRing}
            {sessionComplete && (
              <div className="focus-hostage-reward">Hostage saved!</div>
            )}
          </div>
        </div>
      ) : (
        <div className="focus-ring-container">
          {timerRing}
        </div>
      )}

      {/* Time-based quotes (normal mode, while running) */}
      {running && !isVillain && focusQuote && (
        <div className="focus-quote" key={focusQuote}>{focusQuote}</div>
      )}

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
                className={`focus-preset ${duration === p.seconds && !customMinutes ? 'active' : ''}`}
                onClick={() => { setCustomMinutes(''); handlePreset(p.seconds); }}
              >
                {p.label}
              </button>
            ))}
            <div className={`focus-custom-input ${customMinutes ? 'active' : ''}`}>
              <input
                type="number"
                min="1"
                max="180"
                placeholder="Custom"
                value={customMinutes}
                onChange={e => {
                  const val = e.target.value;
                  setCustomMinutes(val);
                  const mins = parseInt(val, 10);
                  if (mins > 0 && mins <= 180) {
                    handlePreset(mins * 60);
                  }
                }}
              />
              <span className="focus-custom-unit">min</span>
            </div>
          </div>
        </>
      )}

      {remaining === 0 && (
        <div className="focus-done-msg">
          {isVillain ? 'Session survived. Your hostage lives another day.' : 'Session complete!'}
        </div>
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
        <button className={`focus-btn primary ${isVillain ? 'villain' : ''}`} onClick={() => setRunning(!running)} title={running ? 'Pause' : 'Play'}>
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
        <button className="focus-btn" onClick={handleClose} title="Close">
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

      {/* Villain Quit Gauntlet */}
      {quitStage >= 0 && (
        <div className="quit-overlay">
          <div className={`quit-dialog stage-${quitStage}`}>
            <div className="quit-stage-indicator">
              {QUIT_STAGES.map((_, i) => (
                <div key={i} className={`quit-stage-dot ${i <= quitStage ? 'active' : ''}`} />
              ))}
            </div>
            <h2 className="quit-title">{QUIT_STAGES[quitStage].title}</h2>
            <p className="quit-roast">{QUIT_STAGES[quitStage].roast}</p>
            <div className="quit-actions">
              <button className="quit-btn cancel" onClick={handleQuitCancel}>
                {QUIT_STAGES[quitStage].cancel}
              </button>
              <button className="quit-btn confirm" onClick={handleQuitConfirm}>
                {QUIT_STAGES[quitStage].confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
