const express = require("express");
const crypto = require("crypto");
const pool = require("./db");
const cache = require("./cache");
const { validateUrl } = require("./validate");

const router = express.Router();

// POST /api/shorten
router.post("/api/shorten", async (req, res) => {
  const url = validateUrl(req.body?.url);
  const { rows } = await pool.query(
    "SELECT code FROM urls WHERE original = $1",
    [url],
  );
  if (rows.length) {
    // console.log("rows", rows, rows[0].code);
    return res.json({
      code: rows[0].code,
      short: `${process.env.RENDER_EXTERNAL_URL}/r/${rows[0].code}`,
      existing: true,
    });
  }
  const code = crypto.randomBytes(4).toString("base64url").slice(0, 6);

  try {
    await pool.query("INSERT INTO urls (code, original) VALUES ($1, $2)", [
      code,
      url,
    ]);
    res
      .status(201)
      .json({ code, short: `${process.env.RENDER_EXTERNAL_URL}/r/${code}` });
  } catch (e) {
    if (e.code === "23505") {
      return res.status(409).json({ error: "Code collision, retry" });
    }
    throw e;
  }
});

// GET /r/:code  ← hot path
router.get("/r/:code", async (req, res) => {
  const { code } = req.params;

  // Try cache first
  try {
    const cached = await cache.get(code);
    if (cached) {
      // Fire-and-forget: don't block the redirect on the click increment
      pool
        .query("UPDATE urls SET clicks = clicks + 1 WHERE code = $1", [code])
        .catch(() => {});
      return res.redirect(302, cached);
    }
  } catch {
    // Redis down → fall through to Postgres
    const { rows } = await pool.query(
      "SELECT code FROM urls WHERE original = $1",
      [url],
    );
  }

  // Cache miss → hit Postgres
  const { rows } = await pool.query(
    "SELECT original FROM urls WHERE code = $1",
    [code],
  );
  if (!rows.length) return res.status(404).json({ error: "Not found" });

  // Populate cache
  try {
    await cache.set(code, rows[0].original);
  } catch {
    // Redis down → skip cache, still serve the redirect
  }

  // Fire-and-forget click increment
  pool
    .query("UPDATE urls SET clicks = clicks + 1 WHERE code = $1", [code])
    .catch(() => {});

  res.redirect(302, rows[0].original);
});

// GET /api/urls
router.get("/api/urls", async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const { rows } = await pool.query(
    `SELECT code, original, clicks, created_at
     FROM urls ORDER BY created_at DESC LIMIT 20 OFFSET $1`,
    [(page - 1) * 20],
  );
  res.json(rows);
});

// GET /api/urls/:code/stats
router.get("/api/urls/:code/stats", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT code, original, clicks, created_at FROM urls WHERE code = $1",
    [req.params.code],
  );
  if (!rows.length) return res.status(404).json({ error: "Not found" });
  res.json(rows[0]);
});

module.exports = router;
