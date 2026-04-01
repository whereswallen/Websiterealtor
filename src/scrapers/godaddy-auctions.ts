import * as cheerio from "cheerio";
import { BaseScraper, type ScrapedDomain } from "./base-scraper";

export class GoDaddyAuctionsScraper extends BaseScraper {
  name = "GoDaddyAuctions";
  source = "GODADDY_AUCTION";
  protected rateLimitMs = 3000;

  async scrape(): Promise<ScrapedDomain[]> {
    return this.withRetry(async () => {
      // GoDaddy Auctions API / scraper
      // In production, this would use their API or Playwright
      const response = await fetch("https://auctions.godaddy.com/trpSearchResults.aspx", {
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

      $(".srRow").each((_, row) => {
        const name = $(row).find(".domainName").text().trim();
        const priceText = $(row).find(".price").text().replace(/[^0-9.]/g, "");
        const endDateText = $(row).find(".endDate").text().trim();

        if (name && name.includes(".")) {
          const parts = name.split(".");
          domains.push({
            name,
            tld: `.${parts.slice(1).join(".")}`,
            source: this.source,
            auctionPrice: parseFloat(priceText) || undefined,
            auctionEndDate: endDateText ? new Date(endDateText) : undefined,
            metrics: {
              length: parts[0].length,
              bidCount: parseInt($(row).find(".bids").text()) || 0,
            },
          });
        }
      });

      return domains;
    });
  }

  getSchedule(): string {
    return "0 */12 * * *"; // Every 12 hours
  }
}
