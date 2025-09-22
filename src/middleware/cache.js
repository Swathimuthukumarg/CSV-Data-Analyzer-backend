const { createClient } = require("redis");
let redisClient;
if (process.env.USE_REDIS === "true") {
  redisClient = createClient({
    url: `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`,
  });
  redisClient.connect().catch(console.error);
}

const memCache = new Map();

function cacheMiddleware(ttlSeconds = 30) {
  return async (req, res, next) => {
    if (req.method !== "GET") return next();
    const key = `${req.user?.id || "anon"}:${req.originalUrl}`;

    try {
      if (redisClient && process.env.USE_REDIS === "true") {
        const cached = await redisClient.get(key);
        if (cached) return res.json(JSON.parse(cached));
      } else {
        const entry = memCache.get(key);
        if (entry && entry.expire > Date.now()) return res.json(entry.value);
      }
      // capture response
      const originalJson = res.json.bind(res);
      res.json = (body) => {
        const str = JSON.stringify(body);
        if (redisClient && process.env.USE_REDIS === "true") {
          redisClient.setEx(key, ttlSeconds, str).catch(() => {});
        } else {
          memCache.set(key, {
            value: body,
            expire: Date.now() + ttlSeconds * 1000,
          });
        }
        return originalJson(body);
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = cacheMiddleware;
