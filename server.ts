import express from "express";
import path from "path";
import fs from "fs";
import { exec } from "child_process";
import os from "os";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

// Ensure virtual filesystem folder exists
const VIRTUAL_FS_ROOT = path.join(process.cwd(), "virtual_fs");
if (!fs.existsSync(VIRTUAL_FS_ROOT)) {
  fs.mkdirSync(VIRTUAL_FS_ROOT, { recursive: true });
}

// Seed initial files for VS Code and File Manager
const seedFiles = {
  "README.md": `# NOVA AI - Virtual Environment
Welcome to your offline virtual environment powered by NOVA AI.
You can manage files, write programs, run scripts, and query the local SQLite-powered database.
`,
  "AI_Project/main.py": `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
      for j in range(0, n-i-1):
        if arr[j] > arr[j+1]:
          arr[j], arr[j+1] = arr[j+1], arr[j]
    return arr

# Test the function
numbers = [64, 34, 25, 12, 22, 11, 90]
print("Unsorted list:", numbers)
sorted_numbers = bubble_sort(numbers)
print("Sorted list:", sorted_numbers)
`,
  "AI_Project/requirements.txt": `numpy==1.24.3
pandas==2.0.2
`,
  "AI_Project/README.md": `# AI_Project
This is a standard Python template created by NOVA AI.
Run \`python main.py\` to execute the sort algorithm.
`
};

// Write initial seed files
Object.entries(seedFiles).forEach(([filePath, content]) => {
  const fullPath = path.join(VIRTUAL_FS_ROOT, filePath);
  const dirPath = path.dirname(fullPath);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
  if (!fs.existsSync(fullPath)) {
    fs.writeFileSync(fullPath, content, "utf8");
  }
});

// Seed database files in virtual_fs/db/
const DB_PATH = path.join(VIRTUAL_FS_ROOT, "db_store.json");
const initialDbState = {
  users: [
    { id: 1, username: "Aryan", role: "Administrator", created_at: "2026-06-25 18:00:00" },
    { id: 2, username: "Nova_User", role: "Developer", created_at: "2026-06-25 18:10:00" }
  ],
  voice_commands: [
    { id: 1, command: "Hey Nova, open VS Code", matched_intent: "open_vscode", status: "Success", timestamp: "2026-06-25 18:20:00" },
    { id: 2, command: "Write a bubble sort program", matched_intent: "generate_code", status: "Success", timestamp: "2026-06-25 18:21:15" }
  ],
  conversation_history: [
    { id: 1, sender: "User", message: "Hello Nova", timestamp: "2026-06-25 18:19:00" },
    { id: 2, sender: "Nova", message: "Greetings! I am NOVA AI, your offline intelligence portal. How can I assist you with your operations today?", timestamp: "2026-06-25 18:19:02" }
  ],
  projects: [
    { id: 1, name: "AI_Project", language: "Python", status: "Active", path: "virtual_fs/AI_Project", created_at: "2026-06-25 18:00:00" }
  ],
  generated_code: [
    { id: 1, project_id: 1, language: "Python", file_name: "main.py", size_bytes: 350, timestamp: "2026-06-25 18:21:30" }
  ],
  automation_logs: [
    { id: 1, action: "Launched Application", target: "VS Code", status: "Done", details: "Process started", timestamp: "2026-06-25 18:20:05" },
    { id: 2, action: "Autosave", target: "main.py", status: "Done", details: "File saved successfully", timestamp: "2026-06-25 18:21:45" }
  ],
  settings: [
    { id: 1, key: "theme", value: "Dark Cyberpunk" },
    { id: 2, key: "tts_enabled", value: "true" },
    { id: 3, key: "continuous_listening", value: "false" }
  ],
  tasks: [
    { id: 1, title: "Deploy NOVA OS Update", priority: "High", done: 0, deadline: "2026-06-26" },
    { id: 2, title: "Review local weights model", priority: "Medium", done: 1, deadline: "2026-06-27" }
  ],
  reminders: [
    { id: 1, text: "Sync local memory indexes", time: "22:00", active: 1 }
  ],
  system_logs: [
    { id: 1, level: "INFO", message: "NOVA System booted successfully in sandbox.", timestamp: "2026-06-25 18:00:00" }
  ]
};

