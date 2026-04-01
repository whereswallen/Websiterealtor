import { BaseScraper, type ScrapedDomain } from "./base-scraper";
import { ExpiredDomainsScraper } from "./expired-domains";
import { GoDaddyAuctionsScraper } from "./godaddy-auctions";

export type { ScrapedDomain };

// Registry of all available scrapers
const scraperRegistry: Record<string, () => BaseScraper> = {
  EXPIREDDOMAINS: () => new ExpiredDomainsScraper(),
  GODADDY_AUCTION: () => new GoDaddyAuctionsScraper(),
};

export function getScraper(source: string): BaseScraper | null {
  const factory = scraperRegistry[source];
  return factory ? factory() : null;
}

export function getAllScrapers(): BaseScraper[] {
  return Object.values(scraperRegistry).map((factory) => factory());
}

export function getScraperSources(): string[] {
  return Object.keys(scraperRegistry);
}
