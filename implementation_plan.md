# AI-Powered Smart Task System — Implementation Plan

> **Status**: Plan only — awaiting approval to build  
> **Stack**: Vite + Vanilla JS/CSS + Express + `@anthropic-ai/sdk`  
> **Auth**: SDK reads `ANTHROPIC_API_KEY` from `.env` (no UI for keys)

---

## Product Vision

A productivity app where users **dump raw thoughts** and AI handles the rest — expanding, structuring, scheduling, and surfacing only what matters *right now*. 

The design ethos is heavily inspired by **Apple's Human Interface Guidelines**: high clarity, deference to content, spatial depth (glassmorphism), and fluid, purposeful motion.

```mermaid
flowchart LR
    M[("📂 User Memory\nLayer\n4 MD files")] --> B
    A["🧠 Brain Dump\n(raw text)"] --> B["🤖 AI Clarifier\n(asks questions)"]
    B --> C["⚙️ AI Expander\n(tasks + subtasks\n+ time estimates)"]
    C --> D["📅 AI Scheduler\n(smart deadlines\n+ prerequisites)"]
    D --> E["✅ Daily View\n(today only)"]
    E -->|"task done / missed"| D
    E -->|"silent, after session"| R["🔮 Reflector Agent\n(updates memory)"]
    R --> M
```

**User never manages scheduling, prerequisites, or task breakdown.** They dump → AI does the thinking → they see today's checklist.

---

## 🎨 UX & Design Philosophy (Apple-Inspired Minimalism)

To achieve a "wow" factor, the UI will adhere to these core principles:

### Core Screens Overview (Desktop)
````carousel
![Warm Desktop Daily View](/Users/abhishek/.gemini/antigravity/brain/9e06bb3c-3005-4832-b575-5f751247bdd6/desktop_daily_view_warm_1774665866223.png)
<!-- slide -->
![Warm Desktop Brain Dump Modal](/Users/abhishek/.gemini/antigravity/brain/9e06bb3c-3005-4832-b575-5f751247bdd6/desktop_brain_dump_warm_1774665878770.png)
<!-- slide -->
![Warm Desktop Focus Timer](/Users/abhishek/.gemini/antigravity/brain/9e06bb3c-3005-4832-b575-5f751247bdd6/desktop_focus_timer_warm_1774665892338.png)
````

### 1. Spatial UI & Depth (Glassmorphism)
- Replace flat, solid backgrounds with subtle, frosted "glass" cards (`backdrop-filter: blur(16px)` + semi-transparent overlays).
- The background of the app will feature a warm, ambient, fluid mesh gradient (e.g., shades of burnt orange, peach, and soft amber — a sunrise aesthetic). The glass cards float on top, giving the app physical depth.

