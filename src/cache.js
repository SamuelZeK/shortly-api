const Redis = require("ioredis");

const r = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: 2,
  retryStrategy: (times) => {
    if (times > 5) return null;
    return Math.min(times * 200, 2000);
  },
});

r.on("error", (err) => {
  console.error("Redis error:", err.message);
});

module.exports = {
  get: (code) => r.get(`url:${code}`),
  set: (code, original, ttl = 3600) => r.setex(`url:${code}`, ttl, original),
  client: r,
};
