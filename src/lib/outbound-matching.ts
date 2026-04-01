/**
 * Feature 3: Outbound Buyer Matching
 *
 * Identifies businesses that could benefit from a domain, finds contacts,
 * and generates personalized outreach emails.
 */

export interface BuyerMatch {
  businessName: string;
  currentDomain: string | null;
  industry: string;
  city: string;
  matchScore: number;     // 0-100
  matchReasons: string[];
  estimatedBudget: number;
  contactApproach: string;
}

export interface OutreachEmail {
  subject: string;
  body: string;
  tone: "professional" | "casual" | "direct";
  followUpDays: number;
}

// Business matching patterns - what types of businesses need what domains
const INDUSTRY_DOMAIN_PATTERNS: Record<string, {
  businessTypes: string[];
  searchTerms: string[];
  avgBudget: number;
  urgencySignals: string[];
}> = {
  dentist: {
    businessTypes: ["dental clinic", "dental office", "dentistry"],
    searchTerms: ["dentist near me", "dental clinic"],
    avgBudget: 5000,
    urgencySignals: ["using subdomain", "long domain name", "using .info or .biz"],
  },
  lawyer: {
    businessTypes: ["law firm", "legal services", "attorney"],
    searchTerms: ["lawyer near me", "law firm"],
    avgBudget: 8000,
    urgencySignals: ["partner names in domain", "using geographic qualifier already"],
  },
  realtor: {
    businessTypes: ["real estate agent", "real estate brokerage", "realty"],
    searchTerms: ["realtor", "real estate agent"],
    avgBudget: 6000,
    urgencySignals: ["using agent name in domain", "using brokerage subdomain"],
  },
  plumber: {
    businessTypes: ["plumbing company", "plumbing service"],
    searchTerms: ["plumber near me", "plumbing service"],
    avgBudget: 3500,
    urgencySignals: ["using yelp profile as main web presence", "no website"],
  },
  restaurant: {
    businessTypes: ["restaurant", "cafe", "bistro", "eatery"],
    searchTerms: ["restaurant", "food"],
    avgBudget: 2000,
    urgencySignals: ["using social media as website", "generic domain"],
  },
  insurance: {
    businessTypes: ["insurance broker", "insurance agency"],
    searchTerms: ["insurance broker", "insurance quote"],
    avgBudget: 10000,
    urgencySignals: ["using long descriptive domain", "using broker name + insurance"],
  },
  mortgage: {
    businessTypes: ["mortgage broker", "mortgage company"],
    searchTerms: ["mortgage broker", "mortgage rates"],
    avgBudget: 8000,
    urgencySignals: ["using personal name domain", "using aggregator subdomain"],
  },
};

/**
 * Analyze a domain name and identify what types of businesses would want it
 */
export function identifyPotentialBuyers(domainName: string): {
  targetIndustries: string[];
  targetCities: string[];
  buyerProfile: string;
  searchStrategy: BuyerSearchStrategy[];
  estimatedPoolSize: number;
} {
  const parts = domainName.toLowerCase().split(".");
  const sld = parts[0];

  const targetIndustries: string[] = [];
  const searchStrategy: BuyerSearchStrategy[] = [];

  // Detect industry keywords
  for (const [keyword, pattern] of Object.entries(INDUSTRY_DOMAIN_PATTERNS)) {
    if (sld.includes(keyword)) {
      targetIndustries.push(keyword);
      searchStrategy.push({
        source: "google_maps",
        query: pattern.searchTerms[0],
        filterBy: "businesses without exact-match domain",
        expectedResults: 50,
      });
    }
  }

  // Detect geographic component
  const targetCities: string[] = [];
  const canadianCities = [
    "toronto", "vancouver", "montreal", "calgary", "ottawa",
    "edmonton", "winnipeg", "hamilton", "quebec", "victoria",
    "halifax", "kelowna", "mississauga", "brampton", "surrey",
    "burnaby", "richmond", "markham", "vaughan", "london",
    "kitchener", "windsor", "saskatoon", "regina", "barrie",
  ];
  for (const city of canadianCities) {
    if (sld.includes(city)) {
      targetCities.push(city);
    }
  }

  // Build buyer profile
  let buyerProfile = "";
  if (targetCities.length > 0 && targetIndustries.length > 0) {
    buyerProfile = `${targetIndustries[0]} businesses in ${targetCities[0]} that don't own their exact-match .ca domain. These are the highest-conversion prospects because they're already paying for ${targetIndustries[0]}-related ads and SEO.`;
  } else if (targetIndustries.length > 0) {
    buyerProfile = `${targetIndustries[0]} businesses across Canada looking to upgrade their domain. Prioritize businesses using subdomains, long names, or non-.ca TLDs.`;
  } else if (targetCities.length > 0) {
    buyerProfile = `Any business in ${targetCities[0]} that wants to own a premium city-branded domain. Real estate, tourism, and local services are top targets.`;
  } else {
    buyerProfile = `Businesses or startups that could use "${sld}" as a brand name. Focus on the industry the word relates to.`;
  }

  const estimatedPoolSize = targetCities.length > 0 ? 200 : 500;

  return {
    targetIndustries,
    targetCities,
    buyerProfile,
    searchStrategy,
    estimatedPoolSize,
  };
}

