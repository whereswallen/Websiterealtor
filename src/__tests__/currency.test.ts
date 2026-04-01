import { describe, it, expect } from "vitest";
import { convertCurrency, formatCurrencyWithCode, getExchangeRate, getSupportedCurrencies } from "@/lib/currency";

describe("Currency Conversion", () => {
  it("returns same amount for same currency", () => {
    expect(convertCurrency(100, "USD", "USD")).toBe(100);
    expect(convertCurrency(100, "CAD", "CAD")).toBe(100);
  });

  it("converts USD to CAD (should be more CAD)", () => {
    const cad = convertCurrency(100, "USD", "CAD");
    expect(cad).toBeGreaterThan(100);
  });

  it("converts CAD to USD (should be less USD)", () => {
    const usd = convertCurrency(100, "CAD", "USD");
    expect(usd).toBeLessThan(100);
  });

  it("round-trips roughly preserve value", () => {
    const original = 100;
    const cad = convertCurrency(original, "USD", "CAD");
    const backToUsd = convertCurrency(cad, "CAD", "USD");
    expect(Math.abs(backToUsd - original)).toBeLessThan(1);
  });
});

describe("Currency Formatting", () => {
  it("formats USD correctly", () => {
    const formatted = formatCurrencyWithCode(1234.56, "USD");
    expect(formatted).toContain("1,234");
  });

  it("formats CAD correctly", () => {
    const formatted = formatCurrencyWithCode(1234.56, "CAD");
    expect(formatted).toContain("1,234");
    expect(formatted).toContain("CA");
  });
});

describe("Supported Currencies", () => {
  it("includes USD and CAD", () => {
    const currencies = getSupportedCurrencies();
    const codes = currencies.map((c) => c.code);
    expect(codes).toContain("USD");
    expect(codes).toContain("CAD");
  });

  it("has symbols for all currencies", () => {
    const currencies = getSupportedCurrencies();
    for (const c of currencies) {
      expect(c.symbol.length).toBeGreaterThan(0);
    }
  });
});

describe("Exchange Rates", () => {
  it("returns 1 for same currency", () => {
    expect(getExchangeRate("USD", "USD")).toBe(1);
  });

  it("returns valid rates", () => {
    const rate = getExchangeRate("USD", "CAD");
    expect(rate).toBeGreaterThan(1);
    expect(rate).toBeLessThan(2);
  });
});
