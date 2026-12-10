require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");
const cache = require("./cache");
const routes = require("./routes");

const app = express();

app.use(cors());

// Middleware (order matters: parsers before routes)
app.use(express.json({ limit: "1mb" }));
app.use(routes);

// Health check
app.get("/healthz", (req, res) => res.json({ status: "ok" }));

// 404 handler
app.use((req, res) => res.status(404).json({ error: "Not found" }));

// Error handler (must be last, 4-arg signature)
app.use((err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ${err.message}`);
  res.status(err.status || 500).json({ error: err.message });
});

const PORT = process.env.PORT || 8000;
const server = app.listen(PORT, () => {
  console.log(`shortly-api listening on :${PORT}`);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  server.close();
  await pool.end();
  cache.client.disconnect();
  process.exit(0);
});

module.exports = app;
