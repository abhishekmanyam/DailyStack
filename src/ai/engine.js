// Client-side fetch wrappers for AI API routes — with tracing
import supabase from '../lib/supabase.js';

let _callId = 0;
function traceLog(endpoint, phase, data = {}) {
  const id = data._id || ++_callId;
  const style = phase === 'START' ? 'color: #60a5fa; font-weight: bold'
    : phase === 'OK' ? 'color: #34d399; font-weight: bold'
    : phase === 'ERROR' ? 'color: #f87171; font-weight: bold'
    : 'color: #a78bfa';
  const elapsed = data._t0 ? ` (${(performance.now() - data._t0).toFixed(0)}ms)` : '';
  console.log(`%c[API #${id}] ${endpoint} ${phase}${elapsed}`, style, data.detail || '');
  return id;
}

async function getAuthHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  const headers = { 'Content-Type': 'application/json' };
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`;
  }
  return headers;
}

async function tracedFetch(endpoint, options, label) {
  const t0 = performance.now();
  const id = traceLog(label, 'START', { _t0: t0 });
  try {
    // Inject auth headers
    const authHeaders = await getAuthHeaders();
    options.headers = { ...authHeaders, ...(options.headers || {}) };

    const res = await fetch(endpoint, options);
    const json = await res.json();
    if (!res.ok || json.error) {
      traceLog(label, 'ERROR', { _id: id, _t0: t0, detail: json.error || `HTTP ${res.status}` });
      return json;
    }
    traceLog(label, 'OK', { _id: id, _t0: t0, detail: json });
    return json;
  } catch (err) {
    traceLog(label, 'ERROR', { _id: id, _t0: t0, detail: err.message });
    throw err;
  }
}

export async function clarify(dump) {
  return tracedFetch('/api/ai/clarify', {
    method: 'POST',
    body: JSON.stringify({ dump }),
  }, 'clarify');
}

export async function expand(dump, answers = null, priorityOverride = null) {
  return tracedFetch('/api/ai/expand', {
    method: 'POST',
    body: JSON.stringify({ dump, answers, priorityOverride }),
  }, 'expand');
}

export async function schedule(tasks, existingTasks = []) {
  return tracedFetch('/api/ai/schedule', {
    method: 'POST',
    body: JSON.stringify({ tasks, existingTasks }),
  }, 'schedule');
}

export async function reflect(completedTasks, skippedTasks) {
  return tracedFetch('/api/ai/reflect', {
    method: 'POST',
    body: JSON.stringify({ completedTasks, skippedTasks }),
  }, 'reflect');
}

export async function getMemory() {
  return tracedFetch('/api/memory', {}, 'getMemory');
}

export async function updateMemory(data) {
  return tracedFetch('/api/memory', {
    method: 'PUT',
    body: JSON.stringify(data),
  }, 'updateMemory');
}

export async function getMantra() {
  const headers = await getAuthHeaders();
  return tracedFetch('/api/ai/mantra', { headers }, 'getMantra');
}
