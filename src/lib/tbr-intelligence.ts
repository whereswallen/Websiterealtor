/**
 * Feature 4: TBR/Drop List Intelligence
 *
 * AI scoring of weekly TBR lists across all TLDs.
 * Pushes ranked shortlists based on user investing criteria.
 * Focused on .ca but supports all TLDs.
 */

import { canadianValuation, type CanadianValuationResult } from "./canadian-valuation";
import { analyzeKeywordOpportunity, type KeywordOpportunityResult } from "./keyword-scoring";

export interface TbrScoredDomain {
  domain: string;
  tld: string;
  aiScore: number;           // 0-100 composite score
  estimatedValue: number;
  category: string;          // "geo-premium", "keyword-premium", "short-premium", "brandable", "standard"
  isGeo: boolean;
  geoLocation: string | null;
  keywordMatch: string | null;
  topBuyerType: string;
  factors: {
    valueScore: number;      // based on valuation
    demandScore: number;     // based on keyword opportunity
    lengthScore: number;
    compositionScore: number;
    tldScore: number;
    geoScore: number;
  };
  recommendation: "STRONG_BUY" | "BUY" | "WATCH" | "SKIP";
  reasoning: string;
}

export interface TbrFilterCriteria {
  keywords?: string[];
  tlds?: string[];
  maxLength?: number;
  minAiScore?: number;
  geoOnly?: boolean;
  maxResults?: number;
}

// Canadian city dictionary for geo detection
const CANADIAN_CITIES = new Set([
  "toronto", "vancouver", "montreal", "calgary", "ottawa", "edmonton",
  "winnipeg", "hamilton", "quebec", "victoria", "halifax", "kelowna",
  "mississauga", "brampton", "surrey", "burnaby", "richmond", "markham",
  "vaughan", "london", "kitchener", "windsor", "saskatoon", "regina",
  "barrie", "oshawa", "guelph", "kingston", "thunder", "sudbury",
  "peterborough", "belleville", "sarnia", "nanaimo", "kamloops",
  "lethbridge", "medicine", "redder", "fredericton", "moncton",
  "charlottetown", "stjohns", "whitehorse", "yellowknife",
  "abbotsford", "coquitlam", "langley", "oakville", "burlington",
  "waterloo", "cambridge", "brantford", "niagara", "stcatharines",
  "welland", "chatham", "cornwall", "orillia", "midland",
  "collingwood", "orangeville", "newmarket", "aurora", "pickering",
  "ajax", "whitby", "clarington",
]);

const CANADIAN_PROVINCES = new Set([
  "ontario", "quebec", "bc", "alberta", "manitoba", "saskatchewan",
  "novascotia", "newbrunswick", "pei", "newfoundland", "yukon",
  "nunavut", "nwt",
]);

// Dictionary words that make brandable domains
const BRANDABLE_WORDS = new Set([
  "ace", "aim", "arc", "bay", "bolt", "buzz", "core", "dash", "edge",
  "epic", "fuse", "glow", "grid", "hive", "hub", "iris", "jade",
  "keen", "leap", "link", "loft", "loop", "mint", "muse", "nest",
  "nova", "opal", "orbit", "peak", "pine", "pulse", "rise", "sage",
  "snap", "spark", "swift", "tide", "true", "vibe", "wave", "zen",
  "zeal", "apex", "bloom", "bliss", "crest", "drift", "ember",
  "frost", "gleam", "haven", "ivory", "jewel", "karma", "lunar",
  "noble", "onyx", "prism", "quest", "realm", "solar", "terra",
  "ultra", "valor", "vivid",
]);

/**
 * Score a single domain from a TBR/drop list
 */
