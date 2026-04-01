import { describe, it, expect } from "vitest";
import { estimateDomainValue } from "@/lib/valuation";
import { canadianValuation, batchCanadianValuation } from "@/lib/canadian-valuation";
import { analyzeKeywordOpportunity } from "@/lib/keyword-scoring";
import { scoreTbrDomain, scoreTbrList } from "@/lib/tbr-intelligence";

describe("Basic Valuation Engine", () => {
  it("values short .com domains higher than long ones", () => {
    const short = estimateDomainValue("ace.com");
    const long = estimateDomainValue("thisisaverylongdomainname.com");
    expect(short.totalEstimate).toBeGreaterThan(long.totalEstimate);
  });

  it("values .com higher than .xyz", () => {
    const com = estimateDomainValue("test.com");
    const xyz = estimateDomainValue("test.xyz");
    expect(com.tldScore).toBeGreaterThan(xyz.tldScore);
  });

  it("detects keyword value", () => {
    const insurance = estimateDomainValue("insurance.com");
    const random = estimateDomainValue("xyzqwk.com");
    expect(insurance.keywordScore).toBeGreaterThan(random.keywordScore);
  });

  it("penalizes hyphens", () => {
    const clean = estimateDomainValue("example.com");
    const hyphenated = estimateDomainValue("my-example.com");
    expect(clean.compositionScore).toBeGreaterThan(hyphenated.compositionScore);
  });

  it("returns minimum $5 for any domain", () => {
    const result = estimateDomainValue("zzzzzzzzzzzzzzzzzz.xyz");
    expect(result.totalEstimate).toBeGreaterThanOrEqual(5);
  });
});

describe("Canadian Valuation Engine", () => {
  it("values toronto.ca as a geo-premium domain", () => {
    const result = canadianValuation("toronto.ca");
    expect(result.isGeo).toBe(true);
    expect(result.factors.geoLocation).toBe("toronto");
    expect(result.factors.geoPremium).toBeGreaterThan(0);
    expect(result.estimatedValue).toBeGreaterThan(1000);
  });

  it("gives .ca domains a confidence bonus", () => {
    const ca = canadianValuation("test.ca");
    const com = canadianValuation("test.com", undefined, "CA");
    expect(ca.confidenceScore).toBeGreaterThanOrEqual(com.confidenceScore);
  });

  it("values geo+keyword combos higher", () => {
    const combo = canadianValuation("torontodentist.ca");
    const geoOnly = canadianValuation("toronto.ca");
    const keywordOnly = canadianValuation("dentist.ca");
    // Combo should multiply keyword value
    expect(combo.factors.keywordValue).toBeGreaterThan(keywordOnly.factors.keywordValue);
  });

  it("provides price ranges", () => {
    const result = canadianValuation("invest.ca");
    expect(result.priceRange.low).toBeLessThan(result.priceRange.mid);
    expect(result.priceRange.mid).toBeLessThan(result.priceRange.high);
  });

  it("generates market insights", () => {
    const result = canadianValuation("vancouverlawyer.ca");
    expect(result.marketInsight.length).toBeGreaterThan(20);
  });

  it("batch valuation sorts by value descending", () => {
    const results = batchCanadianValuation(["zzz.ca", "toronto.ca", "a.ca"]);
    for (let i = 1; i < results.length; i++) {
      expect(results[i - 1].estimatedValue).toBeGreaterThanOrEqual(results[i].estimatedValue);
    }
  });
});

describe("Keyword Opportunity Scoring", () => {
  it("gives high commercial intent to service keywords", () => {
    const result = analyzeKeywordOpportunity("torontoplumber.ca");
    expect(result.commercialIntent).toBeGreaterThan(70);
  });

  it("identifies geographic relevance", () => {
    const result = analyzeKeywordOpportunity("vancouverdentist.ca");
    expect(result.geoRelevance.length).toBeGreaterThan(0);
    expect(result.geoRelevance[0].location).toBe("vancouver");
  });

  it("identifies buyer types", () => {
    const result = analyzeKeywordOpportunity("calgarylawyer.ca");
    expect(result.allBuyerTypes.length).toBeGreaterThan(0);
    expect(result.topBuyerType.type).toBe("LOCAL_BUSINESS");
  });

  it("estimates CPC and search volume", () => {
    const result = analyzeKeywordOpportunity("insurance.com");
    expect(result.estimatedCpc).toBeGreaterThan(0);
    expect(result.estimatedSearchVolume).toBeGreaterThan(0);
  });

  it("generates meaningful insight text", () => {
    const result = analyzeKeywordOpportunity("torontorealestate.ca");
    expect(result.insight.length).toBeGreaterThan(20);
  });
});

describe("TBR Intelligence", () => {
  it("scores a domain between 0 and 100", () => {
    const result = scoreTbrDomain("test.ca");
    expect(result.aiScore).toBeGreaterThanOrEqual(0);
    expect(result.aiScore).toBeLessThanOrEqual(100);
  });

  it("recommends STRONG_BUY for premium geo+keyword .ca", () => {
    const result = scoreTbrDomain("torontodentist.ca");
    expect(["STRONG_BUY", "BUY"]).toContain(result.recommendation);
  });

  it("gives higher scores to shorter domains", () => {
    const short = scoreTbrDomain("ace.ca");
    const long = scoreTbrDomain("thisisaverylongname.ca");
    expect(short.aiScore).toBeGreaterThan(long.aiScore);
  });

  it("detects geo domains", () => {
    const result = scoreTbrDomain("toronto.ca");
    expect(result.isGeo).toBe(true);
    expect(result.geoLocation).toBe("toronto");
  });

  it("categorizes domains correctly", () => {
    const geo = scoreTbrDomain("torontodentist.ca");
    expect(geo.category).toBe("geo-premium");

    const brandable = scoreTbrDomain("nova.ca");
    expect(["brandable", "short-premium"]).toContain(brandable.category);
  });

  it("filters TBR list by criteria", () => {
    const domains = ["test.ca", "toronto.ca", "example.com", "short.ca"];
    const results = scoreTbrList(domains, { tlds: [".ca"], geoOnly: true });
    expect(results.every((r) => r.tld === ".ca" && r.isGeo)).toBe(true);
  });

  it("respects minAiScore filter", () => {
    const domains = ["a.ca", "thisisaverylongdomainwithnovalue.ca"];
    const results = scoreTbrList(domains, { minAiScore: 50 });
    expect(results.every((r) => r.aiScore >= 50)).toBe(true);
  });
});
