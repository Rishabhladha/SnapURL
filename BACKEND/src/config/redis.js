import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

let hasLoggedOffline = false;

export const createRedisConnection = () => {
  const client = new Redis(REDIS_URL, {
    maxRetriesPerRequest: null, // Required by BullMQ
    enableReadyCheck: true,
    retryStrategy(times) {
      // Back off up to 15 seconds between reconnect attempts
      return Math.min(times * 500, 15000);
    },
  });

  client.on("ready", () => {
    hasLoggedOffline = false;
    console.log("Redis connected and ready");
  });

  client.on("error", (err) => {
    if (!hasLoggedOffline) {
      hasLoggedOffline = true;
      console.warn(
        `[Redis] Unavailable (${err.code || err.message}). Falling back to in-memory / direct MongoDB mode.`
      );
    }
  });

  return client;
};

export const redisClient = createRedisConnection();

export const isRedisReady = () => redisClient.status === "ready";

export const getCache = async (key) => {
  if (!isRedisReady()) return null;
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const setCache = async (key, value, ttlSeconds = 86400) => {
  if (!isRedisReady()) return;
  try {
    await redisClient.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {
    // Cache write failures should never break application flow
  }
};

export const delCache = async (key) => {
  if (!isRedisReady()) return;
  try {
    await redisClient.del(key);
  } catch {
    // Ignore cache invalidation errors when Redis is offline
  }
};
