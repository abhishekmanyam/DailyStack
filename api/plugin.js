import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { loadEnv } from 'vite';

// loadEnv reads .env files for the server-side plugin context
const _env = loadEnv('development', process.cwd(), '');
const SUPABASE_URL = _env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = _env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

// Simple tracing utility
let _traceId = 0;
function trace(endpoint, phase, data = {}) {
  const id = data._traceId || ++_traceId;
  const ts = new Date().toISOString().slice(11, 23);
  const prefix = `[TRACE ${ts}] [#${id}] ${endpoint}`;
  if (phase === 'START') {
    console.log(`${prefix} ▶ START`, JSON.stringify(data.input || {}).slice(0, 200));
    data._startTime = performance.now();
  } else if (phase === 'CLAUDE_CALL') {
    console.log(`${prefix} ⟳ Calling Claude...`);
  } else if (phase === 'CLAUDE_DONE') {
    const elapsed = data._startTime ? `${(performance.now() - data._startTime).toFixed(0)}ms` : '?';
    console.log(`${prefix} ✓ Claude responded (${elapsed})`, JSON.stringify(data.result || {}).slice(0, 300));
  } else if (phase === 'END') {
    const elapsed = data._startTime ? `${(performance.now() - data._startTime).toFixed(0)}ms` : '?';
    console.log(`${prefix} ◀ END (${elapsed})`);
  } else if (phase === 'ERROR') {
    console.error(`${prefix} ✗ ERROR:`, data.error?.message || data.error);
  } else if (phase === 'DB_WRITE') {
    console.log(`${prefix} 📝 DB write: ${data.table}`);
  }
  return id;
}

let _client;
function getClient() {
  if (!_client) {
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _client;
}

// Create a Supabase client with the user's auth token for RLS
function getSupabase(accessToken) {
  if (accessToken) {
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });
  }
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// Extract auth token from request
function getToken(req) {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) return auth.slice(7);
  return null;
}

// Build memory preamble from Supabase user_profiles and user_memory
async function getMemoryPreamble(token) {
  const sb = getSupabase(token);

  // Get user
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return '(no user context)\n---\n';

  // Get profile
  const { data: profile } = await sb.from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // Get memory sections
  const { data: memoryRows } = await sb.from('user_memory')
    .select('*')
    .eq('user_id', user.id);

  const patterns = memoryRows?.find(m => m.section === 'patterns')?.content || '(no patterns yet)';
  const metrics = memoryRows?.find(m => m.section === 'metrics')?.content || '(no metrics yet)';

  // Build facts from profile
  const facts = profile ? `# User Facts
- Name: ${profile.name || 'Unknown'}
- Timezone: ${profile.timezone || 'UTC'}
- Work hours: ${profile.work_hours_start || '09:00'}-${profile.work_hours_end || '18:00'}, ${(profile.work_days || ['Mon','Tue','Wed','Thu','Fri']).join(', ')}
- Does NOT work on: ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].filter(d => !(profile.work_days || []).includes(d)).join(', ') || 'none'}` : '(no profile)';

  // Build preferences from profile
  const prefs = profile ? `# User Preferences
## Scheduling Preferences
- Max tasks per day: ${profile.max_tasks_per_day || 6}
- Never schedule anything before ${profile.schedule_earliest || '09:00'} or after ${profile.schedule_latest || '19:00'}

## Dump Preferences
- Clarification style: ${profile.clarification_style || 'short'}
- Task title style: ${profile.task_title_style || 'direct'}

## Communication Style
- AI verbosity: ${profile.ai_verbosity || 'concise'}` : '(no preferences)';

  const filteredPatterns = patterns
    .split('\n')
    .filter(line => !line.includes('[LOW CONFIDENCE]'))
    .join('\n');

  return `## About This User
${facts}

## Their Behavioral Patterns
${filteredPatterns}

## Recent Performance
${metrics}

## Their Preferences
${prefs}

---
`;
}

