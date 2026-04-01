import { Worker } from "bullmq";
import IORedis from "ioredis";
import { PrismaClient, type ScrapingSource } from "@prisma/client";
import { getScraper } from "../scrapers";

const db = new PrismaClient();
const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

// Scraping worker
const scrapeWorker = new Worker(
  "scraping",
  async (job) => {
    const { source } = job.data;
    console.log(`[Worker] Starting scrape job for ${source}`);

    const scraper = getScraper(source);
    if (!scraper) {
      throw new Error(`Unknown scraper source: ${source}`);
    }

    const domains = await scraper.scrape();
    console.log(`[Worker] Scraped ${domains.length} domains from ${source}`);

    // Upsert discovered domains
    let saved = 0;
    for (const domain of domains) {
      try {
        await db.discoveredDomain.create({
          data: {
            name: domain.name,
            tld: domain.tld,
            source: domain.source as ScrapingSource,
            expiryDate: domain.expiryDate,
            auctionPrice: domain.auctionPrice,
            auctionEndDate: domain.auctionEndDate,
            metrics: (domain.metrics || {}) as Record<string, string | number | boolean>,
            scrapedAt: new Date(),
          },
        });
        saved++;
      } catch {
        // Skip duplicates or errors
      }
    }

    console.log(`[Worker] Saved ${saved} new domains from ${source}`);

    // Trigger alert matching
    const alerts = await db.alert.findMany({
      where: { isActive: true },
      include: { user: true },
    });

    for (const alert of alerts) {
      const criteria = alert.criteria as Record<string, unknown>;
      const matches = domains.filter((d) => matchesCriteria(d, criteria));

      if (matches.length > 0) {
        await db.alert.update({
          where: { id: alert.id },
          data: { lastTriggeredAt: new Date() },
        });
        console.log(`[Worker] Alert "${alert.name}" matched ${matches.length} domains`);
      }
    }

    return { scraped: domains.length, saved };
  },
  { connection, concurrency: 2 }
);

function matchesCriteria(
  domain: { name: string; tld: string; auctionPrice?: number },
  criteria: Record<string, unknown>
): boolean {
  const keywords = criteria.keywords as string[] | undefined;
  if (keywords?.length) {
    const nameLC = domain.name.toLowerCase();
    if (!keywords.some((k) => nameLC.includes(k.toLowerCase()))) return false;
  }

  const tlds = criteria.tlds as string[] | undefined;
  if (tlds?.length && !tlds.includes(domain.tld)) return false;

  const maxPrice = criteria.maxPrice as number | undefined;
  if (maxPrice && domain.auctionPrice && domain.auctionPrice > maxPrice) return false;

  const minLength = criteria.minLength as number | undefined;
  const maxLength = criteria.maxLength as number | undefined;
  const nameLength = domain.name.split(".")[0].length;
  if (minLength && nameLength < minLength) return false;
  if (maxLength && nameLength > maxLength) return false;

  return true;
}

scrapeWorker.on("completed", (job) => {
  console.log(`[Worker] Job ${job.id} completed`);
});

scrapeWorker.on("failed", (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed:`, err.message);
});

console.log("Scraping worker started");
