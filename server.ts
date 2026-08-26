import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault?: boolean;
}

interface TaskPreset {
  id: string;
  title: string;
  categoryId: string;
  icon?: string;
  color?: string;
  tags?: string[];
}

interface TimeLog {
  id: string;
  title: string;
  categoryId: string;
  startTime: number;
  endTime: number;
  durationSeconds: number;
  notes?: string;
  productivityScore?: number;
  tags?: string[];
}

interface ActiveSession {
  id: string;
  title: string;
  categoryId: string;
  startTime: number;
  pausedAt?: number | null;
  accumulatedSeconds: number;
  isPaused: boolean;
  notes?: string;
  tags?: string[];
}

interface UserSettings {
  dailyGoalHours: number;
  autoLockMinutes: number;
  soundEnabled: boolean;
  timeFormat: '12h' | '24h';
}

interface DatabaseSchema {
  pinHash: string | null;
  pinSalt: string | null;
  categories: Category[];
  presets: TaskPreset[];
  logs: TimeLog[];
  activeSession: ActiveSession | null;
  settings: UserSettings;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "tracker_db.json");

const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat_deep_work", name: "Deep Work", color: "#3B82F6", icon: "Code2", isDefault: true },
  { id: "cat_meetings", name: "Meetings & Calls", color: "#8B5CF6", icon: "Users", isDefault: true },
  { id: "cat_design", name: "UI & Product Design", color: "#EC4899", icon: "Palette", isDefault: true },
  { id: "cat_research", name: "Research & Learning", color: "#10B981", icon: "BookOpen", isDefault: true },
  { id: "cat_admin", name: "Admin & Operations", color: "#F59E0B", icon: "Mail", isDefault: true },
  { id: "cat_health", name: "Health & Break", color: "#06B6D4", icon: "Coffee", isDefault: true },
];

const DEFAULT_PRESETS: TaskPreset[] = [
  { id: "pre_1", title: "Core Feature Coding", categoryId: "cat_deep_work", tags: ["Frontend", "TypeScript"] },
  { id: "pre_2", title: "API & DB Optimization", categoryId: "cat_deep_work", tags: ["Backend", "Performance"] },
  { id: "pre_3", title: "Daily Sync & Standup", categoryId: "cat_meetings", tags: ["Sync", "Team"] },
  { id: "pre_4", title: "Wireframing & UI Polish", categoryId: "cat_design", tags: ["Figma", "Design"] },
  { id: "pre_5", title: "System Architecture Docs", categoryId: "cat_research", tags: ["Docs", "Specs"] },
  { id: "pre_6", title: "Inbox Zero & Scheduling", categoryId: "cat_admin", tags: ["Admin", "Email"] },
  { id: "pre_7", title: "Reading & Upskilling", categoryId: "cat_research", tags: ["Study"] },
  { id: "pre_8", title: "Pomodoro Coffee Walk", categoryId: "cat_health", tags: ["Recharge"] },
];

function generateSeedLogs(): TimeLog[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const sampleLogs: TimeLog[] = [];

  const taskTemplates = [
    { title: "React State Refactor", cat: "cat_deep_work", durMin: 95, score: 5, notes: "Completed modular reducer extraction" },
    { title: "Sprint Backlog Review", cat: "cat_meetings", durMin: 45, score: 4, notes: "Aligned on Q3 milestone priorities" },
    { title: "Design System Tokens", cat: "cat_design", durMin: 70, score: 5, notes: "Standardized spacing and semantic colors" },
    { title: "Performance Profiling", cat: "cat_deep_work", durMin: 55, score: 4, notes: "Identified rendering bottlenecks" },
    { title: "Customer Demo Call", cat: "cat_meetings", durMin: 30, score: 4, notes: "Walked through prototype v2" },
    { title: "Technical Whitepaper", cat: "cat_research", durMin: 60, score: 5, notes: "Analyzed distributed caching strategies" },
    { title: "Email & Task Sorting", cat: "cat_admin", durMin: 25, score: 3, notes: "Cleared unread requests" },
    { title: "Mindfulness & Tea Break", cat: "cat_health", durMin: 20, score: 5, notes: "Stretching and rest" },
  ];

  // Distribute over past 6 days
  for (let dayOffset = 5; dayOffset >= 0; dayOffset--) {
    const dayStart = now - dayOffset * dayMs;
    const count = 3 + (dayOffset % 3); // 3 to 5 tasks per day
    let currentHourOffset = 9 * 60 * 60 * 1000; // start at 9am

    for (let i = 0; i < count; i++) {
      const template = taskTemplates[(dayOffset * 2 + i) % taskTemplates.length];
      const durationSec = template.durMin * 60;
      const logStart = dayStart + currentHourOffset;
      const logEnd = logStart + durationSec * 1000;

      sampleLogs.push({
        id: `log_${dayOffset}_${i}_${Math.random().toString(36).slice(2, 7)}`,
        title: template.title,
        categoryId: template.cat,
        startTime: logStart,
        endTime: logEnd,
        durationSeconds: durationSec,
        notes: template.notes,
        productivityScore: template.score,
        tags: ["SprintTrack"]
      });

      // Move next task forward
      currentHourOffset += (template.durMin + 20) * 60 * 1000;
    }
  }

  return sampleLogs;
}

function initDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(raw);
    } catch (e) {
      console.error("Error reading DB file, reinitializing", e);
    }
  }

  const initialDb: DatabaseSchema = {
    pinHash: null,
    pinSalt: null,
    categories: DEFAULT_CATEGORIES,
    presets: DEFAULT_PRESETS,
    logs: generateSeedLogs(),
    activeSession: null,
    settings: {
      dailyGoalHours: 6.5,
      autoLockMinutes: 15,
      soundEnabled: true,
      timeFormat: "24h"
    }
  };

  saveDb(initialDb);
  return initialDb;
}

function saveDb(db: DatabaseSchema) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), "utf-8");
    fs.renameSync(tempFile, DB_FILE);
  } catch (err) {
    console.error("Failed to save database to disk:", err);
  }
}

let dbState: DatabaseSchema = initDb();

// In-memory active session tokens (simple valid tokens generated after PIN verification)
const activeTokens = new Set<string>();

function hashPin(pin: string, salt: string): string {
  return crypto.pbkdf2Sync(pin, salt, 10000, 32, "sha256").toString("hex");
}

function generateToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Auth middleware for protected routes
  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    // If PIN is not yet set, bypass auth so initial setup can occur
    if (!dbState.pinHash) {
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: "Unauthorized: Missing auth token" });
    }

    const token = authHeader.replace("Bearer ", "").trim();
    if (!activeTokens.has(token)) {
      return res.status(401).json({ error: "Unauthorized: Invalid or expired PIN session" });
    }

    next();
  };

  // --- API Routes ---

  // Auth Status
  app.get("/api/auth/status", (req, res) => {
    res.json({
      isPinSet: Boolean(dbState.pinHash),
    });
  });

  // Setup Initial PIN
  app.post("/api/auth/setup-pin", (req, res) => {
    const { pin } = req.body;
    if (!pin || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
      return res.status(400).json({ error: "PIN must be exactly 4 digits" });
    }

    if (dbState.pinHash) {
      return res.status(400).json({ error: "PIN is already configured. Use change-pin instead." });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashPin(pin, salt);

    dbState.pinSalt = salt;
    dbState.pinHash = hash;
    saveDb(dbState);

    const token = generateToken();
    activeTokens.add(token);

    res.json({ success: true, token });
  });

  // Verify PIN
  app.post("/api/auth/verify-pin", (req, res) => {
    const { pin } = req.body;
    if (!pin || typeof pin !== "string") {
      return res.status(400).json({ error: "Invalid PIN format" });
    }

    if (!dbState.pinHash || !dbState.pinSalt) {
      return res.status(400).json({ error: "No PIN has been configured yet" });
    }

    const computedHash = hashPin(pin, dbState.pinSalt);
    if (computedHash === dbState.pinHash) {
      const token = generateToken();
      activeTokens.add(token);
      return res.json({ success: true, token });
    } else {
      return res.status(401).json({ error: "Incorrect 4-digit PIN" });
    }
  });

  // Change PIN
  app.post("/api/auth/change-pin", requireAuth, (req, res) => {
    const { currentPin, newPin } = req.body;
    if (!newPin || typeof newPin !== "string" || !/^\d{4}$/.test(newPin)) {
      return res.status(400).json({ error: "New PIN must be exactly 4 digits" });
    }

    if (dbState.pinHash && dbState.pinSalt) {
      const checkHash = hashPin(currentPin, dbState.pinSalt);
      if (checkHash !== dbState.pinHash) {
        return res.status(401).json({ error: "Current PIN is incorrect" });
      }
    }

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashPin(newPin, salt);
    dbState.pinSalt = salt;
    dbState.pinHash = hash;
    saveDb(dbState);

    // Clear old tokens and issue new one
    activeTokens.clear();
    const token = generateToken();
    activeTokens.add(token);

    res.json({ success: true, token });
  });

  // Fetch all app data
  app.get("/api/data", requireAuth, (req, res) => {
    res.json({
      categories: dbState.categories,
      presets: dbState.presets,
      logs: dbState.logs,
      activeSession: dbState.activeSession,
      settings: dbState.settings
    });
  });

  // Start Session (One-Tap or Custom)
  app.post("/api/session/start", requireAuth, (req, res) => {
    const { title, categoryId, tags, notes } = req.body;
    if (!title || !categoryId) {
      return res.status(400).json({ error: "Title and Category are required" });
    }

    const now = Date.now();

    // If there's an existing active session, save it automatically before switching
    if (dbState.activeSession) {
      let finalDuration = dbState.activeSession.accumulatedSeconds;
      if (!dbState.activeSession.isPaused) {
        finalDuration += Math.floor((now - dbState.activeSession.startTime) / 1000);
      }
      if (finalDuration > 5) {
        dbState.logs.unshift({
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: dbState.activeSession.title,
          categoryId: dbState.activeSession.categoryId,
          startTime: dbState.activeSession.startTime,
          endTime: now,
          durationSeconds: finalDuration,
          notes: dbState.activeSession.notes,
          tags: dbState.activeSession.tags || []
        });
      }
    }

    dbState.activeSession = {
      id: `session_${now}`,
      title,
      categoryId,
      startTime: now,
      pausedAt: null,
      accumulatedSeconds: 0,
      isPaused: false,
      notes: notes || "",
      tags: tags || []
    };

    saveDb(dbState);
    res.json({ activeSession: dbState.activeSession, logs: dbState.logs });
  });

  // Pause Active Session
  app.post("/api/session/pause", requireAuth, (req, res) => {
    if (!dbState.activeSession) {
      return res.status(400).json({ error: "No active session to pause" });
    }

    if (!dbState.activeSession.isPaused) {
      const now = Date.now();
      const elapsed = Math.floor((now - dbState.activeSession.startTime) / 1000);
      dbState.activeSession.accumulatedSeconds += elapsed;
      dbState.activeSession.isPaused = true;
      dbState.activeSession.pausedAt = now;
      saveDb(dbState);
    }

    res.json({ activeSession: dbState.activeSession });
  });

  // Resume Active Session
  app.post("/api/session/resume", requireAuth, (req, res) => {
    if (!dbState.activeSession) {
      return res.status(400).json({ error: "No active session to resume" });
    }

    if (dbState.activeSession.isPaused) {
      dbState.activeSession.startTime = Date.now();
      dbState.activeSession.isPaused = false;
      dbState.activeSession.pausedAt = null;
      saveDb(dbState);
    }

    res.json({ activeSession: dbState.activeSession });
  });

  // Stop Active Session and commit to logs
  app.post("/api/session/stop", requireAuth, (req, res) => {
    if (!dbState.activeSession) {
      return res.status(400).json({ error: "No active session to stop" });
    }

    const { notes, productivityScore, customTitle, customCategoryId } = req.body;
    const now = Date.now();
    let finalDuration = dbState.activeSession.accumulatedSeconds;

    if (!dbState.activeSession.isPaused) {
      finalDuration += Math.floor((now - dbState.activeSession.startTime) / 1000);
    }

    const newLog: TimeLog = {
      id: `log_${now}_${Math.random().toString(36).slice(2, 6)}`,
      title: customTitle || dbState.activeSession.title,
      categoryId: customCategoryId || dbState.activeSession.categoryId,
      startTime: dbState.activeSession.startTime,
      endTime: now,
      durationSeconds: Math.max(1, finalDuration),
      notes: notes || dbState.activeSession.notes,
      productivityScore: productivityScore || 5,
      tags: dbState.activeSession.tags || []
    };

    dbState.logs.unshift(newLog);
    dbState.activeSession = null;
    saveDb(dbState);

    res.json({ success: true, newLog, logs: dbState.logs });
  });

  // Discard Active Session
  app.post("/api/session/discard", requireAuth, (req, res) => {
    dbState.activeSession = null;
    saveDb(dbState);
    res.json({ success: true });
  });

  // Add Manual Time Log
  app.post("/api/logs", requireAuth, (req, res) => {
    const { title, categoryId, startTime, endTime, durationSeconds, notes, productivityScore, tags } = req.body;
    if (!title || !categoryId || !durationSeconds) {
      return res.status(400).json({ error: "Missing required log fields" });
    }

    const newLog: TimeLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      categoryId,
      startTime: startTime || (Date.now() - durationSeconds * 1000),
      endTime: endTime || Date.now(),
      durationSeconds: Number(durationSeconds),
      notes: notes || "",
      productivityScore: productivityScore ? Number(productivityScore) : 4,
      tags: Array.isArray(tags) ? tags : []
    };

    dbState.logs.unshift(newLog);
    saveDb(dbState);
    res.json({ success: true, log: newLog, logs: dbState.logs });
  });

  // Edit Time Log
  app.put("/api/logs/:id", requireAuth, (req, res) => {
    const { id } = req.params;
    const index = dbState.logs.findIndex(l => l.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Log not found" });
    }

    dbState.logs[index] = {
      ...dbState.logs[index],
      ...req.body,
      id
    };

    saveDb(dbState);
    res.json({ success: true, log: dbState.logs[index], logs: dbState.logs });
  });

  // Delete Time Log
  app.delete("/api/logs/:id", requireAuth, (req, res) => {
    const { id } = req.params;
    dbState.logs = dbState.logs.filter(l => l.id !== id);
    saveDb(dbState);
    res.json({ success: true, logs: dbState.logs });
  });

  // Add Task Preset
  app.post("/api/presets", requireAuth, (req, res) => {
    const { title, categoryId, tags } = req.body;
    if (!title || !categoryId) {
      return res.status(400).json({ error: "Preset title and category are required" });
    }

    const newPreset: TaskPreset = {
      id: `pre_${Date.now()}`,
      title,
      categoryId,
      tags: Array.isArray(tags) ? tags : []
    };

    dbState.presets.push(newPreset);
    saveDb(dbState);
    res.json({ success: true, preset: newPreset, presets: dbState.presets });
  });

  // Delete Task Preset
  app.delete("/api/presets/:id", requireAuth, (req, res) => {
    const { id } = req.params;
    dbState.presets = dbState.presets.filter(p => p.id !== id);
    saveDb(dbState);
    res.json({ success: true, presets: dbState.presets });
  });

  // Add Custom Category
  app.post("/api/categories", requireAuth, (req, res) => {
    const { name, color, icon } = req.body;
    if (!name || !color) {
      return res.status(400).json({ error: "Category name and color are required" });
    }

    const newCat: Category = {
      id: `cat_${Date.now()}`,
      name,
      color,
      icon: icon || "Tag",
      isDefault: false
    };

    dbState.categories.push(newCat);
    saveDb(dbState);
    res.json({ success: true, category: newCat, categories: dbState.categories });
  });

  // Delete Category
  app.delete("/api/categories/:id", requireAuth, (req, res) => {
    const { id } = req.params;
    dbState.categories = dbState.categories.filter(c => c.id !== id);
    saveDb(dbState);
    res.json({ success: true, categories: dbState.categories });
  });

  // Update Settings
  app.put("/api/settings", requireAuth, (req, res) => {
    dbState.settings = {
      ...dbState.settings,
      ...req.body
    };
    saveDb(dbState);
    res.json({ success: true, settings: dbState.settings });
  });

  // Reset demo data
  app.post("/api/reset-demo", requireAuth, (req, res) => {
    dbState.logs = generateSeedLogs();
    dbState.categories = DEFAULT_CATEGORIES;
    dbState.presets = DEFAULT_PRESETS;
    dbState.activeSession = null;
    saveDb(dbState);
    res.json({ success: true, message: "Demo logs and presets reloaded" });
  });

  // Vite middleware for development vs static production serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Time Tracker backend server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
