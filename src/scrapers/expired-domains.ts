import * as cheerio from "cheerio";
import { BaseScraper, type ScrapedDomain } from "./base-scraper";

export class ExpiredDomainsScraper extends BaseScraper {
  name = "ExpiredDomains";
  source = "EXPIREDDOMAINS";

  async scrape(): Promise<ScrapedDomain[]> {
    return this.withRetry(async () => {
      // ExpiredDomains.net scraper
      // Note: In production, use Playwright for JS-rendered content
      // and configure proxy rotation
      const response = await fetch("https://www.expireddomains.net/deleted-domains/", {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; DomainResearch/1.0)",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const html = await response.text();
      const $ = cheerio.load(html);
      const domains: ScrapedDomain[] = [];

      $("table.base1 tbody tr").each((_, row) => {
        const cols = $(row).find("td");
        const name = cols.eq(0).text().trim();

        if (name && name.includes(".")) {
          const parts = name.split(".");
          domains.push({
            name,
            tld: `.${parts.slice(1).join(".")}`,
            source: this.source,
            metrics: {
              length: parts[0].length,
              backlinks: parseInt(cols.eq(3).text()) || 0,
              domainAge: parseInt(cols.eq(5).text()) || 0,
            },
          });
        }
      });

      return domains;
    });
  }

  getSchedule(): string {
    return "0 */6 * * *"; // Every 6 hours
  }
}
