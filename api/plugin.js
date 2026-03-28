import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const USER_DIR = path.join(__dirname, '..', 'user');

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
  } else if (phase === 'FILE_WRITE') {
    console.log(`${prefix} 📝 Writing file: ${data.file}`);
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

// Read all memory files and build context preamble
async function getMemoryPreamble() {
  const files = ['facts.md', 'patterns.md', 'metrics.md', 'preferences.md'];
  const contents = {};
  for (const file of files) {
    try {
      contents[file] = await fs.readFile(path.join(USER_DIR, file), 'utf-8');
    } catch {
      contents[file] = '(empty)';
    }
  }

  const filteredPatterns = contents['patterns.md']
    .split('\n')
    .filter(line => !line.includes('[LOW CONFIDENCE]'))
    .join('\n');

  return `## About This User
${contents['facts.md']}

## Their Behavioral Patterns
${filteredPatterns}

## Recent Performance
${contents['metrics.md']}

## Their Preferences
${contents['preferences.md']}

---
`;
}

// Call Claude via the Anthropic SDK — uses ANTHROPIC_API_KEY from env
async function callClaude(systemPrompt, userMessage, traceCtx = {}) {
  trace(traceCtx._endpoint || 'claude', 'CLAUDE_CALL', traceCtx);
  const t0 = performance.now();

  const response = await getClient().messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 2048,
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

  // Extract JSON from markdown code blocks if present
  const jsonMatch = resultText.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[1].trim());
    trace(traceCtx._endpoint || 'claude', 'CLAUDE_DONE', { ...traceCtx, result: parsed });
    return parsed;
  }

  // Fallback: find raw JSON object
  const rawJson = resultText.match(/(\{[\s\S]*\})/);
  if (rawJson) {
    const parsed = JSON.parse(rawJson[1].trim());
    trace(traceCtx._endpoint || 'claude', 'CLAUDE_DONE', { ...traceCtx, result: parsed });
    return parsed;
  }

  console.error('callClaude: Could not parse JSON from:', resultText);
  throw new Error('Could not parse JSON from response');
}

// Parse JSON body from request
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

// Send JSON response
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
          const memory = await getMemoryPreamble();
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
          const memory = await getMemoryPreamble();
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
          const memory = await getMemoryPreamble();
          const systemPrompt = `${memory}
You are the "Scheduler". Assign dates to individual subtasks — NOT parent tasks.
Current date: ${new Date().toISOString().split('T')[0]} (${new Date().toLocaleDateString('en-US', { weekday: 'long' })}).

CRITICAL: You MUST read and enforce the user's preferences from the memory context above. Specifically:
- Their stated work hours and work days (do NOT schedule outside these)
- Their max tasks per day limit
- Any scheduling preferences they've stated

Each task has subtasks that are the actual work items. Schedule each subtask individually.

Rules:
1. NEVER schedule on days the user says they don't work (check "About This User" section above).
2. NEVER exceed the user's stated max tasks per day. Check "Existing scheduled tasks" to count how many are already on each day.
3. If today is a non-work day, schedule for the next available work day.
4. Max 3-4 hours of total subtask work per day.
5. Subtask prerequisites must be scheduled before dependents.
6. Buffer before deadlines.
7. Mix easy and hard subtasks across days.
8. Spread subtasks of a large task across multiple days — do NOT pile them all on one day.
9. For urgent/fire tasks, schedule on the earliest available work day.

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
          console.log(`[TRACE] Reflect input: ${completedTasks?.length || 0} completed, ${skippedTasks?.length || 0} skipped`);
          const memory = await getMemoryPreamble();
          const systemPrompt = `${memory}
You are the "Reflector" — a silent agent that maintains the user's behavioral model.

Update metrics objectively. Propose pattern updates with confidence levels (LOW/MEDIUM/HIGH).
Never overwrite explicit user facts. Be conservative.

Return ONLY a JSON object:
{"metricsUpdate": "...full metrics.md content...", "patternUpdates": [{"pattern": "...", "action": "...", "reason": "..."}]}`;

          const userMsg = `Completed tasks:\n${JSON.stringify(completedTasks, null, 2)}\n\nSkipped/rescheduled tasks:\n${JSON.stringify(skippedTasks, null, 2)}`;
          const result = await callClaude(systemPrompt, userMsg, traceCtx);

          if (result.metricsUpdate) {
            trace('/api/ai/reflect', 'FILE_WRITE', { ...traceCtx, file: 'metrics.md' });
            await fs.writeFile(path.join(USER_DIR, 'metrics.md'), result.metricsUpdate, 'utf-8');
            console.log(`[TRACE] metrics.md updated:\n${result.metricsUpdate}`);
          } else {
            console.warn(`[TRACE] ⚠ Reflect returned NO metricsUpdate — metrics.md unchanged`);
          }

          if (result.patternUpdates?.length) {
            console.log(`[TRACE] Pattern updates: ${JSON.stringify(result.patternUpdates)}`);
            try {
              let patterns = await fs.readFile(path.join(USER_DIR, 'patterns.md'), 'utf-8');
              for (const pu of result.patternUpdates) {
                const entry = `- ${pu.pattern} [${(pu.action || 'ADD').toUpperCase()}] [${(pu.confidence || 'LOW').toUpperCase()} CONFIDENCE]`;
                if (pu.action === 'remove') {
                  patterns = patterns.split('\n').filter(l => !l.includes(pu.pattern)).join('\n');
                } else if (!patterns.includes(pu.pattern)) {
                  // Append to the end
                  patterns = patterns.trimEnd() + '\n' + entry + '\n';
                }
              }
              await fs.writeFile(path.join(USER_DIR, 'patterns.md'), patterns, 'utf-8');
              trace('/api/ai/reflect', 'FILE_WRITE', { ...traceCtx, file: 'patterns.md' });
              console.log(`[TRACE] patterns.md updated with ${result.patternUpdates.length} changes`);
            } catch (patErr) {
              console.error('[TRACE] Failed to update patterns.md:', patErr);
            }
          }

          trace('/api/ai/reflect', 'END', traceCtx);
          sendJson(res, result);
        } catch (err) {
          trace('/api/ai/reflect', 'ERROR', { ...traceCtx, error: err });
          sendJson(res, { error: err.message }, 500);
        }
      });

      // Memory CRUD
      // Mantra endpoint — daily focus mantra
      server.middlewares.use('/api/ai/mantra', async (req, res) => {
        if (req.method !== 'GET') return sendJson(res, { error: 'GET only' }, 405);
        const traceCtx = { _traceId: ++_traceId };
        trace('/api/ai/mantra', 'START', { ...traceCtx, input: {} });
        try {
          const memory = await getMemoryPreamble();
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

      server.middlewares.use('/api/memory', async (req, res) => {
        if (req.method === 'GET') {
          try {
            const files = ['facts.md', 'patterns.md', 'metrics.md', 'preferences.md'];
            const memory = {};
            for (const file of files) {
              try {
                memory[file.replace('.md', '')] = await fs.readFile(path.join(USER_DIR, file), 'utf-8');
              } catch {
                memory[file.replace('.md', '')] = '';
              }
            }
            sendJson(res, memory);
          } catch (err) {
            sendJson(res, { error: err.message }, 500);
          }
        } else if (req.method === 'PUT') {
          try {
            const body = await parseBody(req);
            for (const [key, content] of Object.entries(body)) {
              await fs.writeFile(path.join(USER_DIR, `${key}.md`), content, 'utf-8');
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
