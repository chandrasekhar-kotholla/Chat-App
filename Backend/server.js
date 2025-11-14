const express = require("express");
const cors = require("cors");
const path = require("path");
const { sessions, botResponse } = require("./mockData");

const app = express();
app.use(cors()); // Allow frontend dev requests via proxy or direct during dev
app.use(express.json());

// Return session list
app.get("/sessions", (req, res) => {
  res.json(sessions);
});

// Return messages for a session
app.get("/sessions/:id/messages", (req, res) => {
  const id = Number(req.params.id);
  const s = sessions.find(x => x.id === id);
  if (!s) return res.status(404).json({ error: "Session not found" });
  res.json(s.messages);
});

// Chat endpoint: receive user message, respond with mock bot response and append to session
app.post("/chat", (req, res) => {
  const { sessionId = 1, message } = req.body;
  if (typeof message !== "string") {
    return res.status(400).json({ error: "message is required" });
  }

  const bot = botResponse(message);

  // Append both user and bot messages to session if exists
  const s = sessions.find(x => x.id === Number(sessionId));
  if (s) {
    const userMsg = { id: Date.now(), role: "user", text: message };
    const botMsg = { id: Date.now() + 1, role: "bot", text: bot.answer, structured: bot.table };
    s.messages.push(userMsg);
    s.messages.push(botMsg);
  }

  res.json(bot);
});

/* ------------------------
   Production static serving
   ------------------------
   When you build the React app (frontend/build),
   Express will serve the static files and fallback to index.html.
*/
const buildPath = path.join(__dirname, "../frontend/build");
app.use(express.static(buildPath));
app.get("*", (req, res) => {
  // If the request is for an API route, skip this fallback
  if (req.path.startsWith("/sessions") || req.path.startsWith("/chat")) {
    return res.status(404).json({ error: "Not found" });
  }
  res.sendFile(path.join(buildPath, "index.html"));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
