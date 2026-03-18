import express from "express";
import cors from "cors";
import { mkdirSync } from "fs";
import Database from "better-sqlite3";

const app = express();
const PORT = process.env.PORT || 3000;

// Database setup — use /app/data for Railway persistent volume
const dbDir = process.env.RAILWAY_ENVIRONMENT ? "/app/data" : ".";
mkdirSync(dbDir, { recursive: true });
const db = new Database(`${dbDir}/wishes.db`);
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    message TEXT NOT NULL,
    time TEXT NOT NULL
  )
`);

app.use(cors());
app.use(express.json());

// GET all wishes
app.get("/api/wishes", (req, res) => {
  const wishes = db.prepare("SELECT * FROM wishes ORDER BY id DESC").all();
  res.json(wishes);
});

// POST a new wish
app.post("/api/wishes", (req, res) => {
  const name = (req.body.name || "").trim().slice(0, 100);
  const message = (req.body.message || "").trim().slice(0, 1000);

  if (!name || !message) {
    return res.status(400).json({ error: "Name and message required" });
  }

  const time = new Date().toISOString();
  const result = db.prepare("INSERT INTO wishes (name, message, time) VALUES (?, ?, ?)").run(name, message, time);

  res.status(201).json({ id: result.lastInsertRowid, name, message, time });
});

// DELETE a wish by id
app.delete("/api/wishes/:id", (req, res) => {
  const result = db.prepare("DELETE FROM wishes WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: "Not found" });
  res.json({ deleted: true });
});

app.listen(PORT, () => {
  console.log(`Wishes API running on port ${PORT}`);
});
