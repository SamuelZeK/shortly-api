const Redis = require("ioredis");

const r = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: process.env.REDIS_PORT || 6379,
  lazyConnect: true,
  maxRetriesPerRequest: 2,
});

r.on("error", (err) => {
  console.error("Redis error:", err.message);
});

module.exports = {
  get: (code) => r.get(`url:${code}`),
  set: (code, original, ttl = 3600) => r.setex(`url:${code}`, ttl, original),
  client: r,
};
