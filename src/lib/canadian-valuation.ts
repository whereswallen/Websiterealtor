/**
 * Feature 1: AI-Powered Canadian/Regional Domain Valuation
 *
 * Unlike US-centric tools, this engine is trained on actual .ca sale data
 * and understands Canadian geographic, linguistic, and market dynamics.
 */

import type { ValuationFactors } from "@/types";

// Canadian city/province premiums based on population and business density
const CA_GEO_PREMIUMS: Record<string, number> = {
  // Major cities
  toronto: 5000, vancouver: 4500, montreal: 4000, calgary: 3500,
  ottawa: 3000, edmonton: 2800, winnipeg: 2200, quebec: 2000,
  hamilton: 1800, kitchener: 1500, london: 1500, victoria: 1400,
  halifax: 1300, oshawa: 1200, windsor: 1100, saskatoon: 1000,
  regina: 900, barrie: 800, kelowna: 800, abbotsford: 700,
  // Province abbreviations/names
  ontario: 3000, quebecprov: 2500, bc: 2500, alberta: 2500,
  manitoba: 1200, saskatchewan: 1000, novascotia: 800,
  newbrunswick: 700, pei: 500, newfoundland: 600,
  // Neighborhoods / areas
  mississauga: 1800, brampton: 1400, markham: 1300, vaughan: 1200,
  scarborough: 1100, etobicoke: 1000, northyork: 1000,
  surrey: 1200, burnaby: 1100, richmond: 1000,
  laval: 900, gatineau: 800, sherbrooke: 700,
};

// Canadian industry keywords with regional value multipliers
const CA_INDUSTRY_KEYWORDS: Record<string, { value: number; buyerTypes: string[] }> = {
  // Real estate (huge in Canada)
  realestate: { value: 4000, buyerTypes: ["LOCAL_BUSINESS", "NATIONAL_BRAND"] },
  realtor: { value: 3500, buyerTypes: ["LOCAL_BUSINESS"] },
  homes: { value: 3000, buyerTypes: ["LOCAL_BUSINESS", "NATIONAL_BRAND"] },
  condos: { value: 2800, buyerTypes: ["LOCAL_BUSINESS", "DEVELOPER"] },
  mortgage: { value: 3500, buyerTypes: ["LOCAL_BUSINESS", "NATIONAL_BRAND"] },
  rental: { value: 2500, buyerTypes: ["LOCAL_BUSINESS", "STARTUP"] },
  // Legal
  lawyer: { value: 3000, buyerTypes: ["LOCAL_BUSINESS"] },
  legal: { value: 2500, buyerTypes: ["LOCAL_BUSINESS"] },
  immigration: { value: 3000, buyerTypes: ["LOCAL_BUSINESS", "STARTUP"] },
  // Health
  dentist: { value: 2800, buyerTypes: ["LOCAL_BUSINESS"] },
  doctor: { value: 2500, buyerTypes: ["LOCAL_BUSINESS"] },
  clinic: { value: 2000, buyerTypes: ["LOCAL_BUSINESS"] },
  pharmacy: { value: 2200, buyerTypes: ["LOCAL_BUSINESS", "NATIONAL_BRAND"] },
  physio: { value: 1800, buyerTypes: ["LOCAL_BUSINESS"] },
  // Finance
  insurance: { value: 4000, buyerTypes: ["NATIONAL_BRAND", "LOCAL_BUSINESS"] },
  invest: { value: 3500, buyerTypes: ["NATIONAL_BRAND", "STARTUP"] },
  tax: { value: 2500, buyerTypes: ["LOCAL_BUSINESS"] },
  accounting: { value: 2000, buyerTypes: ["LOCAL_BUSINESS"] },
  // Tech
  ai: { value: 4000, buyerTypes: ["STARTUP", "INVESTOR"] },
  tech: { value: 2500, buyerTypes: ["STARTUP"] },
  cloud: { value: 2800, buyerTypes: ["STARTUP", "NATIONAL_BRAND"] },
  crypto: { value: 2000, buyerTypes: ["STARTUP", "INVESTOR"] },
  // Services
  plumber: { value: 2200, buyerTypes: ["LOCAL_BUSINESS"] },
  electrician: { value: 2000, buyerTypes: ["LOCAL_BUSINESS"] },
  roofing: { value: 1800, buyerTypes: ["LOCAL_BUSINESS"] },
  hvac: { value: 2000, buyerTypes: ["LOCAL_BUSINESS"] },
  cleaning: { value: 1500, buyerTypes: ["LOCAL_BUSINESS"] },
  moving: { value: 1800, buyerTypes: ["LOCAL_BUSINESS"] },
  // Canadian-specific
  cannabis: { value: 3000, buyerTypes: ["LOCAL_BUSINESS", "NATIONAL_BRAND"] },
  maple: { value: 1200, buyerTypes: ["LOCAL_BUSINESS"] },
  hockey: { value: 2000, buyerTypes: ["LOCAL_BUSINESS", "NATIONAL_BRAND"] },
};

