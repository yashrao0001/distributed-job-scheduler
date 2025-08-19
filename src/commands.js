// Simulated command registry
async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Commands receive a payload and the assigned worker id
const registry = {
  hello: async ({ name = "world" } = {}, workerId) => {
    await sleep(300); // simulate work
    return `Hello, ${name}! (from ${workerId})`;
  },
  unstable: async (_payload, workerId) => {
    await sleep(300);
    // ~60% success
    if (Math.random() < 0.6) return `Unstable task succeeded on ${workerId}`;
    throw new Error("Random failure");
  },
  apiCall: async ({ url = "https://example.com" } = {}, workerId) => {
    await sleep(500); // pretend to call API
    return `Fetched ${url} on ${workerId}`;
  },
};

function ensureCommand(name) {
  if (!registry[name]) throw new Error(`Unknown command: ${name}`);
}

async function executeCommand(name, payload, workerId) {
  ensureCommand(name);
  return registry[name](payload, workerId);
}

module.exports = { executeCommand, ensureCommand };