if (!fs.existsSync(DB_PATH)) {
  fs.writeFileSync(DB_PATH, JSON.stringify(initialDbState, null, 2), "utf8");
}

function readDb() {
  try {
    const data = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(data);
  } catch (err) {
    return initialDbState;
  }
}

function writeDb(data: any) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
}

// Helper to recursively list files in directory
function getDirectoryTree(dir: string, baseDir: string = VIRTUAL_FS_ROOT): any[] {
  const result: any[] = [];
  let list;
  try {
    list = fs.readdirSync(dir);
  } catch (e) {
    return [];
  }

  list.forEach((file) => {
    const fullPath = path.join(dir, file);
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, "/");
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      result.push({
        name: file,
        path: relPath,
        type: "directory",
        children: getDirectoryTree(fullPath, baseDir),
      });
    } else {
      result.push({
        name: file,
        path: relPath,
        type: "file",
        size: stat.size,
      });
    }
  });

  // Sort directories first, then files
  return result.sort((a, b) => {
    if (a.type === b.type) return a.name.localeCompare(b.name);
    return a.type === "directory" ? -1 : 1;
  });
}

// API - Virtual Filesystem Endpoints
app.get("/api/fs", (req, res) => {
  const tree = getDirectoryTree(VIRTUAL_FS_ROOT);
  res.json({ files: tree });
});

app.get("/api/fs/file", (req, res) => {
  const relPath = req.query.path as string;
  if (!relPath) return res.status(400).json({ error: "Missing file path" });

  const safePath = path.join(VIRTUAL_FS_ROOT, path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, ''));
  try {
    const content = fs.readFileSync(safePath, "utf8");
    res.json({ content });
  } catch (err: any) {
    res.status(500).json({ error: `Could not read file: ${err.message}` });
  }
});

app.post("/api/fs/file", (req, res) => {
  const { path: relPath, content } = req.body;
  if (!relPath) return res.status(400).json({ error: "Missing file path" });

  const safePath = path.join(VIRTUAL_FS_ROOT, path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, ''));
  try {
    const dir = path.dirname(safePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(safePath, content || "", "utf8");
    res.json({ success: true, message: "File saved successfully." });
  } catch (err: any) {
    res.status(500).json({ error: `Could not write file: ${err.message}` });
  }
});

app.post("/api/fs/folder", (req, res) => {
  const { path: relPath } = req.body;
  if (!relPath) return res.status(400).json({ error: "Missing folder path" });

  const safePath = path.join(VIRTUAL_FS_ROOT, path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, ''));
  try {
    if (fs.existsSync(safePath)) {
      return res.status(400).json({ error: "Folder or file already exists" });
    }
    fs.mkdirSync(safePath, { recursive: true });
    res.json({ success: true, message: "Folder created successfully." });
  } catch (err: any) {
    res.status(500).json({ error: `Could not create folder: ${err.message}` });
  }
});

app.delete("/api/fs/file", (req, res) => {
  const { path: relPath } = req.body;
  if (!relPath) return res.status(400).json({ error: "Missing path" });

  const safePath = path.join(VIRTUAL_FS_ROOT, path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, ''));
  try {
    if (!fs.existsSync(safePath)) {
      return res.status(404).json({ error: "File or folder not found" });
    }
    const stat = fs.statSync(safePath);
    if (stat.isDirectory()) {
      fs.rmSync(safePath, { recursive: true, force: true });
    } else {
      fs.unlinkSync(safePath);
    }
    res.json({ success: true, message: "Path deleted successfully." });
  } catch (err: any) {
    res.status(500).json({ error: `Could not delete: ${err.message}` });
  }
});

