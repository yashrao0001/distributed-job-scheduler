const cron = require("node-cron");
const { v4: uuid } = require("uuid");
const { assignWorker, markRun, listWorkers } = require("./workers");
const { executeCommand, ensureCommand } = require("./commands");

/** In-memory store */
const jobs = new Map();

/** Helper: validate and normalize input */
function normalizePriority(p) {
  const v = (p || "").toString().toUpperCase();
  if (["HIGH", "MEDIUM", "LOW"].includes(v)) return v;
  throw new Error("priority must be High | Medium | Low");
}
function normalizeRetry(r) {
  if (r == null) return { max: 0, delayMs: 3000 };
  if (typeof r === "number") return { max: r, delayMs: 3000 };
  const max = Number(r.max ?? 0);
  const delayMs = Number(r.delayMs ?? 3000);
  if (Number.isNaN(max) || Number.isNaN(delayMs))
    throw new Error("invalid retry policy");
  return { max, delayMs };
}
function ensureDeps(ids = []) {
  ids.forEach((id) => {
    if (!jobs.has(id)) throw new Error(`dependency not found: ${id}`);
  });
}

/** Public API */
function listJobs() {
  return Array.from(jobs.values()).map(stripTask);
}
function getJobs() {
  return listJobs();
}
function getJob(id) {
  const j = jobs.get(id);
  return j ? stripTask(j) : null;
}
function stripTask(job) {
  const clone = { ...job };
  delete clone._task;
  return clone;
}

/** Create */
function addJob(payload) {
  const {
    name,
    schedule, // cron string like "*/1 * * * *"
    command, // name in commands registry
    payload: cmdPayload = {},
    priority = "MEDIUM",
    dependencies = [],
    retry = { max: 0, delayMs: 3000 }, // or number
  } = payload || {};

  if (!name) throw new Error("name is required");
  if (!schedule) throw new Error("schedule is required");
  if (!cron.validate(schedule)) throw new Error("invalid cron schedule");
  if (!command) throw new Error("command is required");
  ensureCommand(command);
  ensureDeps(dependencies);

  const id = uuid();
  const job = {
    id,
    name,
    schedule,
    command,
    payload: cmdPayload,
    priority: normalizePriority(priority),
    dependencies,
    retry: normalizeRetry(retry),
    status: "scheduled", // scheduled | waiting_deps | running | retrying | completed | failed | paused
    attempts: 0,
    lastError: null,
    lastRunAt: null,
    lastResult: null,
    createdAt: new Date().toISOString(),
    logs: [],
    _task: null, // cron task handle
  };

  job._task = cron.schedule(job.schedule, () => cronTick(job.id));
  jobs.set(id, job);
  return stripTask(job);
}

/** Update (reschedule if schedule changed) */
function modifyJob(id, updates = {}) {
  const job = jobs.get(id);
  if (!job) throw new Error("job not found");

  if (updates.schedule && !cron.validate(updates.schedule)) {
    throw new Error("invalid cron schedule");
  }
  if (updates.command) ensureCommand(updates.command);
  if (updates.dependencies) ensureDeps(updates.dependencies);
  if (updates.priority) updates.priority = normalizePriority(updates.priority);
  if (updates.retry != null) updates.retry = normalizeRetry(updates.retry);

  // Stop current cron if schedule changes or we pause
  if (updates.schedule && job._task) job._task.stop();

  Object.assign(job, updates);

  // Restart cron if schedule changed
  if (updates.schedule) {
    job._task = cron.schedule(job.schedule, () => cronTick(job.id));
  }

  return stripTask(job);
}

/** Delete */
function deleteJob(id) {
  const job = jobs.get(id);
  if (!job) throw new Error("job not found");
  if (job._task) job._task.stop();
  jobs.delete(id);
}

/** Manual run */
async function runNow(id) {
  const job = jobs.get(id);
  if (!job) throw new Error("job not found");
  return executeOnce(job);
}

/** Cron trigger path */
async function cronTick(id) {
  const job = jobs.get(id);
  if (!job) return;

  // Dependency gate: must have completed
  const depsOk = (job.dependencies || []).every((d) => {
    const dep = jobs.get(d);
    return dep && dep.status === "completed";
  });

  if (!depsOk) {
    job.status = "waiting_deps";
    pushLog(job, "Dependencies not satisfied. Skipping this tick.");
    return;
  }

  // Reset attempts for a fresh run
  job.attempts = 0;
  await executeOnce(job);
}

/** Core execution + retry */
async function executeOnce(job) {
  job.status = "running";
  job.lastRunAt = new Date().toISOString();
  pushLog(job, `Starting: ${job.command}`);

  const worker = assignWorker();
  pushLog(job, `Assigned to ${worker.id} (priority=${job.priority})`);
  let final;

  try {
    job.attempts += 1;
    const result = await executeCommand(job.command, job.payload, worker.id);
    markRun(worker);
    job.lastResult = result;
    job.lastError = null;
    job.status = "completed";
    pushLog(job, `Completed: ${String(result).slice(0, 200)}`);
    final = { status: "completed", result };
  } catch (err) {
    job.lastError = err.message || String(err);
    pushLog(job, `Failed attempt ${job.attempts}: ${job.lastError}`);

    if (job.attempts <= job.retry.max) {
      job.status = "retrying";
      const delay = job.retry.delayMs || 3000;
      pushLog(job, `Retrying in ${delay}ms ...`);
      // Fire-and-forget retry; do not block cron loop
      setTimeout(async () => {
        try {
          await executeOnce(job);
        } catch {}
      }, delay);
      final = {
        status: "retrying",
        error: job.lastError,
        attempts: job.attempts,
      };
    } else {
      job.status = "failed";
      final = {
        status: "failed",
        error: job.lastError,
        attempts: job.attempts,
      };
    }
  }
  return final;
}

/** Logging (cap at 50 entries) */
function pushLog(job, line) {
  const ts = new Date().toISOString();
  job.logs.push(`[${ts}] ${line}`);
  if (job.logs.length > 50) job.logs.shift();
}

/** Exported */
module.exports = {
  addJob,
  modifyJob,
  deleteJob,
  getJobs: listJobs,
  getJob,
  runNow,
  listWorkers,
};
