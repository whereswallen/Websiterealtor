import { Queue } from "bullmq";
import IORedis from "ioredis";

const getRedisConnection = () => {
  const url = process.env.REDIS_URL || "redis://localhost:6379";
  return new IORedis(url, { maxRetriesPerRequest: null });
};

export const scrapeQueue = new Queue("scraping", {
  connection: getRedisConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

export const alertQueue = new Queue("alerts", {
  connection: getRedisConnection(),
  defaultJobOptions: {
    attempts: 2,
    removeOnComplete: { count: 50 },
  },
});

// Schedule recurring scrape jobs
export async function setupRecurringJobs() {
  // Clear existing repeatable jobs
  const existing = await scrapeQueue.getRepeatableJobs();
  for (const job of existing) {
    await scrapeQueue.removeRepeatableByKey(job.key);
  }

  // Add recurring scrape jobs
  await scrapeQueue.add(
    "scrape-expired",
    { source: "EXPIREDDOMAINS" },
    { repeat: { pattern: "0 */6 * * *" } }
  );

  await scrapeQueue.add(
    "scrape-godaddy",
    { source: "GODADDY_AUCTION" },
    { repeat: { pattern: "0 */12 * * *" } }
  );

  console.log("Recurring scrape jobs scheduled");
}
