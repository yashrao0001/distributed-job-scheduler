const workers = [
  { id: "worker-1", busy: false, totalRun: 0 },
  { id: "worker-2", busy: false, totalRun: 0 },
  { id: "worker-3", busy: false, totalRun: 0 },
];

let rr = 0;

function assignWorker() {
  // Round-robin ignoring "busy" for simplicity; adjust if you want strict concurrency.
  const w = workers[rr % workers.length];
  rr += 1;
  return w;
}

function markRun(worker) {
  worker.totalRun += 1;
}

function listWorkers() {
  return workers.map((w) => ({ id: w.id, busy: w.busy, totalRun: w.totalRun }));
}

module.exports = { assignWorker, markRun, listWorkers };
