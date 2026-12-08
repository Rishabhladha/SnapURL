import rateLimit, { MemoryStore } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { isRedisReady, redisClient } from "../config/redis.js";

/**
 * Dynamic store that uses distributed Redis when connected,
 * and seamlessly falls back to in-memory rate limiting when Redis is offline.
 */
const createAdaptiveStore = (prefix) => {
  const memoryStore = new MemoryStore();
  const redisStore = new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
    prefix: `rl:${prefix}:`,
  });

  return {
    init(options) {
      memoryStore.init(options);
      if (typeof redisStore.init === "function") {
        redisStore.init(options);
      }
    },
    async increment(key) {
      if (isRedisReady()) {
        try {
          return await redisStore.increment(key);
        } catch {
          return memoryStore.increment(key);
        }
      }
      return memoryStore.increment(key);
    },
    async decrement(key) {
      if (isRedisReady()) {
        try {
          return await redisStore.decrement(key);
        } catch {
          return memoryStore.decrement(key);
        }
      }
      return memoryStore.decrement(key);
    },
    async resetKey(key) {
      if (isRedisReady()) {
        try {
          return await redisStore.resetKey(key);
        } catch {
          return memoryStore.resetKey(key);
        }
      }
      return memoryStore.resetKey(key);
    },
  };
};

const createLimiter = ({ windowMs, max, prefix, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: createAdaptiveStore(prefix),
    message: {
      success: false,
      message,
    },
  });

// Lenient limiter for public redirects (120 req/min per IP)
export const redirectLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 120,
  prefix: "redirect",
  message: "Too many redirect requests. Please slow down.",
});

// Moderate limiter for URL creation (20 req/min per IP)
export const createUrlLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 20,
  prefix: "create",
  message: "Too many URLs created. Please wait a minute before trying again.",
});

// Strict limiter for auth & OTP endpoints (10 req/15min per IP)
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  prefix: "auth",
  message: "Too many authentication attempts. Please try again after 15 minutes.",
});

// General API limiter for dashboard/analytics/user routes (100 req/min per IP)
export const apiLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 100,
  prefix: "api",
  message: "Too many API requests. Please slow down.",
});
