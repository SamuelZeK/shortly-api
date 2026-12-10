const Redis = require("ioredis");

const r =
  process.env.REDIS_URL == "localhost"
    ? new Redis({
        host: process.env.REDIS_URL || "localhost",
        port: process.env.REDIS_PORT || 6379,
        lazyConnect: true,
        maxRetriesPerRequest: 2,
      })
    : new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: 2,
        retryStrategy: (times) => {
          if (times > 5) return null;
          return Math.min(times * 200, 2000);
        },
      });
// console.log("What is 'r'", r);
r.on("error", (err) => {
  console.error("Redis error:", err.message);
});

module.exports = {
  get: (code) => {
    console.log("retrieved from cache");
    r.get(`url:${code}`);
  },
  set: (code, original, ttl = 3600) => {
    console.log("saved to cache");
    r.setex(`url:${code}`, ttl, original);
  },
  client: r,
};
