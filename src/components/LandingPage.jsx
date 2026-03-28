import React, { useState, useEffect } from 'react';

const FEATURES = [
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a4 4 0 0 1 4 4v1a3 3 0 0 1 3 3v1a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2v-1a3 3 0 0 1 3-3V6a4 4 0 0 1 4-4z" />
      </svg>
    ),
    title: 'Brain Dump',
    desc: 'Just type everything on your mind. No structure needed. Our AI turns chaos into clarity.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
    title: 'Smart Clarification',
    desc: 'AI asks the right follow-up questions to understand scope, deadlines, and what you actually mean.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
    title: 'Auto Task Creation',
    desc: 'Structured tasks with subtasks, time estimates, and smart tags — generated automatically.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    ),
    title: 'Eat the Frog',
    desc: 'Your hardest task surfaces first. Face it, finish it, free your mind for the rest.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
    title: 'Focus Sessions',
    desc: 'Timed deep work with energy-based presets. Start a session, build momentum, track progress.',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
    title: 'Learns You',
    desc: 'Tracks your patterns, adapts priorities, and gets smarter the more you use it.',
  },
];

const PIPELINE_STEPS = [
  { num: '01', label: 'DUMP', title: 'Brain dump your thoughts', desc: 'Type everything on your mind — messy, unstructured, raw.' },
  { num: '02', label: 'CLARIFY', title: 'AI asks smart questions', desc: 'Follow-ups that turn vague ideas into clear intent.' },
  { num: '03', label: 'STRUCTURE', title: 'Tasks are generated', desc: 'Subtasks, estimates, deadlines, and priorities — automatic.' },
  { num: '04', label: 'EXECUTE', title: 'Focus and finish', desc: 'Your daily stack is built. Start with the hardest task first.' },
];

const AI_AGENTS = [
  {
    name: 'Clarifier',
    role: 'Understands your intent',
    desc: 'Analyzes your raw brain dump and asks 1-3 targeted questions to fill in missing context — scope, deadlines, dependencies.',
    color: 'var(--primary)',
  },
  {
    name: 'Expander',
    role: 'Breaks down complexity',
    desc: 'Converts vague thoughts into structured task trees with subtasks, time estimates, priorities, and smart tags.',
    color: 'var(--priority-urgent)',
  },
  {
    name: 'Scheduler',
    role: 'Plans your days',
    desc: 'Assigns tasks to optimal days based on your work hours, energy patterns, deadlines, and existing load.',
    color: 'var(--priority-frog)',
  },
  {
    name: 'Reflector',
    role: 'Learns and adapts',
    desc: 'Silently observes your behavior — what you complete, skip, and struggle with — then updates your profile over time.',
    color: 'var(--priority-fire)',
  },
];

const COMPARISONS = [
  { category: 'AI Tools', them: 'Break tasks down', gap: 'No execution system', us: 'Full pipeline: capture to done' },
  { category: 'Todo Apps', them: 'Organize tasks', gap: 'Require discipline', us: 'Guided daily execution' },
  { category: 'Gamified Apps', them: 'Short-term motivation', gap: 'Novelty wears off', us: 'Long-term adaptive system' },
  { category: 'All-in-One Tools', them: 'Maximum flexibility', gap: 'Overwhelming complexity', us: 'Simple + learns you' },
];