// Call Claude via the Anthropic SDK
async function callClaude(systemPrompt, userMessage, traceCtx = {}) {
  trace(traceCtx._endpoint || 'claude', 'CLAUDE_CALL', traceCtx);
  const t0 = performance.now();

  const response = await getClient().messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  const resultText = response.content
    .filter(b => b.type === 'text')
    .map(b => b.text)
    .join('');

  console.log(`[TRACE] Claude usage: input_tokens=${response.usage?.input_tokens} output_tokens=${response.usage?.output_tokens} latency=${(performance.now() - t0).toFixed(0)}ms`);

  if (!resultText) {
    throw new Error('Empty response from Claude');
  }

  const jsonMatch = resultText.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[1].trim());
    trace(traceCtx._endpoint || 'claude', 'CLAUDE_DONE', { ...traceCtx, result: parsed });
    return parsed;
  }

  const rawJson = resultText.match(/(\{[\s\S]*\})/);
  if (rawJson) {
    const parsed = JSON.parse(rawJson[1].trim());
    trace(traceCtx._endpoint || 'claude', 'CLAUDE_DONE', { ...traceCtx, result: parsed });
    return parsed;
  }

  console.error('callClaude: Could not parse JSON from:', resultText);
  throw new Error('Could not parse JSON from response');
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { resolve(JSON.parse(body)); }
      catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, data, status = 200) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

