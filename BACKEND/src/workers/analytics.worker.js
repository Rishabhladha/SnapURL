import { Worker } from "bullmq";
import geoip from "geoip-lite";
import useragent from "useragent";
import { createRedisConnection, isRedisReady, redisClient } from "../config/redis.js";
import Click from "../models/click.model.js";
import shortUrl from "../models/short_url.model.js";

const BATCH_SIZE = 50;
const FLUSH_INTERVAL_MS = 3000;

let clickBuffer = [];
let clickCountBuffer = new Map();
let workerInstance = null;
let flushTimer = null;

export const flushAnalyticsBuffer = async () => {
  if (clickBuffer.length === 0 && clickCountBuffer.size === 0) return;

  const clicksToInsert = clickBuffer;
  const countsToUpdate = clickCountBuffer;
  clickBuffer = [];
  clickCountBuffer = new Map();

  const tasks = [];

  if (clicksToInsert.length > 0) {
    tasks.push(
      Click.insertMany(clicksToInsert, { ordered: false }).catch((err) =>
        console.error("[Analytics Worker] Batch Click.insertMany failed:", err.message)
      )
    );
  }

  if (countsToUpdate.size > 0) {
    const bulkOps = Array.from(countsToUpdate.entries()).map(([id, count]) => ({
      updateOne: {
        filter: { _id: id },
        update: { $inc: { clicks: count } },
      },
    }));

    tasks.push(
      shortUrl.bulkWrite(bulkOps, { ordered: false }).catch((err) =>
        console.error("[Analytics Worker] Batch shortUrl.bulkWrite failed:", err.message)
      )
    );
  }

  await Promise.all(tasks);
};

const startWorker = () => {
  if (workerInstance) return;

  const workerConnection = createRedisConnection();

  workerInstance = new Worker(
    "click-analytics",
    async (job) => {
      const { shortUrlId, ip, userAgent: uaString, timestamp } = job.data;

      // 1. Offline GeoIP resolution (in-memory MaxMind radix tree, 0 HTTP calls)
      const geo = geoip.lookup(ip);
      const country = geo?.country || "Unknown";
      const city = geo?.city || "Unknown";

      // 2. Offline User-Agent parsing
      const agent = useragent.parse(uaString || "");
      const browser = agent.family || "Unknown";
      const os = agent.os.family || "Unknown";

      // 3. Buffer click document + aggregated counter increment
      clickBuffer.push({
        shortUrl: shortUrlId,
        ipAddress: ip,
        country,
        city,
        browser,
        os,
        timestamp: new Date(timestamp),
      });

      clickCountBuffer.set(shortUrlId, (clickCountBuffer.get(shortUrlId) || 0) + 1);

      if (clickBuffer.length >= BATCH_SIZE) {
        await flushAnalyticsBuffer();
      }
    },
    {
      connection: workerConnection,
      concurrency: 5,
    }
  );

  workerInstance.on("failed", (job, err) => {
    console.error(`[Analytics Worker] Job ${job?.id} failed:`, err.message);
  });

  if (!flushTimer) {
    flushTimer = setInterval(flushAnalyticsBuffer, FLUSH_INTERVAL_MS);
    flushTimer.unref?.();
  }

  console.log("Analytics BullMQ Worker started (batch size: 50, flush interval: 3s)");
};

export const initAnalyticsWorker = () => {
  if (isRedisReady()) {
    startWorker();
  } else {
    redisClient.once("ready", () => {
      startWorker();
    });
  }
};
