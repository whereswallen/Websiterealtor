/**
 * Feature 5: SaaS Subscription & Usage Tracking
 *
 * Tiered access control with usage limits per feature.
 */

export const SUBSCRIPTION_TIERS = {
  FREE: {
    name: "Free",
    price: 0,
    limits: {
      valuation: 5,        // per day
      keyword_analysis: 3,
      outreach: 0,          // no outreach on free
      tbr_scan: 1,
    },
    features: ["basic_valuation", "portfolio_tracking", "basic_discovery"],
  },
  STARTER: {
    name: "Starter",
    price: 29,
    limits: {
      valuation: 50,
      keyword_analysis: 25,
      outreach: 10,
      tbr_scan: 5,
    },
    features: ["canadian_valuation", "keyword_scoring", "basic_outreach", "tbr_alerts", "portfolio_tracking", "discovery"],
  },
  PRO: {
    name: "Pro",
    price: 79,
    limits: {
      valuation: 500,
      keyword_analysis: 200,
      outreach: 100,
      tbr_scan: -1,        // unlimited
    },
    features: ["canadian_valuation", "keyword_scoring", "full_outreach", "tbr_intelligence", "ai_emails", "portfolio_tracking", "discovery", "priority_support"],
  },
  ENTERPRISE: {
    name: "Enterprise",
    price: 199,
    limits: {
      valuation: -1,
      keyword_analysis: -1,
      outreach: -1,
      tbr_scan: -1,
    },
    features: ["all"],
  },
} as const;

export type TierName = keyof typeof SUBSCRIPTION_TIERS;
export type FeatureName = string;

export function canAccessFeature(tier: TierName, feature: FeatureName): boolean {
  const tierConfig = SUBSCRIPTION_TIERS[tier];
  const features = tierConfig.features as readonly string[];
  if (features.includes("all")) return true;
  return features.includes(feature);
}

export function getUsageLimit(tier: TierName, feature: string): number {
  const tierConfig = SUBSCRIPTION_TIERS[tier];
  const limits = tierConfig.limits as Record<string, number>;
  return limits[feature] ?? 0;
}

export function isUnlimited(tier: TierName, feature: string): boolean {
  return getUsageLimit(tier, feature) === -1;
}
