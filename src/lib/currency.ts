/**
 * Multi-Currency Support (CAD/USD)
 *
 * Exchange rates updated periodically. Default display currency
 * can be set per user in settings.
 */

export type CurrencyCode = "USD" | "CAD" | "GBP" | "EUR" | "AUD";

// Fallback exchange rates (USD base). In production, fetch from an API.
const EXCHANGE_RATES: Record<CurrencyCode, number> = {
  USD: 1.0,
  CAD: 1.38,
  GBP: 0.79,
  EUR: 0.92,
  AUD: 1.55,
};

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: "$",
  CAD: "CA$",
  GBP: "£",
  EUR: "€",
  AUD: "A$",
};

const CURRENCY_NAMES: Record<CurrencyCode, string> = {
  USD: "US Dollar",
  CAD: "Canadian Dollar",
  GBP: "British Pound",
  EUR: "Euro",
  AUD: "Australian Dollar",
};

/**
 * Convert amount from one currency to another
 */
export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode
): number {
  if (from === to) return amount;
  // Convert to USD first, then to target
  const usdAmount = amount / EXCHANGE_RATES[from];
  return Math.round(usdAmount * EXCHANGE_RATES[to] * 100) / 100;
}

/**
 * Format currency with proper symbol and locale
 */
export function formatCurrencyWithCode(
  amount: number,
  currency: CurrencyCode = "USD"
): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Get all supported currencies for dropdowns
 */
export function getSupportedCurrencies(): Array<{
  code: CurrencyCode;
  name: string;
  symbol: string;
}> {
  return Object.entries(CURRENCY_NAMES).map(([code, name]) => ({
    code: code as CurrencyCode,
    name,
    symbol: CURRENCY_SYMBOLS[code as CurrencyCode],
  }));
}

/**
 * Get exchange rate between two currencies
 */
export function getExchangeRate(from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return 1;
  const fromRate = EXCHANGE_RATES[from];
  const toRate = EXCHANGE_RATES[to];
  return Math.round((toRate / fromRate) * 10000) / 10000;
}