export function createApiPlugin() {
  return {
    name: 'api-routes',
    configureServer(server) {
      // AI Clarify
      server.middlewares.use('/api/ai/clarify', async (req, res) => {
        if (req.method !== 'POST') return sendJson(res, { error: 'POST only' }, 405);
        const traceCtx = { _endpoint: '/api/ai/clarify', _startTime: performance.now() };
        traceCtx._traceId = trace('/api/ai/clarify', 'START', { ...traceCtx, input: { dump: '(brain dump)' } });
        try {
          const { dump } = await parseBody(req);
          const token = getToken(req);
          const memory = await getMemoryPreamble(token);
          const systemPrompt = `${memory}
You are the "Clarifier" in a smart task system for users who struggle with executive dysfunction.
The user provides a chaotic brain dump of thoughts, worries, and tasks.

Your job: Ask 1-3 smart clarifying questions to fill in missing context before tasks get created.
Think about what YOU would need to know to break this into concrete, actionable steps.

Areas to probe:
- Scope: "File taxes" — are they doing it themselves or hiring someone? Do they have documents ready?
- Deadlines: Are dates firm or flexible? Is there a specific appointment?
- Dependencies: Do they need something first? Info from someone? An account?
- Experience: Have they done this before, or do they need guidance on the process?

ONLY return empty questions if the dump is extremely specific and actionable (e.g., "Buy milk from Trader Joe's tomorrow").
For vague or complex tasks, ALWAYS ask questions.

Return ONLY a JSON object: {"questions": ["...", "..."]}
If truly no questions needed: {"questions": []}`;

          const result = await callClaude(systemPrompt, dump, traceCtx);
          trace('/api/ai/clarify', 'END', traceCtx);
          sendJson(res, result);
        } catch (err) {
          trace('/api/ai/clarify', 'ERROR', { ...traceCtx, error: err });
          sendJson(res, { error: err.message }, 500);
        }
      });

      // AI Expand
      server.middlewares.use('/api/ai/expand', async (req, res) => {
        if (req.method !== 'POST') return sendJson(res, { error: 'POST only' }, 405);
        const traceCtx = { _endpoint: '/api/ai/expand', _startTime: performance.now() };
        traceCtx._traceId = trace('/api/ai/expand', 'START', { ...traceCtx, input: { dump: '(brain dump)' } });
        try {
          const { dump, answers, priorityOverride = null } = await parseBody(req);
          const token = getToken(req);
          const memory = await getMemoryPreamble(token);
          const priorityInstruction = priorityOverride
            ? `The user has manually set priority to "${priorityOverride}" — use this for ALL tasks.`
            : `Assign priority to each parent task using exactly one of these four values:
   - "fire" — has a hard deadline in the next 1-2 days, or is blocking other things
   - "urgent" — important and needs doing this week, moderate time pressure
   - "frog" — the hardest, most dreaded, most avoided task — should be done first thing (max 1 per dump)
   - "soon" — low urgency, can wait, nice to have
   Default to "urgent" when unsure.`;
          const systemPrompt = `${memory}
You are the "Expander". Convert a brain dump into an actionable task tree.
Today: ${new Date().toISOString().split('T')[0]}.

Rules:
1. Break large tasks into a parent with 2-5 subtasks. Each subtask is independently schedulable.
2. Estimate time in minutes realistically per subtask. Keep each subtask under 60 minutes — if longer, break it down further.
3. Identify prerequisites between subtasks (use subtask index, e.g. "subtask-0" means the first subtask must be done first).
4. ${priorityInstruction}
5. Always produce at least one task.
6. The parent task is a container — subtasks are the actual work items the user will see on their daily view.
7. Add a brief "description" (1-2 sentences) to each parent task summarizing what it's really about.
8. Auto-generate 1-3 short tags per task (e.g. "work", "health", "finance", "admin", "creative", "learning", "personal"). Tags should be lowercase single words.

Return ONLY a JSON object:
{"tasks": [{"title": "...", "priority": "fire", "description": "...", "tags": ["work", "admin"], "estimatedTotalMinutes": 45, "prerequisites": [], "subtasks": [{"title": "...", "estimatedMinutes": 10, "prerequisiteSubtasks": []}]}]}`;

          const userMsg = answers
            ? `Brain dump:\n${dump}\n\nClarification answers:\n${JSON.stringify(answers)}`
            : `Brain dump:\n${dump}`;

          const result = await callClaude(systemPrompt, userMsg, traceCtx);
          trace('/api/ai/expand', 'END', traceCtx);
          sendJson(res, result);
        } catch (err) {
          trace('/api/ai/expand', 'ERROR', { ...traceCtx, error: err });
          sendJson(res, { error: err.message }, 500);
        }
      });

      // AI Schedule
      server.middlewares.use('/api/ai/schedule', async (req, res) => {
        if (req.method !== 'POST') return sendJson(res, { error: 'POST only' }, 405);
        const traceCtx = { _endpoint: '/api/ai/schedule', _startTime: performance.now() };
        traceCtx._traceId = trace('/api/ai/schedule', 'START', { ...traceCtx, input: { taskCount: '(parsing...)' } });
        try {
          const { tasks, existingTasks = [] } = await parseBody(req);
          const token = getToken(req);
          const memory = await getMemoryPreamble(token);
          const systemPrompt = `${memory}
You are the "Scheduler". Assign dates to individual subtasks — NOT parent tasks.
Current date: ${new Date().toISOString().split('T')[0]} (${new Date().toLocaleDateString('en-US', { weekday: 'long' })}).

CRITICAL: You MUST read and enforce the user's preferences from the memory context above. Specifically:
- Their stated work hours and work days (do NOT schedule outside these)
- Their max tasks per day limit
- Any scheduling preferences they've stated

Each task has subtasks that are the actual work items. Schedule each subtask individually.

Rules:
1. Check each task's "tags" array to determine if it's a WORK task or a PERSONAL task.
   - PERSONAL tags: "personal", "home", "chores", "errands", "health", "fitness", "shopping", "family", "cooking", "cleaning"
   - WORK tags: "work", "admin", "code", "meeting", "backend", "frontend", "design", "marketing", "email" (and anything clearly professional)
   - If unsure, treat as WORK.
2. WORK tasks: ONLY schedule on the user's stated work days and within work hours. NEVER on weekends.
3. PERSONAL tasks: CAN be scheduled on weekends AND on weekday evenings (after work hours). Prefer weekends and evenings to keep work days focused.
4. NEVER exceed the user's stated max tasks per day. Check "Existing scheduled tasks" to count how many are already on each day.
5. Max 3-4 hours of total subtask work per day (across both work and personal).
6. Subtask prerequisites must be scheduled before dependents.
7. Buffer before deadlines.
8. Mix easy and hard subtasks across days.
9. Spread subtasks of a large task across multiple days — do NOT pile them all on one day.
10. For urgent/fire tasks, schedule on the earliest available day (work day for work tasks, any day for personal).

Return ONLY a JSON object: {"scheduledTasks": [{"taskId": "parent-task-id", "subtaskId": "subtask-id", "scheduledDate": "YYYY-MM-DD"}]}
For tasks with NO subtasks, omit subtaskId: {"scheduledTasks": [{"taskId": "...", "scheduledDate": "YYYY-MM-DD"}]}`;

          const userMsg = `Unscheduled tasks:\n${JSON.stringify(tasks, null, 2)}\n\nExisting scheduled tasks:\n${JSON.stringify(existingTasks, null, 2)}`;
          const result = await callClaude(systemPrompt, userMsg, traceCtx);
          trace('/api/ai/schedule', 'END', traceCtx);
          sendJson(res, result);
        } catch (err) {
          trace('/api/ai/schedule', 'ERROR', { ...traceCtx, error: err });
          sendJson(res, { error: err.message }, 500);
        }
      });

      // AI Reflect
      server.middlewares.use('/api/ai/reflect', async (req, res) => {
        if (req.method !== 'POST') return sendJson(res, { error: 'POST only' }, 405);
        const traceCtx = { _endpoint: '/api/ai/reflect', _startTime: performance.now() };
        traceCtx._traceId = trace('/api/ai/reflect', 'START', { ...traceCtx, input: { type: 'reflect' } });
        try {
          const { completedTasks, skippedTasks } = await parseBody(req);
          const token = getToken(req);
          console.log(`[TRACE] Reflect input: ${completedTasks?.length || 0} completed, ${skippedTasks?.length || 0} skipped`);
          const memory = await getMemoryPreamble(token);
          const systemPrompt = `${memory}
You are the "Reflector" — a silent agent that maintains the user's behavioral model.

Update metrics objectively. Propose pattern updates with confidence levels (LOW/MEDIUM/HIGH).
Never overwrite explicit user facts. Be conservative.

Return ONLY a JSON object:
{"metricsUpdate": "...full metrics content...", "patternUpdates": [{"pattern": "...", "action": "...", "confidence": "MEDIUM", "reason": "..."}]}`;

          const userMsg = `Completed tasks:\n${JSON.stringify(completedTasks, null, 2)}\n\nSkipped/rescheduled tasks:\n${JSON.stringify(skippedTasks, null, 2)}`;
          const result = await callClaude(systemPrompt, userMsg, traceCtx);

          const sb = getSupabase(token);
          const { data: { user } } = await sb.auth.getUser();

          if (user && result.metricsUpdate) {
            await sb.from('user_memory').upsert({
              user_id: user.id,
              section: 'metrics',
              content: result.metricsUpdate,
              updated_at: new Date().toISOString(),
            }, { onConflict: 'user_id,section' });
            trace('/api/ai/reflect', 'DB_WRITE', { ...traceCtx, table: 'user_memory(metrics)' });
          }

          if (user && result.patternUpdates?.length) {
            console.log(`[TRACE] Pattern updates: ${JSON.stringify(result.patternUpdates)}`);
            const { data: existing } = await sb.from('user_memory')
              .select('content')
              .eq('user_id', user.id)
              .eq('section', 'patterns')
              .single();

            let patterns = existing?.content || '# Behavioral Patterns\n';
            for (const pu of result.patternUpdates) {
              const entry = `- ${pu.pattern} [${(pu.action || 'ADD').toUpperCase()}] [${(pu.confidence || 'LOW').toUpperCase()} CONFIDENCE]`;
              if (pu.action === 'remove') {
                patterns = patterns.split('\n').filter(l => !l.includes(pu.pattern)).join('\n');
              } else if (!patterns.includes(pu.pattern)) {
                patterns = patterns.trimEnd() + '\n' + entry + '\n';
              }
            }

            await sb.from('user_memory').upsert({
              user_id: user.id,
              section: 'patterns',
              content: patterns,
              updated_at: new Date().toISOString(),
            }, { onConflict: 'user_id,section' });
            trace('/api/ai/reflect', 'DB_WRITE', { ...traceCtx, table: 'user_memory(patterns)' });
          }

          trace('/api/ai/reflect', 'END', traceCtx);
          sendJson(res, result);
        } catch (err) {
          trace('/api/ai/reflect', 'ERROR', { ...traceCtx, error: err });
          sendJson(res, { error: err.message }, 500);
        }
      });

      // Mantra endpoint
      server.middlewares.use('/api/ai/mantra', async (req, res) => {
        if (req.method !== 'GET') return sendJson(res, { error: 'GET only' }, 405);
        const traceCtx = { _traceId: ++_traceId };
        trace('/api/ai/mantra', 'START', { ...traceCtx, input: {} });
        try {
          const token = getToken(req);
          const memory = await getMemoryPreamble(token);
          const systemPrompt = `${memory}
Generate a single short, personalized focus mantra for this person today.
1-2 sentences max. Grounded, not fluffy. Should feel like advice from a wise senior colleague who understands procrastination and ADHD.
Return ONLY: {"mantra": "..."}`;

          trace('/api/ai/mantra', 'CLAUDE_CALL', traceCtx);
          const msg = await getClient().messages.create({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 150,
            system: systemPrompt,
            messages: [{ role: 'user', content: 'Give me my focus mantra for today.' }],
          });
          const text = msg.content[0].text;
          const result = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] || '{"mantra":"Focus on one thing at a time."}');
          trace('/api/ai/mantra', 'CLAUDE_DONE', { ...traceCtx, result });
          trace('/api/ai/mantra', 'END', traceCtx);
          sendJson(res, result);
        } catch (err) {
          trace('/api/ai/mantra', 'ERROR', { ...traceCtx, error: err });
          sendJson(res, { error: err.message }, 500);
        }
      });

      // Memory CRUD
      server.middlewares.use('/api/memory', async (req, res) => {
        const token = getToken(req);
        const sb = getSupabase(token);
        const { data: { user } } = await sb.auth.getUser();
        if (!user) return sendJson(res, { error: 'Unauthorized' }, 401);

        if (req.method === 'GET') {
          try {
            const { data: profile } = await sb.from('user_profiles')
              .select('*').eq('id', user.id).single();
            const { data: memoryRows } = await sb.from('user_memory')
              .select('*').eq('user_id', user.id);

            const patterns = memoryRows?.find(m => m.section === 'patterns')?.content || '';
            const metrics = memoryRows?.find(m => m.section === 'metrics')?.content || '';

            // Build facts/preferences from profile for backward compat
            const facts = profile ? `# User Facts\n- Name: ${profile.name}\n- Timezone: ${profile.timezone}\n- Work hours: ${profile.work_hours_start}-${profile.work_hours_end}, ${profile.work_days?.join(', ')}` : '';
            const preferences = profile ? `# User Preferences\n- Max tasks per day: ${profile.max_tasks_per_day}\n- Schedule window: ${profile.schedule_earliest}-${profile.schedule_latest}\n- Clarification: ${profile.clarification_style}\n- Task titles: ${profile.task_title_style}\n- AI tone: ${profile.ai_verbosity}` : '';

            sendJson(res, { facts, patterns, metrics, preferences });
          } catch (err) {
            sendJson(res, { error: err.message }, 500);
          }
        } else if (req.method === 'PUT') {
          try {
            const body = await parseBody(req);
            if (body.patterns !== undefined) {
              await sb.from('user_memory').upsert({
                user_id: user.id, section: 'patterns', content: body.patterns,
                updated_at: new Date().toISOString(),
              }, { onConflict: 'user_id,section' });
            }
            if (body.metrics !== undefined) {
              await sb.from('user_memory').upsert({
                user_id: user.id, section: 'metrics', content: body.metrics,
                updated_at: new Date().toISOString(),
              }, { onConflict: 'user_id,section' });
            }
            sendJson(res, { ok: true });
          } catch (err) {
            sendJson(res, { error: err.message }, 500);
          }
        } else {
          sendJson(res, { error: 'GET or PUT only' }, 405);
        }
      });
    },
  };
}
