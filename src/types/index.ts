import type {
  Domain,
  Transaction,
  ValuationHistory,
  DiscoveredDomain,
  Watchlist,
  Alert,
  ComparableSale,
} from "@prisma/client";

export type {
  Domain, Transaction, ValuationHistory, DiscoveredDomain, Watchlist, Alert, ComparableSale,
};

export type {
  RegionalSaleData,
  KeywordAnalysis,
  ProspectBusiness,
  OutreachCampaign,
  OutreachMessage,
  TbrListEntry,
  TbrWatchCriteria,
  Subscription,
  UsageRecord,
} from "@prisma/client";

export type DomainWithRelations = Domain & {
  transactions?: Transaction[];
  valuationHistory?: ValuationHistory[];
};

export type PortfolioStats = {
  totalDomains: number;
  totalInvested: number;
  estimatedValue: number;
  totalProfit: number;
  roi: number;
  upcomingRenewals: number;
};

export type PnlData = {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
};

export type ValuationFactors = {
  lengthScore: number;
  tldScore: number;
  keywordScore: number;
  compositionScore: number;
  comparableScore: number;
  totalEstimate: number;
};

export type AlertCriteria = {
  keywords?: string[];
  tlds?: string[];
  maxPrice?: number;
  minLength?: number;
  maxLength?: number;
  sources?: string[];
};
