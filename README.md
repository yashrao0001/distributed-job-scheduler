# Distributed Job Scheduler

A simplified **Distributed Job Scheduler** built with **Node.js, Express, and a lightweight in-memory store**.  
It allows defining, scheduling, and executing jobs with priorities, retries, and dependencies. A simple HTML dashboard is included.

---

## 🚀 Features

- Cron-like job scheduling (e.g., `*/5 * * * *`, `0 3 * * *`).
- Store and manage job definitions.
- Job priorities (High, Medium, Low).
- Retry logic on failure.
- Dependency handling (a job runs only after its dependencies succeed).
- API endpoints to add, modify, delete, run, and view jobs.
- Lightweight HTML dashboard for job management.

---

## 📂 Project Structure

```
distributed-job-scheduler/
│── src/
│   ├── index.js        # Main server
│   ├── commands.js    # Job scheduling logic
│   ├── jobs.js         # In-memory job store
|   ├── workers.js      # Simple simulated cluster
│── public/
│   └── index.html      # Simple frontend dashboard
│── screenshots/
│   ├──create-job.png
│   ├──dashboard.png
│   ├──logs.png
│── package.json
│── README.md
```

---

## ⚡ Installation & Setup

```bash
# Clone repo
git clone <https://github.com/yashrao0001/distributed-job-scheduler.git>
cd distributed-job-scheduler

# Install dependencies
npm install

# Run server
npm run dev
```

Server runs at: **http://localhost:4000**  
Frontend: Open `public/index.html` in your browser.

---

## 📌 API Endpoints

### Health Check

```bash
curl http://localhost:4000/
```

### Create Job

```bash
curl -X POST http://localhost:4000/jobs    -H "Content-Type: application/json"    -d '{
     "name": "hello-minutely",
     "schedule": "*/1 * * * *",
     "command": "hello",
     "payload": {"name":"Yash"},
     "priority": "High"
   }'
```

### List Jobs

```bash
curl http://localhost:4000/jobs
```

### Run Job Manually

```bash
curl -X POST http://localhost:4000/jobs/<jobId>/run
```

---

## 🖥️ Frontend Dashboard

Open `public/index.html` in a browser and set **API Base URL** to `http://localhost:4000`.

### 🔹 Screenshot Examples

📌 **Dashboard Home**
![Dashboard](screenshots/dashboard.png)

📌 **Create Job Form**
![Create Job](screenshots/create-job.png)

📌 **Job Logs**
![Logs](screenshots/logs.png)

---

## ✅ Example Job

Create a job that says _Hello Yash_ every minute:

```bash
curl -X POST http://localhost:4000/jobs    -H "Content-Type: application/json"    -d '{
     "name": "hello-job",
     "schedule": "*/1 * * * *",
     "command": "hello",
     "payload": {"name":"Yash"}
   }'
```

Output in logs:

```
[Job hello-job] Hello, Yash!
```

---

## 📜 License

MIT License © 2025