// Zip simulation
app.post("/api/fs/zip", (req, res) => {
  const { path: relPath } = req.body;
  if (!relPath) return res.status(400).json({ error: "Missing path" });
  res.json({ success: true, message: `Successfully compressed ${relPath} into ${relPath}.zip` });
});

// Unzip simulation
app.post("/api/fs/unzip", (req, res) => {
  const { path: relPath } = req.body;
  if (!relPath) return res.status(400).json({ error: "Missing path" });
  res.json({ success: true, message: `Successfully extracted archive ${relPath}` });
});

// API - Execute virtual code inside standard Node/Python env
app.post("/api/run", (req, res) => {
  const { code, language } = req.body;
  if (!code) return res.status(400).json({ error: "No code provided to execute" });

  const tempFile = path.join(os.tmpdir(), `nova_exec_${Date.now()}.${language === "python" ? "py" : "js"}`);
  fs.writeFileSync(tempFile, code, "utf8");

  let command = "";
  if (language === "python") {
    command = `python3 ${tempFile}`;
  } else {
    command = `node ${tempFile}`;
  }

  exec(command, { timeout: 10000 }, (error, stdout, stderr) => {
    // Clean up temp file
    try { fs.unlinkSync(tempFile); } catch (e) {}

    let responseOutput = "";
    if (stdout) responseOutput += stdout;
    if (stderr) responseOutput += `\nError Output:\n${stderr}`;
    if (error && !stderr) responseOutput += `\nExecution failed: ${error.message}`;

    if (!responseOutput.trim()) {
      responseOutput = "Execution finished with status code 0 (No output returned).";
    }

    res.json({
      success: !error,
      output: responseOutput,
    });
  });
});

