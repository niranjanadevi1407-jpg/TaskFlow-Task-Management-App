require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./src/routes/auth");
const taskRoutes = require("./src/routes/tasks");
const { createAiRouter } = require("./src/routes/ai");
const authMiddleware = require("./src/middleware/auth");
const Task = require("./src/models/Task");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "TaskFlow" }));
const useTempStore = process.env.USE_TEMP_STORE === "true";
if (useTempStore) {
  const { createTempApi } = require("./src/tempMemoryApi");
  const { authRouter, taskRouter, aiRouter } = createTempApi();
  app.use("/api/auth", authRouter);
  app.use("/api/tasks", taskRouter);
  app.use("/api/ai", aiRouter);
} else {
  app.use("/api/auth", authRoutes);
  app.use("/api/tasks", taskRoutes);
  app.use("/api/ai", createAiRouter({
    auth: authMiddleware,
    repo: {
      listTasks: (userId) => Task.find({ user: userId }).sort({ createdAt: -1 }),
      createTask: (userId, payload) => Task.create({
        user: userId,
        title: String(payload.title || "").trim().slice(0, 120),
        description: String(payload.description || "").trim().slice(0, 1000),
        status: ["todo", "inprogress", "done"].includes(payload.status) ? payload.status : "todo",
        priority: ["low", "medium", "high"].includes(payload.priority) ? payload.priority : "medium",
        category: String(payload.category || "").trim().slice(0, 30),
        subtasks: Array.isArray(payload.subtasks) ? payload.subtasks : [],
        dueDate: payload.dueDate || null,
      }),
      updateTask: (userId, id, updates) => Task.findOneAndUpdate({ _id: id, user: userId }, updates, { new: true, runValidators: true }),
      deleteTask: async (userId, id) => Boolean(await Task.findOneAndDelete({ _id: id, user: userId })),
      clearCompleted: async (userId) => (await Task.deleteMany({ user: userId, status: "done" })).deletedCount || 0,
      seedTasks: (userId) => {
        const day = (offset) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset); return d; };
        return Task.insertMany([
          { user: userId, title: "Plan weekly sprint priorities", description: "Pick the top 3 outcomes before Friday.", status: "inprogress", priority: "high", category: "Work", dueDate: day(0), subtasks: [{ title: "Review backlog items", completed: true }, { title: "Share plan with team", completed: false }] },
          { user: userId, title: "Read 20 pages of design book", description: "Focus on typography hierarchy notes.", status: "todo", priority: "medium", category: "Study", dueDate: day(2), subtasks: [{ title: "Bookmark key examples", completed: false }] },
          { user: userId, title: "Evening 30-minute walk", description: "Quick reset outdoors.", status: "todo", priority: "low", category: "Health", dueDate: day(0), subtasks: [] },
          { user: userId, title: "Submit monthly expense receipts", description: "Upload PDF invoices.", status: "todo", priority: "high", category: "Errands", dueDate: day(-1), subtasks: [{ title: "Download cloud hosting receipt", completed: true }, { title: "Attach PDFs to form", completed: false }] },
          { user: userId, title: "Organize desktop & downloads folder", description: "Archive old project zips.", status: "done", priority: "low", category: "Personal", dueDate: day(-2), subtasks: [{ title: "Group assets by project", completed: true }] },
        ]);
      },
    },
  }));
}

// Return the frontend for browser routes; API errors remain JSON.
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Something went wrong." });
});

const PORT = process.env.PORT || 5000;
let memoryServer;

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === "replace_this_with_a_long_random_secret") {
    console.error("Set a private JWT_SECRET in your .env file before starting.");
    process.exit(1);
  }

  if (useTempStore) {
    console.log("Running with local JSON store (USE_TEMP_STORE=true; persisted in .local-data.json)");
  } else {
    let mongoUri = process.env.MONGODB_URI;
    if (process.env.USE_MEMORY_DB === "true") {
      const { MongoMemoryServer } = require("mongodb-memory-server");
      memoryServer = await MongoMemoryServer.create({
        binary: { version: process.env.MONGOMS_VERSION || "6.0.19" }
      });
      mongoUri = memoryServer.getUri();
      console.log("Started in-memory MongoDB (data resets when server stops)");
    } else if (!mongoUri) {
      console.error("Missing MONGODB_URI. Copy .env.example to .env and configure it.");
      process.exit(1);
    }

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");
  }

  const server = app.listen(PORT, () => console.log(`TaskFlow running at http://localhost:${PORT}`));

  const shutdown = async () => {
    server.close();
    await mongoose.disconnect().catch(() => {});
    if (memoryServer) await memoryServer.stop().catch(() => {});
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
start().catch(err => { console.error("Startup failed:", err.message); process.exit(1); });