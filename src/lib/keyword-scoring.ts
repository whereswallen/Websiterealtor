/**
 * Feature 2: Keyword Opportunity Scoring
 *
 * Analyzes a domain for commercial intent, estimates local search volume,
 * and identifies which type of buyer would pay the most.
 */

export interface KeywordOpportunityResult {
  domain: string;
  keyword: string;
  commercialIntent: number;    // 0-100: how likely someone searching this buys something
  estimatedSearchVolume: number;
  estimatedLocalVolume: number;
  estimatedCpc: number;        // cost-per-click estimate ($)
  competition: number;         // 0-100: how saturated the market is
  topBuyerType: BuyerTypeInfo;
  allBuyerTypes: BuyerTypeInfo[];
  geoRelevance: GeoRelevance[];
  industryTags: string[];
  opportunityScore: number;    // 0-100 overall score
  insight: string;
}

export interface BuyerTypeInfo {
  type: string;
  score: number;       // 0-100: how likely this buyer type would pay for domain
  maxBudget: number;   // estimated max they'd pay
  reasoning: string;
}

export interface GeoRelevance {
  location: string;
  relevance: number;   // 0-100
}

// Industry vertical data for commercial intent scoring
const INDUSTRY_VERTICALS: Record<string, {
  intent: number;
  cpc: number;
  volume: number;
  buyerBudget: Record<string, number>;
  tags: string[];
}> = {
  // High intent verticals
  insurance: { intent: 95, cpc: 45, volume: 110000, buyerBudget: { LOCAL_BUSINESS: 8000, NATIONAL_BRAND: 50000 }, tags: ["finance", "insurance"] },
  mortgage: { intent: 92, cpc: 35, volume: 90000, buyerBudget: { LOCAL_BUSINESS: 6000, NATIONAL_BRAND: 40000 }, tags: ["finance", "real-estate"] },
  lawyer: { intent: 90, cpc: 50, volume: 80000, buyerBudget: { LOCAL_BUSINESS: 10000 }, tags: ["legal", "professional-services"] },
  dentist: { intent: 88, cpc: 25, volume: 70000, buyerBudget: { LOCAL_BUSINESS: 5000 }, tags: ["health", "dental"] },
  plumber: { intent: 92, cpc: 30, volume: 60000, buyerBudget: { LOCAL_BUSINESS: 4000 }, tags: ["home-services", "trades"] },
  realtor: { intent: 85, cpc: 20, volume: 95000, buyerBudget: { LOCAL_BUSINESS: 7000, NATIONAL_BRAND: 30000 }, tags: ["real-estate"] },
  roofing: { intent: 90, cpc: 35, volume: 40000, buyerBudget: { LOCAL_BUSINESS: 5000 }, tags: ["home-services", "trades"] },
  hvac: { intent: 88, cpc: 30, volume: 35000, buyerBudget: { LOCAL_BUSINESS: 4000 }, tags: ["home-services", "trades"] },
  moving: { intent: 85, cpc: 15, volume: 50000, buyerBudget: { LOCAL_BUSINESS: 3000 }, tags: ["services", "moving"] },
  // Mid intent
  restaurant: { intent: 60, cpc: 8, volume: 120000, buyerBudget: { LOCAL_BUSINESS: 2000 }, tags: ["food", "hospitality"] },
  gym: { intent: 65, cpc: 10, volume: 55000, buyerBudget: { LOCAL_BUSINESS: 2500 }, tags: ["fitness", "health"] },
  hotel: { intent: 70, cpc: 15, volume: 80000, buyerBudget: { LOCAL_BUSINESS: 5000, NATIONAL_BRAND: 20000 }, tags: ["hospitality", "travel"] },
  spa: { intent: 70, cpc: 12, volume: 40000, buyerBudget: { LOCAL_BUSINESS: 3000 }, tags: ["health", "beauty"] },
  // Tech verticals
  ai: { intent: 55, cpc: 20, volume: 200000, buyerBudget: { STARTUP: 15000, INVESTOR: 25000 }, tags: ["tech", "ai"] },
  saas: { intent: 60, cpc: 25, volume: 30000, buyerBudget: { STARTUP: 10000 }, tags: ["tech", "software"] },
  cloud: { intent: 55, cpc: 18, volume: 90000, buyerBudget: { STARTUP: 8000, NATIONAL_BRAND: 30000 }, tags: ["tech", "cloud"] },
  crypto: { intent: 50, cpc: 15, volume: 150000, buyerBudget: { STARTUP: 10000, INVESTOR: 20000 }, tags: ["tech", "finance", "crypto"] },
  // Canadian-specific
  cannabis: { intent: 75, cpc: 10, volume: 60000, buyerBudget: { LOCAL_BUSINESS: 5000, NATIONAL_BRAND: 15000 }, tags: ["cannabis", "retail"] },
  immigration: { intent: 88, cpc: 20, volume: 40000, buyerBudget: { LOCAL_BUSINESS: 6000 }, tags: ["legal", "immigration"] },
};

// Geographic keyword patterns
const GEO_PATTERNS: Record<string, { population: number; businessDensity: number }> = {
  toronto: { population: 6000000, businessDensity: 95 },
  vancouver: { population: 2500000, businessDensity: 90 },
  montreal: { population: 4000000, businessDensity: 85 },
  calgary: { population: 1400000, businessDensity: 80 },
  ottawa: { population: 1000000, businessDensity: 75 },
  edmonton: { population: 1100000, businessDensity: 70 },
  winnipeg: { population: 800000, businessDensity: 65 },
  hamilton: { population: 700000, businessDensity: 60 },
  quebec: { population: 800000, businessDensity: 60 },
  victoria: { population: 400000, businessDensity: 70 },
  halifax: { population: 450000, businessDensity: 65 },
  kelowna: { population: 220000, businessDensity: 60 },
  mississauga: { population: 800000, businessDensity: 75 },
  brampton: { population: 600000, businessDensity: 65 },
  surrey: { population: 550000, businessDensity: 65 },
};

