import type { ValuationFactors } from "@/types";

// TLD value rankings (higher = more valuable)
const TLD_SCORES: Record<string, number> = {
  ".com": 100,
  ".ca": 75,
  ".net": 60,
  ".org": 55,
  ".io": 70,
  ".co": 65,
  ".ai": 80,
  ".app": 50,
  ".dev": 50,
  ".xyz": 30,
  ".info": 25,
  ".biz": 20,
};

// Canadian-market specific TLD bonuses
const CA_MARKET_BONUS: Record<string, number> = {
  ".ca": 1.3, // .ca domains are undervalued globally but premium in Canadian market
  ".com": 1.0,
};

// High-value keyword categories
const KEYWORD_CATEGORIES: Record<string, number> = {
  // Finance/Business
  insurance: 50, mortgage: 45, loan: 40, credit: 40, invest: 35,
  bank: 35, finance: 35, money: 30, trade: 30, pay: 30,
  // Tech
  ai: 45, cloud: 35, data: 30, crypto: 30, tech: 25,
  software: 25, app: 20, web: 20, digital: 20, cyber: 25,
  // Real Estate
  realty: 35, homes: 30, property: 30, real: 25, estate: 25,
  rent: 25, house: 20, condo: 20, land: 20,
  // Health
  health: 30, medical: 30, dental: 25, therapy: 25, care: 20,
  doctor: 20, clinic: 20, wellness: 20,
  // E-commerce
  shop: 30, buy: 25, store: 25, deal: 20, sale: 20, discount: 15,
  // Canadian-specific high-value keywords
  toronto: 35, vancouver: 30, montreal: 30, calgary: 25,
  ottawa: 25, canadian: 25, canada: 30,
};

export function estimateDomainValue(
  domainName: string,
  comparableSales?: { salePrice: number }[]
): ValuationFactors {
  const parts = domainName.split(".");
  const name = parts[0].toLowerCase();
  const tld = `.${parts.slice(1).join(".")}`;

  // 1. Length Score (shorter = more valuable)
  let lengthScore: number;
  if (name.length <= 2) lengthScore = 100;
  else if (name.length <= 3) lengthScore = 90;
  else if (name.length <= 4) lengthScore = 75;
  else if (name.length <= 6) lengthScore = 55;
  else if (name.length <= 8) lengthScore = 40;
  else if (name.length <= 12) lengthScore = 25;
  else lengthScore = 10;

  // 2. TLD Score
  const tldScore = TLD_SCORES[tld] || 15;

  // 3. Keyword Score
  let keywordScore = 0;
  for (const [keyword, value] of Object.entries(KEYWORD_CATEGORIES)) {
    if (name.includes(keyword)) {
      keywordScore = Math.max(keywordScore, value);
    }
  }

  // 4. Composition Score (no hyphens, no numbers = better)
  let compositionScore = 50;
  if (/^[a-z]+$/.test(name)) compositionScore = 100; // Pure letters
  else if (/^[a-z0-9]+$/.test(name)) compositionScore = 60; // Letters + numbers
  else if (name.includes("-")) compositionScore = 30; // Contains hyphens
  else compositionScore = 20;

  // Check if it's a dictionary word (simple heuristic: common short words)
  if (name.length <= 6 && /^[a-z]+$/.test(name)) {
    compositionScore += 20;
  }

  // 5. Comparable Sales Score
  let comparableScore = 0;
  if (comparableSales && comparableSales.length > 0) {
    const avgSale = comparableSales.reduce((sum, s) => sum + s.salePrice, 0) / comparableSales.length;
    comparableScore = Math.min(100, avgSale / 100);
  }

  // Calculate total estimate
  const weights = {
    length: 0.25,
    tld: 0.2,
    keyword: 0.25,
    composition: 0.15,
    comparable: 0.15,
  };

  let rawScore =
    lengthScore * weights.length +
    tldScore * weights.tld +
    keywordScore * weights.keyword +
    compositionScore * weights.composition +
    comparableScore * weights.comparable;

  // Apply Canadian market bonus
  const marketMultiplier = CA_MARKET_BONUS[tld] || 1.0;
  rawScore *= marketMultiplier;

  // Map score to dollar value (exponential scale)
  // Score 0-100 maps roughly to $5 - $50,000+
  const totalEstimate = Math.round(Math.pow(rawScore / 10, 2.5) * 5);

  return {
    lengthScore,
    tldScore,
    keywordScore,
    compositionScore,
    comparableScore,
    totalEstimate: Math.max(5, totalEstimate),
  };
}

export function getValuationBreakdown(factors: ValuationFactors) {
  return [
    {
      factor: "Domain Length",
      score: factors.lengthScore,
      description: factors.lengthScore >= 75 ? "Short, premium length" : factors.lengthScore >= 40 ? "Average length" : "Long domain",
    },
    {
      factor: "TLD Value",
      score: factors.tldScore,
      description: factors.tldScore >= 70 ? "Premium TLD" : factors.tldScore >= 40 ? "Mid-tier TLD" : "Lower-value TLD",
    },
    {
      factor: "Keyword Value",
      score: factors.keywordScore,
      description: factors.keywordScore >= 30 ? "High-value keywords" : factors.keywordScore > 0 ? "Some keyword value" : "No recognized keywords",
    },
    {
      factor: "Composition",
      score: factors.compositionScore,
      description: factors.compositionScore >= 80 ? "Clean, brandable" : factors.compositionScore >= 40 ? "Acceptable composition" : "Contains hyphens/numbers",
    },
    {
      factor: "Comparable Sales",
      score: factors.comparableScore,
      description: factors.comparableScore > 0 ? "Based on market data" : "No comparable data",
    },
  ];
}