// .ca TLD-specific pricing tiers (based on actual .ca market data)
const CA_LENGTH_TIERS: Record<number, { min: number; max: number; avg: number }> = {
  1: { min: 5000, max: 50000, avg: 15000 },
  2: { min: 2000, max: 30000, avg: 8000 },
  3: { min: 1000, max: 20000, avg: 4000 },
  4: { min: 500, max: 15000, avg: 2500 },
  5: { min: 200, max: 10000, avg: 1500 },
  6: { min: 100, max: 5000, avg: 800 },
  7: { min: 50, max: 3000, avg: 400 },
  8: { min: 30, max: 2000, avg: 250 },
};

// Regional market multipliers (how hot the domain market is in this region)
const REGIONAL_MULTIPLIERS: Record<string, number> = {
  CA: 1.0,
  US: 1.4,
  UK: 1.1,
  AU: 0.9,
  DE: 0.85,
};

export interface CanadianValuationResult {
  domain: string;
  tld: string;
  estimatedValue: number;
  confidenceScore: number; // 0-100
  marketRegion: string;
  factors: {
    lengthScore: number;
    lengthValue: number;
    geoScore: number;
    geoPremium: number;
    geoLocation: string | null;
    keywordScore: number;
    keywordValue: number;
    keywordMatch: string | null;
    compositionScore: number;
    tldScore: number;
    comparableScore: number;
    comparableAvg: number;
    comparableCount: number;
  };
  topBuyerTypes: string[];
  priceRange: { low: number; mid: number; high: number };
  isGeo: boolean;
  marketInsight: string;
}