export function analyzeKeywordOpportunity(domainName: string): KeywordOpportunityResult {
  const parts = domainName.toLowerCase().split(".");
  const sld = parts[0];
  const tld = `.${parts.slice(1).join(".")}`;

  // Extract potential keywords from SLD
  let bestKeyword = "";
  let bestVertical = null;
  for (const [keyword, vertical] of Object.entries(INDUSTRY_VERTICALS)) {
    if (sld.includes(keyword) && (!bestVertical || vertical.intent > bestVertical.intent)) {
      bestKeyword = keyword;
      bestVertical = vertical;
    }
  }

  // Detect geographic component
  const geoRelevance: GeoRelevance[] = [];
  let detectedGeo: string | null = null;
  for (const [geo, data] of Object.entries(GEO_PATTERNS)) {
    if (sld.includes(geo)) {
      detectedGeo = geo;
      geoRelevance.push({
        location: geo,
        relevance: Math.round((data.businessDensity / 95) * 100),
      });
    }
  }

  // Compute commercial intent
  let commercialIntent = bestVertical?.intent || 20;
  // Geo + industry combo boosts intent
  if (detectedGeo && bestVertical) {
    commercialIntent = Math.min(100, commercialIntent + 10);
  }
  // .ca boosts local intent
  if (tld === ".ca") commercialIntent = Math.min(100, commercialIntent + 5);

  // Estimate search volume
  let searchVolume = bestVertical?.volume || 1000;
  let localVolume = searchVolume;
  if (detectedGeo) {
    const geoData = GEO_PATTERNS[detectedGeo];
    localVolume = Math.round(searchVolume * (geoData.population / 40000000));
  }

  // CPC estimate
  const cpc = bestVertical?.cpc || 2;

  // Competition (based on keyword saturation)
  const competition = bestVertical ? Math.min(100, bestVertical.intent * 0.8 + 10) : 30;

  // Buyer type analysis
  const allBuyerTypes: BuyerTypeInfo[] = [];
  if (bestVertical) {
    for (const [type, budget] of Object.entries(bestVertical.buyerBudget)) {
      let score = 70;
      const reasoning: string[] = [];

      if (type === "LOCAL_BUSINESS" && detectedGeo) {
        score = 95;
        reasoning.push(`Local ${detectedGeo} businesses actively searching for exact-match domains`);
      } else if (type === "LOCAL_BUSINESS") {
        score = 75;
        reasoning.push(`Local service businesses in this industry invest in domain marketing`);
      } else if (type === "NATIONAL_BRAND") {
        score = detectedGeo ? 50 : 70;
        reasoning.push(`National brands may acquire for brand protection or regional landing pages`);
      } else if (type === "STARTUP") {
        score = 65;
        reasoning.push(`Startups in this space value short, brandable domains`);
      } else if (type === "INVESTOR") {
        score = 55;
        reasoning.push(`Domain investors recognize value in this keyword vertical`);
      }

      allBuyerTypes.push({
        type,
        score,
        maxBudget: budget * (detectedGeo ? 1.3 : 1.0) * (tld === ".ca" ? 0.8 : 1.0),
        reasoning: reasoning.join(". "),
      });
    }
  } else {
    allBuyerTypes.push({
      type: "INVESTOR",
      score: 40,
      maxBudget: 500,
      reasoning: "Generic domain with limited specific buyer appeal",
    });
  }

  allBuyerTypes.sort((a, b) => b.score - a.score);

  // Overall opportunity score
  const opportunityScore = Math.round(
    commercialIntent * 0.3 +
    (bestVertical ? bestVertical.cpc / 50 * 100 : 10) * 0.2 +
    (localVolume / 10000) * 0.2 +
    (allBuyerTypes[0]?.score || 0) * 0.3
  );

  // Generate insight
  let insight = "";
  if (detectedGeo && bestKeyword) {
    insight = `High-value geo-keyword combo. "${detectedGeo} + ${bestKeyword}" targets local buyers with strong purchase intent (${commercialIntent}/100). CPC for this vertical is ~$${cpc}, meaning businesses already pay premium for this traffic. Best approach: target ${allBuyerTypes[0]?.type.toLowerCase().replace("_", " ")} buyers in ${detectedGeo}.`;
  } else if (bestKeyword) {
    insight = `Strong keyword domain in the ${bestVertical?.tags[0] || "general"} vertical. Commercial intent is ${commercialIntent}/100 with ~${localVolume.toLocaleString()} monthly local searches. Would be worth significantly more with a geographic prefix (e.g., toronto${bestKeyword}.ca).`;
  } else if (detectedGeo) {
    insight = `Geographic domain for ${detectedGeo}. On its own, moderate value. Combined with an industry keyword, could be premium. Consider who needs a ${detectedGeo}-branded online presence.`;
  } else {
    insight = `Limited keyword signal detected. Value is primarily driven by domain length, brandability, and TLD. Consider the brandability and pronunciation for startup buyers.`;
  }

  return {
    domain: domainName,
    keyword: bestKeyword || sld,
    commercialIntent,
    estimatedSearchVolume: searchVolume,
    estimatedLocalVolume: localVolume,
    estimatedCpc: cpc,
    competition,
    topBuyerType: allBuyerTypes[0] || { type: "OTHER", score: 20, maxBudget: 100, reasoning: "Low demand" },
    allBuyerTypes,
    geoRelevance,
    industryTags: bestVertical?.tags || [],
    opportunityScore: Math.min(100, opportunityScore),
    insight,
  };
}
