import { Queue } from "bullmq";
import { isRedisReady, redisClient } from "../config/redis.js";

let analyticsQueue = null;

const getQueue = () => {
  if (!isRedisReady()) return null;
  if (!analyticsQueue) {
    analyticsQueue = new Queue("click-analytics", {
      connection: redisClient,
    });
  }
  return analyticsQueue;
};

/**
 * Push a raw click event to the BullMQ Redis queue (< 1ms).
 * Returns true if queued, or false if Redis is offline (caller falls back to direct write).
 */
export const enqueueClickEvent = async (payload) => {
  const queue = getQueue();
  if (!queue) return false;

  try {
    await queue.add("track-click", payload, {
      removeOnComplete: true,
      removeOnFail: 5000,
    });
    return true;
  } catch (err) {
    console.error("[Analytics Queue] Push failed, falling back:", err.message);
    return false;
  }
};
