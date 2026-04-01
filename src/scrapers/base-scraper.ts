export interface ScrapedDomain {
  name: string;
  tld: string;
  source: string;
  expiryDate?: Date;
  auctionPrice?: number;
  auctionEndDate?: Date;
  metrics?: Record<string, unknown>;
}

export abstract class BaseScraper {
  abstract name: string;
  abstract source: string;

  protected rateLimitMs: number = 2000;
  protected maxRetries: number = 3;

  abstract scrape(): Promise<ScrapedDomain[]>;

  protected async delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  protected async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        const result = await fn();
        await this.delay(this.rateLimitMs);
        return result;
      } catch (error) {
        lastError = error as Error;
        const backoff = Math.pow(2, attempt) * 1000;
        console.error(`[${this.name}] Attempt ${attempt + 1} failed, retrying in ${backoff}ms:`, error);
        await this.delay(backoff);
      }
    }
    throw lastError;
  }

  getSchedule(): string {
    return "0 */6 * * *"; // Every 6 hours by default
  }
}