export default function LandingPage({ onGetStarted }) {
  const [scrolled, setScrolled] = useState(false);
  const [visibleSections, setVisibleSections] = useState(new Set());

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setVisibleSections(prev => new Set([...prev, entry.target.id]));
          }
        });
      },
      { threshold: 0.15 }
    );
    document.querySelectorAll('.land-section').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const vis = (id) => visibleSections.has(id) ? 'land-visible' : '';

  return (
    <div className="landing-page">
      {/* Nav */}
      <nav className={`land-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="land-nav-inner">
          <div className="land-nav-logo">
            <div className="land-nav-logo-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M15 2a6.5 6.5 0 0 0-5.27 2.72A5.5 5.5 0 0 0 3 10c0 2.38 1.5 4.42 3.62 5.2C6.22 16.4 6 17.67 6 19v3h12v-3c0-1.33-.22-2.6-.62-3.8A5.5 5.5 0 0 0 21 10a5.5 5.5 0 0 0-3.5-5.13A6.5 6.5 0 0 0 15 2zM11 20v-6h2v6h-2z"/>
              </svg>
            </div>
            <span className="land-nav-logo-text">DailyStack</span>
          </div>
          <div className="land-nav-links">
            <a href="#how-it-works">How it works</a>
            <a href="#agents">AI Agents</a>
            <a href="#villain">Villain Mode</a>
            <a href="#features">Features</a>
          </div>
          <button className="land-nav-cta" onClick={onGetStarted}>Get Started</button>
        </div>
      </nav>

      {/* Hero */}
      <section className="land-hero">
        <div className="land-hero-glow" />
        <div className="land-hero-content">
          <div className="land-hero-badge">AI-POWERED ADHD TASK MANAGEMENT</div>
          <h1 className="land-hero-title">
            Stop managing tasks.<br />
            <span className="land-hero-accent">Start finishing them.</span>
          </h1>
          <p className="land-hero-sub">
            DailyStack turns your chaotic thoughts into structured, prioritized tasks — then guides you through actually doing them. Built for how ADHD brains really work.
          </p>
          <div className="land-hero-actions">
            <button className="land-btn-primary" onClick={onGetStarted}>
              Start for free
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
            <a href="#how-it-works" className="land-btn-ghost">See how it works</a>
          </div>
          <div className="land-hero-proof">
            <div className="land-hero-proof-item">
              <span className="land-hero-proof-val">4</span>
              <span className="land-hero-proof-label">AI Agents working for you</span>
            </div>
            <div className="land-hero-proof-sep" />
            <div className="land-hero-proof-item">
              <span className="land-hero-proof-val">&lt;60s</span>
              <span className="land-hero-proof-label">From brain dump to daily plan</span>
            </div>
            <div className="land-hero-proof-sep" />
            <div className="land-hero-proof-item">
              <span className="land-hero-proof-val">0</span>
              <span className="land-hero-proof-label">Decisions you have to make</span>
            </div>
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className={`land-section land-problem ${vis('problem')}`} id="problem">
        <div className="land-container">
          <div className="land-section-label">THE PROBLEM</div>
          <h2 className="land-section-title">Task managers weren't built for you.</h2>
          <div className="land-problem-grid">
            <div className="land-problem-card glass">
              <div className="land-problem-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--priority-fire)" strokeWidth="1.5"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
              </div>
              <h3>Endless lists, zero progress</h3>
              <p>You write everything down but never get to any of it. The list grows. The guilt grows faster.</p>
            </div>
            <div className="land-problem-card glass">
              <div className="land-problem-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--priority-urgent)" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M16 16s-1.5-2-4-2-4 2-4 2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
              </div>
              <h3>Decision paralysis</h3>
              <p>20 tasks staring at you. Which one first? The overwhelm is the real enemy, not the work itself.</p>
            </div>
            <div className="land-problem-card glass">
              <div className="land-problem-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--priority-frog)" strokeWidth="1.5"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"/><path d="M12 6v6l4 2"/></svg>
              </div>
              <h3>Built for organized minds</h3>
              <p>Traditional tools assume you know your priorities and can break down tasks yourself. That's the part you struggle with.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className={`land-section land-pipeline ${vis('how-it-works')}`} id="how-it-works">
        <div className="land-container">
          <div className="land-section-label">HOW IT WORKS</div>
          <h2 className="land-section-title">From chaos to done in 4 steps.</h2>
          <div className="land-pipeline-grid">
            {PIPELINE_STEPS.map((step, i) => (
              <div key={step.num} className="land-pipeline-step glass" style={{ animationDelay: `${i * 120}ms` }}>
                <div className="land-pipeline-num">{step.num}</div>
                <div className="land-pipeline-label">{step.label}</div>
                <h3 className="land-pipeline-title">{step.title}</h3>
                <p className="land-pipeline-desc">{step.desc}</p>
                {i < 3 && (
                  <div className="land-pipeline-arrow">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="9 18 15 12 9 6"/></svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className={`land-section land-features ${vis('features')}`} id="features">
        <div className="land-container">
          <div className="land-section-label">FEATURES</div>
          <h2 className="land-section-title">Everything your ADHD brain actually needs.</h2>
          <div className="land-features-grid">
            {FEATURES.map((f, i) => (
              <div key={i} className="land-feature-card glass" style={{ animationDelay: `${i * 80}ms` }}>
                <div className="land-feature-icon">{f.icon}</div>
                <h3 className="land-feature-title">{f.title}</h3>
                <p className="land-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section className={`land-section land-compare ${vis('compare')}`} id="compare">
        <div className="land-container">
          <div className="land-section-label">WHY DAILYSTACK</div>
          <h2 className="land-section-title">We're not a better to-do list.<br />We're a different category.</h2>
          <div className="land-compare-table glass">
            <div className="land-compare-header">
              <div className="land-compare-col">Category</div>
              <div className="land-compare-col">What they do</div>
              <div className="land-compare-col">Where they fail</div>
              <div className="land-compare-col highlight">DailyStack</div>
            </div>
            {COMPARISONS.map((row, i) => (
              <div key={i} className="land-compare-row">
                <div className="land-compare-col category">{row.category}</div>
                <div className="land-compare-col">{row.them}</div>
                <div className="land-compare-col dim">{row.gap}</div>
                <div className="land-compare-col highlight">{row.us}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Agents */}
      <section className={`land-section land-agents ${vis('agents')}`} id="agents">
        <div className="land-container">
          <div className="land-section-label">UNDER THE HOOD</div>
          <h2 className="land-section-title">4 AI agents. One seamless pipeline.</h2>
          <p className="land-section-sub">Every brain dump triggers a chain of specialized AI agents — each one focused on a single job. No generic chatbot. No prompt engineering. Just results.</p>
          <div className="land-agents-grid">
            {AI_AGENTS.map((agent, i) => (
              <div key={agent.name} className="land-agent-card glass" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="land-agent-num" style={{ color: agent.color }}>{String(i + 1).padStart(2, '0')}</div>
                <div className="land-agent-connector" style={{ background: agent.color }} />
                <h3 className="land-agent-name">{agent.name}</h3>
                <div className="land-agent-role">{agent.role}</div>
                <p className="land-agent-desc">{agent.desc}</p>
              </div>
            ))}
          </div>
          <div className="land-agents-flow glass">
            <div className="land-flow-step">
              <span className="land-flow-label">Your thoughts</span>
            </div>
            <svg className="land-flow-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="9 18 15 12 9 6"/></svg>
            <div className="land-flow-step">
              <span className="land-flow-label">Clarifier</span>
            </div>
            <svg className="land-flow-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="9 18 15 12 9 6"/></svg>
            <div className="land-flow-step">
              <span className="land-flow-label">Expander</span>
            </div>
            <svg className="land-flow-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="9 18 15 12 9 6"/></svg>
            <div className="land-flow-step">
              <span className="land-flow-label">Scheduler</span>
            </div>
            <svg className="land-flow-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="9 18 15 12 9 6"/></svg>
            <div className="land-flow-step">
              <span className="land-flow-label">Your daily stack</span>
            </div>
          </div>
          <div className="land-agents-note">
            <span className="land-agents-note-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            </span>
            The Reflector runs in the background after each session — building a behavioral model that gets smarter over time. No surveys. No manual input.
          </div>
        </div>
      </section>

      {/* Villain Mode */}
      <section className={`land-section land-villain ${vis('villain')}`} id="villain">
        <div className="land-container">
          <div className="land-section-label villain-label">EXPERIMENTAL</div>
          <h2 className="land-section-title">Villain Mode.</h2>
          <p className="land-section-sub">For when positive reinforcement isn't enough. Activate psychological warfare against your own procrastination.</p>
          <div className="land-villain-grid">
            <div className="land-villain-card glass nemesis">
              <div className="land-villain-card-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
              </div>
              <h3 className="land-villain-card-title">The Nemesis</h3>
              <p className="land-villain-card-desc">Assign someone — a friend, a rival, your mom. Every time you skip a task, they get an email:</p>
              <div className="land-villain-quote">"[Your name] gave up again."</div>
              <p className="land-villain-card-fine">No context. No explanation. Just that.</p>
            </div>
            <div className="land-villain-card glass hostage">
              <div className="land-villain-card-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
              </div>
              <h3 className="land-villain-card-title">The Hostage</h3>
              <p className="land-villain-card-desc">Upload a photo of something you love. It starts blurred. Complete tasks to reveal it. Skip tasks and it disappears forever.</p>
              <div className="land-villain-blur-demo">
                <div className="land-villain-blur-bar">
                  <div className="land-villain-blur-fill" />
                </div>
                <span className="land-villain-blur-label">Your dog is counting on you.</span>
              </div>
            </div>
            <div className="land-villain-card glass focus">
              <div className="land-villain-card-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
              </div>
              <h3 className="land-villain-card-title">Villain Focus Mode</h3>
              <p className="land-villain-card-desc">Start a focus timer with real stakes. Try to quit and face a 3-stage guilt gauntlet. If you still leave — the shame email sends.</p>
              <div className="land-villain-stages">
                <span className="land-villain-stage">Stage 1: "Seriously?"</span>
                <span className="land-villain-stage">Stage 2: "Wow."</span>
                <span className="land-villain-stage">Stage 3: "Last chance."</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="land-section land-cta-section">
        <div className="land-container">
          <div className="land-cta-card">
            <div className="land-cta-glow" />
            <h2 className="land-cta-title">
              Every tool helps you <em>manage</em> tasks.<br />
              We help you <span className="land-hero-accent">actually do them</span>.
            </h2>
            <p className="land-cta-sub">Start with a brain dump. Walk away with a plan.</p>
            <button className="land-btn-primary large" onClick={onGetStarted}>
              Get started — it's free
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="land-footer">
        <div className="land-container">
          <div className="land-footer-inner">
            <div className="land-footer-logo">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                <path d="M15 2a6.5 6.5 0 0 0-5.27 2.72A5.5 5.5 0 0 0 3 10c0 2.38 1.5 4.42 3.62 5.2C6.22 16.4 6 17.67 6 19v3h12v-3c0-1.33-.22-2.6-.62-3.8A5.5 5.5 0 0 0 21 10a5.5 5.5 0 0 0-3.5-5.13A6.5 6.5 0 0 0 15 2zM11 20v-6h2v6h-2z"/>
              </svg>
              <span>DailyStack</span>
            </div>
            <div className="land-footer-text">Built for ADHD brains. Powered by AI.</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
