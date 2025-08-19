const express = require("express");
const morgan = require("morgan");
const {
  addJob,
  modifyJob,
  deleteJob,
  getJobs,
  getJob,
  runNow,
  listWorkers,
} = require("./jobs");

const app = express();
const cors = require("cors");
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.json({ ok: true, service: "distributed-job-scheduler" });
});

/** Jobs CRUD */
app.post("/jobs", (req, res) => {
  try {
    const job = addJob(req.body);
    res.status(201).json({ message: "Job added", job });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get("/jobs", (_req, res) => {
  res.json(getJobs());
});

app.get("/jobs/:id", (req, res) => {
  const job = getJob(req.params.id);
  if (!job) return res.status(404).json({ error: "Not found" });
  res.json(job);
});

app.put("/jobs/:id", (req, res) => {
  try {
    const job = modifyJob(req.params.id, req.body);
    res.json({ message: "Job modified", job });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/jobs/:id", (req, res) => {
  try {
    deleteJob(req.params.id);
    res.json({ message: "Job deleted" });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

/** Manual trigger */
app.post("/jobs/:id/run", async (req, res) => {
  try {
    const result = await runNow(req.params.id);
    res.json(result);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

/** Workers */
app.get("/workers", (_req, res) => {
  res.json(listWorkers());
});

const PORT = 4000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
