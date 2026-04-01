"use client";

import { useEffect, useState } from "react";
import { Check, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SubscriptionData {
  subscription: {
    tier: string;
    tierName: string;
    price: number;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  };
  usage: Record<string, number>;
  limits: Record<string, number>;
  features: string[];
  allTiers: Array<{
    tier: string;
    name: string;
    price: number;
    limits: Record<string, number>;
    features: string[];
  }>;
}

const featureLabels: Record<string, string> = {
  basic_valuation: "Basic Domain Valuation",
  canadian_valuation: "AI Canadian/.ca Valuation",
  portfolio_tracking: "Portfolio Tracking",
  basic_discovery: "Basic Domain Discovery",
  discovery: "Full Domain Discovery",
  keyword_scoring: "Keyword Opportunity Scoring",
  basic_outreach: "Buyer Outreach (limited)",
  full_outreach: "Unlimited Buyer Outreach",
  tbr_alerts: "TBR Alert Notifications",
  tbr_intelligence: "Full TBR List Intelligence",
  ai_emails: "AI-Generated Outreach Emails",
  priority_support: "Priority Support",
  all: "All Features Unlimited",
};

const limitLabels: Record<string, string> = {
  valuation: "Valuations / day",
  keyword_analysis: "Keyword Analyses / day",
  outreach: "Outreach Emails / day",
  tbr_scan: "TBR List Scans / day",
};

export default function PricingPage() {
  const [data, setData] = useState<SubscriptionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/subscription")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Pricing</h1>
        <div className="grid gap-6 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-96 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  const currentTier = data?.subscription.tier || "FREE";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <CreditCard className="h-8 w-8 text-primary" /> Pricing
        </h1>
        <p className="text-muted-foreground mt-1">
          Choose the plan that fits your domain investing needs.
        </p>
      </div>

      {/* Current usage */}
      {data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Today&apos;s Usage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              {Object.entries(data.limits).map(([key, limit]) => {
                const used = data.usage[key] || 0;
                const isUnlimited = limit === -1;
                const pct = isUnlimited ? 0 : (used / limit) * 100;
                return (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{limitLabels[key] || key}</span>
                      <span className="font-medium">
                        {used} / {isUnlimited ? "Unlimited" : limit}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-primary"
                        }`}
                        style={{ width: isUnlimited ? "5%" : `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tier cards */}
      <div className="grid gap-6 md:grid-cols-4">
        {data?.allTiers.map((tier) => {
          const isCurrent = tier.tier === currentTier;
          const isPopular = tier.tier === "PRO";
          return (
            <Card
              key={tier.tier}
              className={`relative ${isPopular ? "border-primary shadow-lg" : ""} ${
                isCurrent ? "ring-2 ring-primary" : ""
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary">Most Popular</Badge>
                </div>
              )}
              <CardHeader>
                <CardTitle>{tier.name}</CardTitle>
                <CardDescription>
                  <span className="text-3xl font-bold text-foreground">
                    ${tier.price}
                  </span>
                  {tier.price > 0 && <span className="text-muted-foreground">/month</span>}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {Object.entries(tier.limits).map(([key, limit]) => (
                    <div key={key} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{limitLabels[key] || key}</span>
                      <span className="font-medium">
                        {limit === -1 ? "Unlimited" : limit === 0 ? "-" : limit}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-4 space-y-2">
                  {tier.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                      <span>{featureLabels[f] || f}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter>
                {isCurrent ? (
                  <Button className="w-full" variant="outline" disabled>
                    Current Plan
                  </Button>
                ) : (
                  <Button className="w-full" variant={isPopular ? "default" : "outline"}>
                    {tier.price === 0 ? "Downgrade" : "Upgrade"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