### 2. Clarity & Typography
- **Typeface**: Use `Inter` (as a perfect stand-in for Apple's San Francisco).
- Focus heavily on visual hierarchy: giant, soft headings for greetings, while subtext and metadata (time estimates) are subdued (low-opacity gray).
- Extreme whitespace. Allow the tasks to breathe. No harsh separator lines; use spacing to indicate groupings.

### 3. Fluid, Purposeful Motion
- Zero instant state changes. Everything transitions smoothly (300ms `ease-in-out`).
- Opening the "Brain Dump" modal shouldn't just pop in; it should blur the background and scale up from the origin button seamlessly.
- **Task completion**: Tapping a checkbox triggers a satisfying micro-animation (a subtle haptic-like bounce, followed by the text gently crossing out and fading away).

### 4. Zero-Friction Frictionles Navigation
- The "Daily View" is the *only* necessary screen. Everything else (Brain Dump, Focus Timer) is a modal overlay. 
- The user is never taken "away" from their home base.

---

## Core User Flow

### Flow 1: The Dump
```
User taps the floating (+) "Dump" orb. It blooms into a full-screen blurred modal.
→ User types raw thoughts freely.
→ AI reads dump, asks 2-3 smart clarifying "chat bubbles" that pop in smoothly.
→ User answers (or taps 'Skip').
→ Modal seamlessly collapses. The newly structured tasks elegantly slide into the Daily View.
```

### Flow 2: The Daily View
```
User sees ONLY today's tasks, sorted by AI-assigned priority.
→ High-priority tasks are visually distinct (perhaps a subtle, slow glowing border).
→ Tapping a task gently expands it accordion-style to reveal subtasks.
→ User checks off tasks → Progress ring fills smoothly → Celebration micro-animation.
```

---

## 🧠 User Memory Layer

The agent builds a **persistent model of the user** over time. Instead of treating every session as a blank slate, every AI call is enriched with deep context about *who this person is, how they work, and what's been happening*.

All memory lives in **4 flat markdown files** on the server (readable/editable by the user, injectable verbatim into Claude's system prompt).

### Why Markdown Files?
- **Human-readable** — users can open and edit their own profile directly
- **Git-friendly** — version history of how the user model evolved
- **Zero overhead** — no vector DB, no embeddings, just string injection into the prompt
- **Transparent** — no black box; the user sees exactly what the AI knows about them

---

### The 4 Memory Files

#### 📄 `user/facts.md` — Ground Truth (Never auto-overwritten)
Things the user *explicitly stated*. The AI treats these as absolute fact.
```markdown
# User Facts
<!-- Updated: 2026-03-27 | Source: user-stated -->

- Name: Abhishek
- Timezone: America/Los_Angeles
- Work hours: 9am–6pm, Monday–Friday
- Does NOT work weekends
- Current projects: [Project Alpha, Hackathon demo]
- Tools used daily: Figma, VS Code, Slack
```

#### 📄 `user/patterns.md` — Observed Behavioral Patterns (AI-inferred, confidence-scored)
Things the AI *observed* from task completions, skips, dump timing, and rescheduling history.
```markdown
# Behavioral Patterns
<!-- Auto-updated by Reflector Agent after each session -->

## Productivity Rhythms
- [HIGH CONFIDENCE] Most productive: 9am–12pm (tasks completed 78% more in morning slots)
- [HIGH CONFIDENCE] Energy dip: 2pm–3pm (frequently skips or postpones tasks in this window)
- [MEDIUM CONFIDENCE] Creative tasks perform better on Tuesday/Wednesday
- [LOW CONFIDENCE] Avoids starting tasks >2 hours long in afternoon

## Task Behavior
- [HIGH CONFIDENCE] Tends to underestimate task duration by ~30%
- [HIGH CONFIDENCE] Completes errands in 1 batch rather than spread across days
- [MEDIUM CONFIDENCE] High-priority tasks are almost always done first, regardless of schedule
- [LOW CONFIDENCE] Writing tasks are often deferred — possible avoidance behavior

## Dump Patterns
- [HIGH CONFIDENCE] Dumps most frequently on Sunday evenings (week prep)
- [MEDIUM CONFIDENCE] Dumps also happen mid-day Wednesday (week course-correction)
- [LOW CONFIDENCE] Dump length correlates with stress level
```

#### 📄 `user/metrics.md` — Stats & Historical Performance
Objective measurements tracked over time. Never inferred, always calculated.
```markdown
# Performance Metrics
<!-- Auto-updated daily by Reflector Agent -->

## This Week (Mar 24–28, 2026)
- Tasks completed: 18 / 23 (78%)
- Total focus time: 4h 20m
- Average tasks per day: 4.6
- Longest streak: 3 days
- Most productive day: Tuesday (8 tasks done)

## All-Time
- Total dumps: 31
- Total tasks generated: 284
- Total tasks completed: 219 (77%)
- Avg task size (AI estimate accuracy): ±28% (user typically faster)
- Most common task tag: `work` (52%), `personal` (28%), `errands` (20%)

## Missed Task Analysis
- Tasks missed most often: `Low` priority (42% completion rate)
- Tasks missed least often: `High` priority (96% completion rate)
- Most common reschedule reason: "Ran out of time in afternoon"
```

#### 📄 `user/preferences.md` — Learned Preferences (Mix of stated + inferred)
How the user *likes* their experience. Used to personalize AI responses and scheduling.
```markdown
# User Preferences
<!-- Last reviewed: 2026-03-27 -->

## Scheduling Preferences
- Max tasks per day: 6 (stated)
- Preferred daily focus time: ~3 hours (inferred from history)
- Buffer time between tasks: 10 min minimum (inferred — user often needs wind-down)
- Never schedule anything before 9am or after 7pm

## Dump Preferences
- Default spiciness: 2 (balanced)
- Prefers short clarification (1-2 questions max)
- Likes direct, action-oriented task titles (not vague like "deal with X")

## Communication Style
- Prefers AI responses to be concise, not verbose
- Responds well to encouragement after completing hard tasks
- Does NOT want reminders for low-priority tasks
```

---

### The Reflector Agent (Silent Background Process)

After every session — when the user checks off tasks, closes the app, or finishes a dump — a **silent Reflector agent** runs in the background. It never interrupts the user. It:

1. Reviews what tasks were completed, skipped, or rescheduled
2. Compares predictions vs actual (did AI time estimates match reality?)
3. Updates `metrics.md` with objective data
4. Proposes pattern updates to `patterns.md` with confidence adjustments
5. Only promotes a LOW confidence pattern to MEDIUM after 5+ consistent data points
6. Only promotes MEDIUM to HIGH after 10+ consistent data points

```text
# Reflector System Prompt

You are the "Reflector" — a silent background agent that maintains the user's behavioral model.
You will be given:
1. Today's completed tasks (with actual time vs estimated time)
2. Today's skipped/rescheduled tasks (with reason if available)
3. The current patterns.md and metrics.md files
4. The time of day tasks were completed

Your job:
- Update metrics objectively (never infer — only count and calculate)
- Propose pattern updates: identify new patterns or strengthen/weaken existing ones
- Assign confidence: LOW (1-4 data points), MEDIUM (5-9), HIGH (10+)
- Separate INFERRED patterns from EXPLICIT user statements — never overwrite explicit facts
- Be conservative: a pattern is only real if it's consistent across multiple sessions
- Write in the same markdown format as the existing file

Return JSON:
{
  "metricsUpdate": "... full updated metrics.md content ...",
  "patternUpdates": [
    { "pattern": "Most productive 9am-12pm", "action": "increase_confidence", "reason": "Completed 5/5 high-priority tasks before noon today" }
  ]
}
```

---

### How Memory Is Injected Into Every AI Call

Every prompt sent to Claude gets a **Memory Preamble** prepended automatically by the server:

```text
## About This User
[contents of facts.md]

## Their Behavioral Patterns
[contents of patterns.md — HIGH and MEDIUM confidence only]

## Recent Performance
[last 7 days from metrics.md]

## Their Preferences
[contents of preferences.md]

---
[actual task-specific prompt below]
```

> **Note**: Only HIGH and MEDIUM confidence patterns are injected to avoid polluting the prompt with uncertain inferences. LOW confidence patterns are tracked but not acted upon until promoted.

---

### User-Controllable Memory Panel

In the Settings screen, users can open their **Memory Panel** — a simple view of all 4 files with the ability to:
- **Read** what the AI believes about them
- **Delete** any specific fact or pattern
- **Correct** inferred facts (which moves them to `facts.md` as explicit)
- **Reset** all memory (nuclear option)

This builds trust — the user is never at the mercy of a black box.

---

## 🤖 Advanced AI Engine — System Prompts

To make the AI feel truly "smart" and reliable, the prompts must output strict, predictable JSON while reasoning deeply.

### 1. The Clarifier Prompt (`/api/ai/clarify`)
```text
You are the "Clarifier" in a smart task ecosystem designed for users who struggle with executive dysfunction.
The user will provide a chaotic "brain dump" of thoughts, worries, and eventual tasks.

Your job: Identify missing critical context needed to schedule and scope these tasks.
ONLY ask questions if absolutely necessary. Ask a maximum of 3 questions.
Areas to clarify:
- Deadlines: Did they mention "Monday" but not specify which one?
- Scope: Is "clean room" a 10-minute tidy or a 2-hour deep clean?
- Dependencies: Do they need to buy something before they can do the task?

Output strict JSON in this format:
{
  "questions": [
    "You mentioned a meeting on Monday. Is that this upcoming Monday?",
    "For the kitchen cleaning, are we doing a quick 15-min wipe down, or a deep clean?"
  ]
}
If the dump is clear enough to generate tasks, return an empty array for "questions".
```

### 2. The Expander Prompt (`/api/ai/expand`)
```text
You are the "Expander". You take a raw brain dump (and the user's answers to clarifying questions) and convert them into an actionable, granular task tree.
The user's requested "spiciness" level (1-3) determines how granular the subtasks should be. 1 = basic steps, 3 = micro-steps.

Rules:
1. Break large tasks into a parent task with 2-5 actionable subtasks.
2. Estimate time (in minutes) for each subtask. Be realistic.
3. Identify implicit prerequisites. (e.g., You must "Buy groceries" before you can "Meal prep").
4. Assign a Priority (high, medium, low) based on tone and deadlines.

Output strict JSON in this format:
{
  "tasks": [
    {
      "title": "Clear out the apartment",
      "priority": "high",
      "estimatedTotalMinutes": 45,
      "prerequisites": [], // list of titles of implicit pre-reqs included in this output
      "subtasks": [
        { "title": "Grab trash bag from kitchen", "estimatedMinutes": 2 },
        { "title": "Throw away obvious garbage in living room", "estimatedMinutes": 10 },
        ...
      ]
    }
  ]
}
```

### 3. The Scheduler Prompt (`/api/ai/schedule`)
```text
You are the "Scheduler". You manage the user's daily workload.
You will be given:
1. A list of unscheduled tasks.
2. The current date and time.
3. Tasks already scheduled for the next 7 days.

Your goal is to assign a "scheduledDate" (YYYY-MM-DD) to all unscheduled tasks.
Rules:
1. PROTECT THE USER. Do not schedule more than 3-4 hours of total work per day.
2. Respect prerequisites: A prerequisite task MUST be scheduled on or before the task that depends on it.
3. Respect deadlines: If a task must be done by Friday, schedule it for Wednesday or Thursday.
4. Distribute the cognitive load. Mix "easy" low-minute tasks with "hard" high-minute tasks on a given day.

Output strict JSON:
{
  "scheduledTasks": [
    { "taskId": "...", "scheduledDate": "2026-03-28" }
  ]
}
```

---

## Architecture

| Layer | Technology | Why |
|---|---|---|
| **Frontend** | Vite + Vanilla JS + CSS | Unrestricted control over glassmorphic shaders, CSS transitions, and SVG logic. No framework bloat. |
| **Backend** | Express.js | Thin proxy to authenticate Claude API calls securely. Hosts user memory files. |
| **AI** | `@anthropic-ai/sdk` | Claude Sonnet — best JSON-following capabilities and fast reasoning for task expansion + scheduling. |
| **Task Storage** | localStorage (JSON) | Instant, offline-first feel for the demo. |
| **User Memory** | Markdown files on server (`/user/*.md`) | Human-readable, injectable into Claude context, zero infrastructure overhead. |

---

## Detailed Data Model

```javascript
// Task Object
{
  id: "uuid",
  title: "Prepare presentation",
  priority: "high", // high | medium | low
  status: "pending", // pending | done
  estimatedMinutes: 60,
  scheduledDate: "2026-03-28", // managed by AI
  deadlineDate: "2026-03-30", // parsed by AI
  prerequisites: ["uuid-of-research-task"],
  subtasks: [
    { id: "sub-1", title: "Create slide deck", status: "pending", estimatedMinutes: 30 },
  ],
  createdAt: "2026-03-27T19:30:00Z"
}
```

---

## File Structure

```
hack2/
├── .env                          # ANTHROPIC_API_KEY
├── package.json
├── vite.config.js                # Dev server proxy → Express
├── server.js                     # Express: AI routes + memory file R/W
├── user/                         # 🧠 User Memory Layer (markdown files)
│   ├── facts.md                  # Explicit user-stated facts
│   ├── patterns.md               # AI-inferred behavioral patterns (confidence-scored)
│   ├── metrics.md                # Objective performance stats
│   └── preferences.md            # Scheduling & UX preferences
├── index.html
└── src/
    ├── main.js
    ├── styles/
    │   ├── index.css             # Design system, mesh gradient, glassmorphism vars
    │   └── components.css
    ├── components/
    │   ├── daily-view.js         # Home screen
    │   ├── dump-modal.js         # Brain dump + AI clarification chat
    │   ├── task-card.js          # Expandable task with subtasks
    │   ├── focus-timer.js        # Pomodoro mode
    │   ├── flow-mode.js          # Sequential task playlist (Brili-inspired)
    │   ├── progress-ring.js      # SVG circular progress
    │   ├── memory-panel.js       # User-controllable memory viewer
    │   ├── settings.js
    │   └── celebrations.js
    ├── store/
    │   └── task-store.js         # localStorage CRUD
    └── ai/
        ├── prompts.js            # All system prompts (with memory preamble injection)
        └── engine.js             # Fetch wrappers for /api/ai/*
```

---

## Build Execution Plan

### Phase 1: Foundation & Design System
- Scaffold Vite + Express + `@anthropic-ai/sdk`.
- Setup `index.css` with ambient mesh gradient, glassmorphism CSS variables, fluid typography (Inter).
- Initialize the 4 `user/*.md` memory files with sane defaults.

### Phase 2: User Memory Layer + AI Engine
- Build the memory file reader/writer on the Express server.
- Build the memory preamble injector (`prompts.js`).
- Setup all AI routes (`/api/ai/clarify`, `/api/ai/expand`, `/api/ai/schedule`, `/api/ai/reflect`).
- Test each with curl to confirm JSON output quality.

### Phase 3: Core Loop — Dump → Daily View
- Build the Brain Dump modal (textarea → clarification chat bubbles → task review).
- Build the Daily View (glass cards, priority grouping, progress ring).
- Wire the full loop end-to-end.

### Phase 4: Reflector Agent
- Build the silent background `/api/ai/reflect` call triggered after task completions.
- Implement the markdown updater that edits `patterns.md` and `metrics.md`.
- Test that patterns evolve correctly over multiple simulated sessions.

### Phase 5: Focus Timer & Flow Mode
- Build the full-screen Focus Timer with circular countdown.
- Build the Flow Mode sequential task runner.

### Phase 6: Memory Panel + Polish
- Build the Memory Panel UI (view/edit/delete facts and patterns).
- Add celebrations (confetti, streak display).
- Final micro-animation polish.

---

> [!IMPORTANT]
> **Ready to build?** The plan now covers: Apple-inspired UX, full AI engine with system prompts, and the User Memory Layer (4 markdown files + Reflector Agent). Approve to start Phase 1.