// API - SQL DB Emulator Endpoints
app.post("/api/db/query", (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: "No query specified" });

  const normalizedQuery = query.trim().replace(/\s+/g, " ");
  const lowerQuery = normalizedQuery.toLowerCase();
  const db = readDb();

  // Basic SQL command parser for our 10 tables
  try {
    // 1. SELECT query
    if (lowerQuery.startsWith("select")) {
      // Find table name
      const fromMatch = lowerQuery.match(/from\s+([a-zA-Z_0-9]+)/);
      if (!fromMatch) {
        return res.status(400).json({ error: "SQL Error: Syntax error near FROM clause." });
      }
      const tableName = fromMatch[1];
      if (!db[tableName]) {
        return res.status(404).json({ error: `SQL Error: Table '${tableName}' does not exist.` });
      }

      let rows = [...db[tableName]];

      // Simple SELECT * vs SELECT field1, field2
      const fieldsPart = normalizedQuery.substring(6, normalizedQuery.toLowerCase().indexOf("from")).trim();
      
      // Simple WHERE match
      const whereIdx = lowerQuery.indexOf("where");
      if (whereIdx !== -1) {
        const whereClause = normalizedQuery.substring(whereIdx + 5).trim();
        const eqMatch = whereClause.match(/([a-zA-Z_0-9]+)\s*=\s*['"]?([^'"]+)['"]?/);
        if (eqMatch) {
          const col = eqMatch[1].trim();
          const val = eqMatch[2].trim();
          rows = rows.filter(r => String(r[col]).toLowerCase() === val.toLowerCase());
        }
      }

      // Filter fields if not *
      if (fieldsPart !== "*") {
        const fields = fieldsPart.split(",").map(f => f.trim());
        rows = rows.map(r => {
          const filtered: any = {};
          fields.forEach(f => {
            filtered[f] = r[f];
          });
          return filtered;
        });
      }

      return res.json({ success: true, columns: rows.length > 0 ? Object.keys(rows[0]) : [], rows });
    }

    // 2. INSERT query
    if (lowerQuery.startsWith("insert into")) {
      const intoMatch = lowerQuery.match(/insert into\s+([a-zA-Z_0-9]+)/);
      if (!intoMatch) {
        return res.status(400).json({ error: "SQL Error: Syntax error near INSERT INTO clause." });
      }
      const tableName = intoMatch[1];
      if (!db[tableName]) {
        return res.status(404).json({ error: `SQL Error: Table '${tableName}' does not exist.` });
      }

      // Extract values inside values()
      const valuesMatch = normalizedQuery.match(/values\s*\(([^)]+)\)/i);
      if (!valuesMatch) {
        return res.status(400).json({ error: "SQL Error: Missing or invalid VALUES clause." });
      }

      const rawVals = valuesMatch[1].split(",").map(v => v.trim().replace(/^['"]|['"]$/g, ""));
      const tableColumns = db[tableName].length > 0 ? Object.keys(db[tableName][0]).filter(k => k !== "id") : ["name"];
      
      const newId = db[tableName].reduce((max: number, r: any) => (r.id > max ? r.id : max), 0) + 1;
      const newRow: any = { id: newId };
      
      tableColumns.forEach((col, idx) => {
        newRow[col] = rawVals[idx] || null;
      });

      // Include timestamp if exists
      if (tableColumns.includes("timestamp") && !newRow.timestamp) {
        newRow.timestamp = new Date().toISOString().replace("T", " ").substring(0, 19);
      }
      if (tableColumns.includes("created_at") && !newRow.created_at) {
        newRow.created_at = new Date().toISOString().replace("T", " ").substring(0, 19);
      }

      db[tableName].push(newRow);
      writeDb(db);

      return res.json({ success: true, affectedRows: 1, message: `Successfully inserted record with ID ${newId} into ${tableName}.` });
    }

    // 3. DELETE query
    if (lowerQuery.startsWith("delete from")) {
      const fromMatch = lowerQuery.match(/delete from\s+([a-zA-Z_0-9]+)/);
      if (!fromMatch) {
        return res.status(400).json({ error: "SQL Error: Syntax error near DELETE FROM clause." });
      }
      const tableName = fromMatch[1];
      if (!db[tableName]) {
        return res.status(404).json({ error: `SQL Error: Table '${tableName}' does not exist.` });
      }

      const initialLen = db[tableName].length;
      const whereIdx = lowerQuery.indexOf("where");
      if (whereIdx !== -1) {
        const whereClause = normalizedQuery.substring(whereIdx + 5).trim();
        const eqMatch = whereClause.match(/([a-zA-Z_0-9]+)\s*=\s*['"]?([^'"]+)['"]?/);
        if (eqMatch) {
          const col = eqMatch[1].trim();
          const val = eqMatch[2].trim();
          db[tableName] = db[tableName].filter((r: any) => String(r[col]).toLowerCase() !== val.toLowerCase());
        }
      } else {
        db[tableName] = [];
      }

      writeDb(db);
      return res.json({ success: true, affectedRows: initialLen - db[tableName].length, message: "Records deleted successfully." });
    }

    // 4. UPDATE query
    if (lowerQuery.startsWith("update")) {
      const updateMatch = lowerQuery.match(/update\s+([a-zA-Z_0-9]+)/);
      if (!updateMatch) {
        return res.status(400).json({ error: "SQL Error: Syntax error near UPDATE." });
      }
      const tableName = updateMatch[1];
      if (!db[tableName]) {
        return res.status(404).json({ error: `SQL Error: Table '${tableName}' does not exist.` });
      }

      // Simple set parsing
      const setIdx = lowerQuery.indexOf("set");
      const whereIdx = lowerQuery.indexOf("where");
      if (setIdx === -1) {
        return res.status(400).json({ error: "SQL Error: Missing SET clause." });
      }

      const setClauseEnd = whereIdx !== -1 ? whereIdx : normalizedQuery.length;
      const setClause = normalizedQuery.substring(setIdx + 3, setClauseEnd).trim();
      const setMatch = setClause.match(/([a-zA-Z_0-9]+)\s*=\s*['"]?([^'"]+)['"]?/);

      if (!setMatch) {
        return res.status(400).json({ error: "SQL Error: Unsupported set operations." });
      }

      const setCol = setMatch[1].trim();
      const setVal = setMatch[2].trim();

      let matchCount = 0;
      let filterCol = "";
      let filterVal = "";

      if (whereIdx !== -1) {
        const whereClause = normalizedQuery.substring(whereIdx + 5).trim();
        const eqMatch = whereClause.match(/([a-zA-Z_0-9]+)\s*=\s*['"]?([^'"]+)['"]?/);
        if (eqMatch) {
          filterCol = eqMatch[1].trim();
          filterVal = eqMatch[2].trim();
        }
      }

      db[tableName] = db[tableName].map((r: any) => {
        if (!filterCol || String(r[filterCol]).toLowerCase() === filterVal.toLowerCase()) {
          r[setCol] = setVal;
          matchCount++;
        }
        return r;
      });

      writeDb(db);
      return res.json({ success: true, affectedRows: matchCount, message: `Successfully updated ${matchCount} rows in ${tableName}.` });
    }

    // 5. SHOW TABLES or default list schema
    if (lowerQuery.includes("show tables")) {
      const tables = Object.keys(db).map(t => ({ TableName: t, Columns: Object.keys(db[t][0] || { id: 0 }).join(", "), Rows: db[t].length }));
      return res.json({ success: true, columns: ["TableName", "Columns", "Rows"], rows: tables });
    }

    return res.status(400).json({ error: "Unsupported offline SQL query. Try 'SHOW TABLES' or 'SELECT * FROM users';" });
  } catch (err: any) {
    res.status(500).json({ error: `Database execution error: ${err.message}` });
  }
});

