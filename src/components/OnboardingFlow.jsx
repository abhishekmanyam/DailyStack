import React, { useState } from 'react';
import supabase from '../lib/supabase.js';

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Anchorage', 'Pacific/Honolulu', 'Europe/London', 'Europe/Paris',
  'Europe/Berlin', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Kolkata',
  'Asia/Dubai', 'Australia/Sydney', 'Pacific/Auckland',
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const HOURS = Array.from({ length: 24 }, (_, i) => {
  const h = i % 12 || 12;
  const ampm = i < 12 ? 'AM' : 'PM';
  return { value: `${String(i).padStart(2, '0')}:00`, label: `${h}:00 ${ampm}` };
});

export default function OnboardingFlow({ user, onComplete }) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd] = useState('18:00');
  const [workDays, setWorkDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [maxTasks, setMaxTasks] = useState(6);
  const [scheduleEarliest, setScheduleEarliest] = useState('09:00');
  const [scheduleLatest, setScheduleLatest] = useState('19:00');
  const [clarificationStyle, setClarificationStyle] = useState('short');
  const [taskTitleStyle, setTaskTitleStyle] = useState('direct');
  const [aiVerbosity, setAiVerbosity] = useState('concise');

  const toggleDay = (day) => {
    setWorkDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      // Upsert user profile
      const { error } = await supabase.from('user_profiles').upsert({
        id: user.id,
        name,
        timezone,
        work_hours_start: workStart,
        work_hours_end: workEnd,
        work_days: workDays,
        max_tasks_per_day: maxTasks,
        schedule_earliest: scheduleEarliest,
        schedule_latest: scheduleLatest,
        clarification_style: clarificationStyle,
        task_title_style: taskTitleStyle,
        ai_verbosity: aiVerbosity,
        onboarded: true,
      });
      if (error) throw error;

      // Create empty memory rows
      await supabase.from('user_memory').upsert([
        { user_id: user.id, section: 'patterns', content: '# Behavioral Patterns\n\n## Productivity Rhythms\n- No patterns observed yet (new user)\n\n## Task Behavior\n- No patterns observed yet (new user)' },
        { user_id: user.id, section: 'metrics', content: '# Performance Metrics\n\nNo data yet — complete some tasks to see trends.' },
      ], { onConflict: 'user_id,section' });

      // Create streak row
      await supabase.from('user_streaks').upsert({
        user_id: user.id,
        current_streak: 0,
        longest_streak: 0,
      });

      onComplete();
    } catch (err) {
      console.error('Onboarding error:', err);
      alert('Failed to save: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const canNext = step === 0 ? name.trim().length > 0 : true;

  const steps = [
    // Step 0: Name & Timezone
    <div className="onboarding-step" key="step-0">
      <h2 className="onboarding-heading">Let's get to know you</h2>
      <p className="onboarding-desc">We'll personalize your experience based on this.</p>

      <label className="onboarding-label">What should we call you?</label>
      <input
        className="auth-input"
        placeholder="Your name"
        value={name}
        onChange={e => setName(e.target.value)}
        autoFocus
      />

      <label className="onboarding-label">Your timezone</label>
      <select className="auth-input" value={timezone} onChange={e => setTimezone(e.target.value)}>
        {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>)}
      </select>
    </div>,

    // Step 1: Work hours
    <div className="onboarding-step" key="step-1">
      <h2 className="onboarding-heading">When do you work?</h2>
      <p className="onboarding-desc">We'll only schedule tasks during your working hours.</p>

      <div className="onboarding-row">
        <div className="onboarding-field">
          <label className="onboarding-label">Start</label>
          <select className="auth-input" value={workStart} onChange={e => setWorkStart(e.target.value)}>
            {HOURS.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
          </select>
        </div>
        <div className="onboarding-field">
          <label className="onboarding-label">End</label>
          <select className="auth-input" value={workEnd} onChange={e => setWorkEnd(e.target.value)}>
            {HOURS.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
          </select>
        </div>
      </div>

      <label className="onboarding-label">Work days</label>
      <div className="onboarding-days">
        {DAYS.map(day => (
          <button
            key={day}
            className={`onboarding-day ${workDays.includes(day) ? 'active' : ''}`}
            onClick={() => toggleDay(day)}
            type="button"
          >
            {day}
          </button>
        ))}
      </div>
    </div>,

    // Step 2: Scheduling prefs
    <div className="onboarding-step" key="step-2">
      <h2 className="onboarding-heading">How should we schedule?</h2>
      <p className="onboarding-desc">Control how the AI distributes your tasks.</p>

      <label className="onboarding-label">Max tasks per day: <strong>{maxTasks}</strong></label>
      <input
        type="range"
        className="onboarding-slider"
        min={1}
        max={12}
        value={maxTasks}
        onChange={e => setMaxTasks(Number(e.target.value))}
      />

      <div className="onboarding-row">
        <div className="onboarding-field">
          <label className="onboarding-label">Don't schedule before</label>
          <select className="auth-input" value={scheduleEarliest} onChange={e => setScheduleEarliest(e.target.value)}>
            {HOURS.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
          </select>
        </div>
        <div className="onboarding-field">
          <label className="onboarding-label">Don't schedule after</label>
          <select className="auth-input" value={scheduleLatest} onChange={e => setScheduleLatest(e.target.value)}>
            {HOURS.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
          </select>
        </div>
      </div>
    </div>,

    // Step 3: AI preferences
    <div className="onboarding-step" key="step-3">
      <h2 className="onboarding-heading">AI preferences</h2>
      <p className="onboarding-desc">Customize how the AI assistant communicates with you.</p>

      <label className="onboarding-label">When processing a brain dump...</label>
      <div className="onboarding-options">
        {[
          { value: 'short', label: 'Ask 1-2 quick questions' },
          { value: 'detailed', label: 'Ask detailed questions' },
          { value: 'skip', label: 'Skip questions, just create tasks' },
        ].map(opt => (
          <button
            key={opt.value}
            className={`onboarding-option ${clarificationStyle === opt.value ? 'active' : ''}`}
            onClick={() => setClarificationStyle(opt.value)}
            type="button"
          >
            {opt.label}
          </button>
        ))}
      </div>

      <label className="onboarding-label">Task title style</label>
      <div className="onboarding-options">
        {[
          { value: 'direct', label: 'Direct & action-oriented' },
          { value: 'descriptive', label: 'Descriptive' },
          { value: 'brief', label: 'Brief' },
        ].map(opt => (
          <button
            key={opt.value}
            className={`onboarding-option ${taskTitleStyle === opt.value ? 'active' : ''}`}
            onClick={() => setTaskTitleStyle(opt.value)}
            type="button"
          >
            {opt.label}
          </button>
        ))}
      </div>

      <label className="onboarding-label">AI tone</label>
      <div className="onboarding-options">
        {[
          { value: 'concise', label: 'Concise' },
          { value: 'detailed', label: 'Detailed' },
          { value: 'friendly', label: 'Friendly' },
        ].map(opt => (
          <button
            key={opt.value}
            className={`onboarding-option ${aiVerbosity === opt.value ? 'active' : ''}`}
            onClick={() => setAiVerbosity(opt.value)}
            type="button"
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>,
  ];

  return (
    <div className="auth-page">
      <div className="onboarding-card glass">
        {/* Step indicator */}
        <div className="step-indicator">
          {steps.map((_, i) => (
            <div key={i} className={`step-dot ${i === step ? 'active' : i < step ? 'done' : ''}`} />
          ))}
        </div>

        {steps[step]}

        <div className="onboarding-actions">
          {step > 0 && (
            <button className="auth-btn secondary" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step < steps.length - 1 ? (
            <button
              className="auth-btn primary"
              onClick={() => setStep(step + 1)}
              disabled={!canNext}
            >
              Continue
            </button>
          ) : (
            <button
              className="auth-btn primary"
              onClick={handleFinish}
              disabled={saving}
            >
              {saving ? 'Setting up...' : 'Get started'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