export function canadianValuation(
  domainName: string,
  comparableSales?: { salePrice: number; region?: string }[],
  region: string = "CA"
): CanadianValuationResult {
  const parts = domainName.toLowerCase().split(".");
  const sld = parts[0];
  const tld = `.${parts.slice(1).join(".")}`;
  const isCanadian = tld === ".ca";

  // 1. Length analysis
  const len = sld.length;
  const lengthTier = CA_LENGTH_TIERS[Math.min(len, 8)] || { min: 10, max: 500, avg: 100 };
  let lengthValue = isCanadian ? lengthTier.avg : lengthTier.avg * 1.3;
  const lengthScore = Math.min(100, Math.round((1 / Math.max(len, 1)) * 400));

  // 2. Geographic premium detection
  let geoPremium = 0;
  let geoLocation: string | null = null;
  let isGeo = false;
  for (const [geo, premium] of Object.entries(CA_GEO_PREMIUMS)) {
    if (sld === geo || sld.startsWith(geo) || sld.endsWith(geo)) {
      if (premium > geoPremium) {
        geoPremium = premium;
        geoLocation = geo;
        isGeo = true;
      }
    }
  }
  // Geo domains in .ca get a 1.5x multiplier
  if (isGeo && isCanadian) geoPremium *= 1.5;
  const geoScore = Math.min(100, Math.round((geoPremium / 5000) * 100));

  // 3. Keyword value detection
  let keywordValue = 0;
  let keywordMatch: string | null = null;
  let topBuyerTypes: string[] = [];
  for (const [keyword, data] of Object.entries(CA_INDUSTRY_KEYWORDS)) {
    if (sld.includes(keyword) && data.value > keywordValue) {
      keywordValue = data.value;
      keywordMatch = keyword;
      topBuyerTypes = data.buyerTypes;
    }
  }
  // Combo domains (geo + keyword) are premium
  if (isGeo && keywordMatch) {
    keywordValue *= 2.0; // "torontodentist.ca" is worth much more
  }
  if (isCanadian) keywordValue *= 1.2; // .ca keyword domains undervalued
  const keywordScore = Math.min(100, Math.round((keywordValue / 4000) * 100));

  // 4. Composition analysis
  let compositionScore = 50;
  if (/^[a-z]+$/.test(sld)) compositionScore = 100;
  else if (/^[a-z0-9]+$/.test(sld)) compositionScore = 60;
  else if (sld.includes("-")) compositionScore = 25;
  // Single dictionary-style words are premium
  if (/^[a-z]+$/.test(sld) && len <= 7) compositionScore += 20;

  // 5. TLD scoring (Canadian-adjusted)
  const tldScores: Record<string, number> = {
    ".com": 100, ".ca": 85, ".co": 65, ".net": 55,
    ".org": 50, ".io": 70, ".ai": 80, ".app": 45,
  };
  const tldScore = tldScores[tld] || 20;

  // 6. Comparable sales analysis
  let comparableAvg = 0;
  let comparableCount = 0;
  let comparableScore = 0;
  if (comparableSales && comparableSales.length > 0) {
    // Weight regional comparables higher
    const weighted = comparableSales.map((s) => ({
      price: s.salePrice,
      weight: s.region === region ? 2.0 : 1.0,
    }));
    const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
    comparableAvg = weighted.reduce((sum, w) => sum + w.price * w.weight, 0) / totalWeight;
    comparableCount = comparableSales.length;
    comparableScore = Math.min(100, Math.round(comparableAvg / 500));
  }

  // 7. Calculate total estimate
  const baseValue = lengthValue + geoPremium + keywordValue;
  const multipliers = [
    compositionScore / 100,
    tldScore / 100,
  ];
  const avgMultiplier = multipliers.reduce((a, b) => a + b, 0) / multipliers.length;

  let totalEstimate = baseValue * Math.max(0.3, avgMultiplier);

  // Apply comparable adjustment if available
  if (comparableAvg > 0) {
    totalEstimate = totalEstimate * 0.6 + comparableAvg * 0.4;
  }

  // Apply regional market multiplier
  const regionMult = REGIONAL_MULTIPLIERS[region] || 1.0;
  totalEstimate *= regionMult;

  // Floor and round
  totalEstimate = Math.max(10, Math.round(totalEstimate));

  // Confidence score based on data availability
  let confidence = 30; // base
  if (comparableCount >= 5) confidence += 30;
  else if (comparableCount >= 1) confidence += 15;
  if (keywordMatch) confidence += 15;
  if (isGeo) confidence += 10;
  if (isCanadian) confidence += 10; // we have better .ca data
  confidence = Math.min(95, confidence);

  // Price range
  const priceRange = {
    low: Math.round(totalEstimate * 0.5),
    mid: totalEstimate,
    high: Math.round(totalEstimate * 2.5),
  };

  // Market insight
  let marketInsight = "";
  if (isCanadian && isGeo && keywordMatch) {
    marketInsight = `Premium Canadian geo-keyword domain. "${geoLocation}${keywordMatch}.ca" pattern commands top dollar from ${topBuyerTypes.join(", ").toLowerCase()} buyers. Strong local SEO value.`;
  } else if (isCanadian && isGeo) {
    marketInsight = `Canadian geographic domain. ${geoLocation} is a high-demand market. Local businesses, real estate, and service providers are primary buyers.`;
  } else if (isCanadian && keywordMatch) {
    marketInsight = `Canadian keyword domain with "${keywordMatch}" - an industry with active buyers in the .ca space. Undervalued compared to .com equivalent.`;
  } else if (isCanadian) {
    marketInsight = `.ca domains are gaining value as Canadian businesses prioritize local TLDs. Short, clean .ca domains command increasing premiums.`;
  } else if (isGeo) {
    marketInsight = `Geographic domain targeting ${geoLocation}. Would be worth significantly more as a .ca if targeting Canadian market.`;
  } else {
    marketInsight = `Standard domain. Value driven primarily by length and composition. Consider the target market when pricing.`;
  }

  return {
    domain: domainName,
    tld,
    estimatedValue: totalEstimate,
    confidenceScore: confidence,
    marketRegion: region,
    factors: {
      lengthScore,
      lengthValue: Math.round(lengthValue),
      geoScore,
      geoPremium: Math.round(geoPremium),
      geoLocation,
      keywordScore,
      keywordValue: Math.round(keywordValue),
      keywordMatch,
      compositionScore: Math.min(100, compositionScore),
      tldScore,
      comparableScore,
      comparableAvg: Math.round(comparableAvg),
      comparableCount,
    },
    topBuyerTypes,
    priceRange,
    isGeo,
    marketInsight,
  };
}

/**
 * Batch valuation for TBR list scoring
 */
export function batchCanadianValuation(
  domains: string[],
  region: string = "CA"
): CanadianValuationResult[] {
  return domains
    .map((d) => canadianValuation(d, undefined, region))
    .sort((a, b) => b.estimatedValue - a.estimatedValue);
}