// Fetch system metrics
app.get("/api/system-stats", (req, res) => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memUsage = (usedMem / totalMem) * 100;

  const cpus = os.cpus();
  const cpuModel = cpus[0]?.model || "Intel Core i9 Virtual CPU";
  
  // Real active process counting or default static listing
  const mockProcs = [
    { name: "nova_core.service", pid: 489, cpu: 1.2, ram: "182MB", status: "Running" },
    { name: "fastapi_speech.py", pid: 911, cpu: 0.0, ram: "244MB", status: "Sleeping" },
    { name: "opencv_motion.bin", pid: 1042, cpu: 2.1, ram: "320MB", status: "Monitoring" },
    { name: "sqlite_store.db", pid: 110, cpu: 0.1, ram: "42MB", status: "Listening" },
    { name: "vosk_decoder_en", pid: 301, cpu: 0.0, ram: "890MB", status: "Standby" },
    { name: "nginx_gateway", pid: 88, cpu: 0.4, ram: "32MB", status: "Active" }
  ];

  res.json({
    cpu: {
      model: cpuModel,
      cores: cpus.length,
      usagePercent: Math.min(95, Math.max(10, Math.floor(Math.random() * 20) + 12)), // Realistic fluctuating load
    },
    ram: {
      total: (totalMem / (1024 * 1024 * 1024)).toFixed(2) + " GB",
      used: (usedMem / (1024 * 1024 * 1024)).toFixed(2) + " GB",
      free: (freeMem / (1024 * 1024 * 1024)).toFixed(2) + " GB",
      usagePercent: memUsage.toFixed(1),
    },
    disk: {
      total: "512 GB",
      used: "184 GB",
      free: "328 GB",
      usagePercent: "35.9"
    },
    gpu: {
      model: "NVIDIA RTX 4090 (Virtual DirectAccess)",
      usagePercent: Math.min(100, Math.max(0, Math.floor(Math.random() * 5) + 8)),
      temp: "42°C"
    },
    battery: {
      charging: true,
      percentage: 100
    },
    network: {
      status: "Online",
      pingMs: Math.floor(Math.random() * 15) + 3
    },
    processes: mockProcs
  });
});

// Vite server integrations
async function startServer() {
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
    console.log(`NOVA AI server booting on http://0.0.0.0:${PORT}`);
  });
}

startServer();
