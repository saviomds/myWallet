import express from "express";
import fs from "fs";
import path from "path";
import bodyParser from "body-parser";
import cors from "cors";

const app = express();
const PORT = 3000;

const __dirname = path.resolve();
const dbPath = path.join(__dirname, "database.json");

// --- Helper functions ---
function readDB() {
  const data = fs.readFileSync(dbPath, "utf8");
  return JSON.parse(data);
}

function writeDB(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf8");
}

// --- Middleware ---
app.use(express.json()); // <-- must be before routes
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public"))); // serves all static files (CSS, JS, images, HTML)

// --- Page Routes (so you can access by name, not .html path) ---
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

app.get("/cards", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "cards.html"));
});

app.get("/deposit", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "deposit.html"));
});

app.get("/bills", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "bills.html"));
});

// --- API ROUTES ---
// TASKS
// Get all tasks for a user
// --- TASKS ---

// Get all tasks for a user
app.get("/api/tasks/:userId", (req, res) => {
  const db = readDB();
  const userId = parseInt(req.params.userId);

  if (!db.tasks) db.tasks = [];
  const tasks = db.tasks.filter((t) => t.userId === userId);

  res.json({ tasks });
});

// Add task for a user
app.post("/api/tasks/:userId", (req, res) => {
  const db = readDB();
  const userId = parseInt(req.params.userId);
  const { title, description, subtasks, status } = req.body;

  if (!title || title.trim() === "") {
    return res.status(400).json({ error: "Title is required" });
  }

  if (!db.tasks) db.tasks = [];

  const id = db.tasks.length ? db.tasks[db.tasks.length - 1].id + 1 : 1;

  const newTask = {
    id,
    userId,
    title: title.trim(),
    description: description || "",
    status: status || "pending",
    subtasks: Array.isArray(subtasks) ? subtasks : [],
    date: new Date().toISOString(),
  };

  db.tasks.push(newTask);
  writeDB(db);

  res.json({ task: newTask });
});

// Delete task
app.delete("/api/tasks/:id", (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id);

  if (!db.tasks) db.tasks = [];

  const index = db.tasks.findIndex((t) => t.id === id);
  if (index === -1) return res.status(404).json({ error: "Task not found" });

  db.tasks.splice(index, 1);
  writeDB(db);

  res.json({ message: "Task deleted" });
});

// LOGIN
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  const db = readDB();
  const user = db.users.find(
    (u) => u.username === username && u.password === password
  );

  if (!user) return res.status(401).json({ message: "Invalid credentials" });
  res.json({ user });
});

// BALANCE
app.get("/api/balance/:userId", (req, res) => {
  const db = readDB();
  const user = db.users.find((u) => u.id == req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ balance: user.balance });
});

// TRANSACTIONS
app.get("/api/transactions/:userId", (req, res) => {
  const db = readDB();
  const user = db.users.find((u) => u.id == req.params.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ transactions: user.transactions || [] });
});

// DASHBOARD
app.get("/api/dashboard", (req, res) => {
  const db = readDB();
  const user = db.users[0];
  res.json({ user, transactions: db.transactions });
});

// CARDS
app.get("/api/cards", (req, res) => {
  const db = readDB();
  res.json({ cards: db.cards });
});

// BILLS
app.get("/api/bills", (req, res) => {
  const db = readDB();
  res.json({ bills: db.bills });
});

// DEPOSIT
app.post("/api/deposit/:userId", (req, res) => {
  const { amount, title, status } = req.body;
  const db = readDB();

  const user = db.users.find((u) => u.id === parseInt(req.params.userId));
  if (!user) return res.status(404).json({ error: "User not found" });

  const depositAmount = parseFloat(amount);
  if (isNaN(depositAmount) || depositAmount <= 0)
    return res.status(400).json({ error: "Invalid amount" });

  user.balance += depositAmount;

  if (!user.transactions) user.transactions = [];
  user.transactions.push({
    type: "income",
    desc: title,
    amount: depositAmount,
    status: status,
    date: new Date().toISOString(),
  });

  if (!db.transactions) db.transactions = [];
  db.transactions.push({
    userId: user.id,
    title: title,
    amount: depositAmount,
    status: status,
    date: new Date().toISOString(),
  });

  writeDB(db);
  res.json({ balance: user.balance, transactions: user.transactions });
});
app.delete("/api/transaction/:userId/:index", (req, res) => {
  const userId = parseInt(req.params.userId);
  const idx = parseInt(req.params.index);
  const db = readDB();

  const user = db.users.find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  if (!user.transactions || idx < 0 || idx >= user.transactions.length) {
    return res.status(400).json({ error: "Invalid transaction index" });
  }

  // Remove from user transactions
  user.transactions.splice(idx, 1);

  // Also remove from global list if exists
  if (db.transactions) {
    const globalIndex = db.transactions.findIndex(
      (t) => t.userId === userId && t.date === user.transactions[idx]?.date
    );
    if (globalIndex !== -1) db.transactions.splice(globalIndex, 1);
  }

  writeDB(db);
  res.json({ message: "Transaction deleted successfully" });
});

// DELETE transaction
app.delete("/api/transaction/:index", (req, res) => {
  const idx = parseInt(req.params.index);
  const db = readDB();

  if (isNaN(idx) || idx < 0 || idx >= db.transactions.length) {
    return res.status(400).json({ error: "Invalid index" });
  }

  db.transactions.splice(idx, 1);
  writeDB(db);

  res.json({ message: "Transaction deleted" });
});

// --- Fallback for unknown routes (optional, shows 404 page) ---
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, "public", "404.html"));
});

// --- Start server ---
app.listen(PORT, () =>
  console.log(`✅ Server running at: http://localhost:${PORT}`)
);