export function scoreTbrDomain(domain: string): TbrScoredDomain {
  const parts = domain.toLowerCase().split(".");
  const sld = parts[0];
  const tld = `.${parts.slice(1).join(".")}`;

  // Run valuation
  const valuation: CanadianValuationResult = canadianValuation(domain);

  // Run keyword analysis
  const keyword: KeywordOpportunityResult = analyzeKeywordOpportunity(domain);

  // Geo detection
  let isGeo = false;
  let geoLocation: string | null = null;
  for (const city of CANADIAN_CITIES) {
    if (sld === city || sld.startsWith(city) || sld.endsWith(city)) {
      isGeo = true;
      geoLocation = city;
      break;
    }
  }
  if (!isGeo) {
    for (const prov of CANADIAN_PROVINCES) {
      if (sld === prov) {
        isGeo = true;
        geoLocation = prov;
        break;
      }
    }
  }

  // Length scoring (TBR-specific: shorter is much more valuable for drops)
  let lengthScore: number;
  if (sld.length <= 2) lengthScore = 100;
  else if (sld.length <= 3) lengthScore = 95;
  else if (sld.length <= 4) lengthScore = 85;
  else if (sld.length <= 5) lengthScore = 70;
  else if (sld.length <= 6) lengthScore = 55;
  else if (sld.length <= 8) lengthScore = 35;
  else lengthScore = 15;

  // Composition scoring
  let compositionScore = 40;
  if (/^[a-z]+$/.test(sld)) compositionScore = 90;
  else if (/^[a-z0-9]+$/.test(sld)) compositionScore = 50;
  if (sld.includes("-")) compositionScore = 15;
  if (BRANDABLE_WORDS.has(sld)) compositionScore = 100;

  // TLD scoring (for TBR context)
  const tldScores: Record<string, number> = {
    ".ca": 95, ".com": 100, ".net": 50, ".org": 45, ".io": 70, ".ai": 80,
  };
  const tldScore = tldScores[tld] || 20;

  // Geo score
  const geoScore = isGeo ? (tld === ".ca" ? 95 : 70) : 0;

  // Value score (normalized from valuation)
  const valueScore = Math.min(100, Math.round(valuation.estimatedValue / 500));

  // Demand score (from keyword opportunity)
  const demandScore = keyword.opportunityScore;

  // Composite AI Score
  const weights = {
    value: 0.25,
    demand: 0.20,
    length: 0.15,
    composition: 0.15,
    tld: 0.10,
    geo: 0.15,
  };

  const aiScore = Math.round(
    valueScore * weights.value +
    demandScore * weights.demand +
    lengthScore * weights.length +
    compositionScore * weights.composition +
    tldScore * weights.tld +
    geoScore * weights.geo
  );

  // Categorize
  let category: string;
  if (isGeo && keyword.keyword && keyword.commercialIntent > 60) {
    category = "geo-premium";
  } else if (keyword.commercialIntent > 70) {
    category = "keyword-premium";
  } else if (sld.length <= 4 && compositionScore >= 80) {
    category = "short-premium";
  } else if (BRANDABLE_WORDS.has(sld) || compositionScore >= 90) {
    category = "brandable";
  } else {
    category = "standard";
  }

  // Recommendation
  let recommendation: "STRONG_BUY" | "BUY" | "WATCH" | "SKIP";
  if (aiScore >= 75) recommendation = "STRONG_BUY";
  else if (aiScore >= 55) recommendation = "BUY";
  else if (aiScore >= 35) recommendation = "WATCH";
  else recommendation = "SKIP";

  // Reasoning
  const reasonParts: string[] = [];
  if (isGeo) reasonParts.push(`Canadian geo domain (${geoLocation})`);
  if (keyword.keyword && keyword.commercialIntent > 50) {
    reasonParts.push(`Strong "${keyword.keyword}" keyword (intent: ${keyword.commercialIntent}/100)`);
  }
  if (sld.length <= 4) reasonParts.push(`Ultra-short ${sld.length}-letter domain`);
  if (BRANDABLE_WORDS.has(sld)) reasonParts.push("Recognized brandable word");
  if (tld === ".ca") reasonParts.push(".ca TLD with strong Canadian demand");
  if (valuation.estimatedValue >= 1000) {
    reasonParts.push(`Estimated value: $${valuation.estimatedValue.toLocaleString()}`);
  }
  if (reasonParts.length === 0) reasonParts.push("Standard drop, limited distinguishing factors");

  return {
    domain,
    tld,
    aiScore,
    estimatedValue: valuation.estimatedValue,
    category,
    isGeo,
    geoLocation,
    keywordMatch: keyword.keyword !== sld ? keyword.keyword : null,
    topBuyerType: keyword.topBuyerType.type,
    factors: {
      valueScore,
      demandScore,
      lengthScore,
      compositionScore,
      tldScore,
      geoScore,
    },
    recommendation,
    reasoning: reasonParts.join(". ") + ".",
  };
}

/**
 * Score an entire TBR/drop list and return ranked results
 */
export function scoreTbrList(
  domains: string[],
  criteria?: TbrFilterCriteria
): TbrScoredDomain[] {
  let results = domains.map(scoreTbrDomain);

  // Apply filters
  if (criteria) {
    if (criteria.keywords?.length) {
      results = results.filter((r) =>
        criteria.keywords!.some((k) =>
          r.domain.toLowerCase().includes(k.toLowerCase())
        )
      );
    }
    if (criteria.tlds?.length) {
      results = results.filter((r) => criteria.tlds!.includes(r.tld));
    }
    if (criteria.maxLength) {
      results = results.filter((r) => r.domain.split(".")[0].length <= criteria.maxLength!);
    }
    if (criteria.minAiScore) {
      results = results.filter((r) => r.aiScore >= Number(criteria.minAiScore));
    }
    if (criteria.geoOnly) {
      results = results.filter((r) => r.isGeo);
    }
  }

  // Sort by AI score descending
  results.sort((a, b) => b.aiScore - a.aiScore);

  // Limit results
  if (criteria?.maxResults) {
    results = results.slice(0, criteria.maxResults);
  }

  return results;
}