export interface BuyerSearchStrategy {
  source: string;
  query: string;
  filterBy: string;
  expectedResults: number;
}

/**
 * Generate a personalized outreach email for a specific prospect
 */
export function generateOutreachEmail(
  domainName: string,
  prospect: {
    businessName: string;
    contactName?: string;
    industry?: string;
    city?: string;
    currentDomain?: string;
  },
  tone: "professional" | "casual" | "direct" = "professional"
): OutreachEmail {
  const firstName = prospect.contactName?.split(" ")[0] || "there";
  const tld = domainName.split(".").slice(1).join(".");
  const isCA = tld === "ca";

  const templates = {
    professional: {
      subject: `${domainName} - Premium Domain Available`,
      body: `Hi ${firstName},

I noticed ${prospect.businessName} operates in the ${prospect.industry || "local"} space${prospect.city ? ` in ${prospect.city}` : ""}${prospect.currentDomain ? `, currently using ${prospect.currentDomain}` : ""}.

I own the domain ${domainName} and wanted to reach out because I believe it could be a strong fit for your business. ${isCA ? "A .ca domain signals trust and local relevance to Canadian customers." : ""}

A premium exact-match domain like ${domainName} can:
- Improve your search engine rankings for "${domainName.split(".")[0]}" searches
- Build instant credibility with ${prospect.city ? `${prospect.city} ` : ""}customers
- Be more memorable than longer or hyphenated alternatives

I'd be happy to discuss making this domain available to you at a fair price. Would you be open to a quick conversation?

Best regards`,
      followUpDays: 5,
    },
    casual: {
      subject: `Quick question about ${domainName}`,
      body: `Hey ${firstName},

I came across ${prospect.businessName} and noticed you might benefit from the domain ${domainName}.

${prospect.currentDomain ? `Right now you're using ${prospect.currentDomain} - upgrading to ${domainName} would be a solid move for your online presence.` : `Having ${domainName} would give you a premium online address that customers remember.`}

${isCA ? "Plus, .ca domains rank better in Canadian Google searches - it's a real competitive advantage.\n\n" : ""}Would it make sense to chat about this?

Cheers`,
      followUpDays: 4,
    },
    direct: {
      subject: `${domainName} is available - interested?`,
      body: `Hi ${firstName},

I own ${domainName} and think it would be valuable for ${prospect.businessName}.

${prospect.city ? `As a ${prospect.industry || "business"} in ${prospect.city}, ` : ""}this exact-match domain could drive qualified traffic directly to you.

Are you interested in acquiring it? Happy to discuss terms.

Best`,
      followUpDays: 7,
    },
  };

  const template = templates[tone];
  return {
    subject: template.subject,
    body: template.body,
    tone,
    followUpDays: template.followUpDays,
  };
}

/**
 * Score how well a prospect matches a domain
 */
export function scoreProspectMatch(
  domainName: string,
  prospect: {
    businessName: string;
    industry?: string;
    city?: string;
    currentDomain?: string;
    employeeCount?: string;
  }
): { score: number; reasons: string[] } {
  const sld = domainName.split(".")[0].toLowerCase();
  const reasons: string[] = [];
  let score = 30; // base

  // Industry keyword match
  const industryLower = (prospect.industry || "").toLowerCase();
  if (sld.includes(industryLower) || industryLower.includes(sld)) {
    score += 25;
    reasons.push("Industry directly matches domain keyword");
  }

  // City match
  const cityLower = (prospect.city || "").toLowerCase();
  if (sld.includes(cityLower)) {
    score += 20;
    reasons.push(`Domain contains their city (${prospect.city})`);
  }

  // Current domain analysis
  if (prospect.currentDomain) {
    const current = prospect.currentDomain.toLowerCase();
    if (current.includes("wix") || current.includes("squarespace") || current.includes("wordpress")) {
      score += 15;
      reasons.push("Currently using a website builder subdomain - high upgrade potential");
    }
    if (current.length > 25) {
      score += 10;
      reasons.push("Current domain is very long - they need something shorter");
    }
    if (current.includes("-")) {
      score += 8;
      reasons.push("Current domain has hyphens - less professional");
    }
  } else {
    score += 12;
    reasons.push("No clear existing domain - they may need one");
  }

  // Business size (bigger = bigger budget)
  if (prospect.employeeCount === "11-50" || prospect.employeeCount === "51-200") {
    score += 10;
    reasons.push("Mid-size business with budget for domain investment");
  }

  return { score: Math.min(100, score), reasons };
}
