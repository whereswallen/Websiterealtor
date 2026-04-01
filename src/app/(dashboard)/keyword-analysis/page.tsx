"use client";

import { useState } from "react";
import { Target, DollarSign, BarChart3, Users, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

interface KeywordResult {
  domain: string;
  keyword: string;
  commercialIntent: number;
  estimatedSearchVolume: number;
  estimatedLocalVolume: number;
  estimatedCpc: number;
  competition: number;
  topBuyerType: { type: string; score: number; maxBudget: number; reasoning: string };
  allBuyerTypes: Array<{ type: string; score: number; maxBudget: number; reasoning: string }>;
  geoRelevance: Array<{ location: string; relevance: number }>;
  industryTags: string[];
  opportunityScore: number;
  insight: string;
}

export default function KeywordAnalysisPage() {
  const [domain, setDomain] = useState("");
  const [result, setResult] = useState<KeywordResult | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain) return;
    setLoading(true);
    const res = await fetch("/api/keyword-analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain }),
    });
    if (res.ok) setResult(await res.json());
    setLoading(false);
  };

  const scoreColor = (s: number) =>
    s >= 70 ? "text-emerald-500" : s >= 40 ? "text-amber-500" : "text-red-500";

  const scoreBadge = (s: number) =>
    s >= 70 ? "success" as const : s >= 40 ? "warning" as const : "destructive" as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Target className="h-8 w-8 text-primary" />
          Keyword Opportunity Scoring
        </h1>
        <p className="text-muted-foreground mt-1">
          Commercial intent, local search volume, and which buyer type pays the most.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleAnalyze} className="flex gap-2">
            <Input
              placeholder="Enter domain (e.g., torontoplumber.ca, calgarylawyer.ca)"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" disabled={loading}>
              {loading ? "Analyzing..." : "Analyze"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <>
          {/* Opportunity score hero */}
          <Card className="border-primary/50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">{result.domain}</CardTitle>
                  <CardDescription className="flex items-center gap-2 mt-1">
                    {result.industryTags.map((tag) => (
                      <Badge key={tag} variant="secondary">{tag}</Badge>
                    ))}
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className={`text-4xl font-bold ${scoreColor(result.opportunityScore)}`}>
                    {result.opportunityScore}
                  </div>
                  <div className="text-sm text-muted-foreground">Opportunity Score</div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm">{result.insight}</p>
              </div>
            </CardContent>
          </Card>

          {/* Metrics grid */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-1">
                  <Target className="h-4 w-4" /> Commercial Intent
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${scoreColor(result.commercialIntent)}`}>
                  {result.commercialIntent}/100
                </div>
                <div className="h-2 rounded-full bg-muted mt-2">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${result.commercialIntent}%` }} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-1">
                  <BarChart3 className="h-4 w-4" /> Local Search Volume
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{result.estimatedLocalVolume.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                  {result.estimatedSearchVolume.toLocaleString()} total / mo
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-1">
                  <DollarSign className="h-4 w-4" /> Est. CPC
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${result.estimatedCpc}</div>
                <p className="text-xs text-muted-foreground">
                  Businesses pay this per click
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground flex items-center gap-1">
                  Competition
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge variant={scoreBadge(result.competition)} className="text-lg px-3 py-1">
                  {result.competition}/100
                </Badge>
                <p className="text-xs text-muted-foreground mt-1">
                  {result.competition >= 70 ? "Highly competitive" : result.competition >= 40 ? "Moderate" : "Low competition"}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Buyer analysis */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" /> Buyer Type Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {result.allBuyerTypes.map((buyer) => (
                  <div key={buyer.type} className="space-y-2 border-b pb-3 last:border-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant={buyer.type === result.topBuyerType.type ? "default" : "outline"}>
                          {buyer.type.replace("_", " ")}
                        </Badge>
                        <span className={`text-sm font-bold ${scoreColor(buyer.score)}`}>
                          {buyer.score}%
                        </span>
                      </div>
                      <span className="text-sm font-medium">
                        Budget: {formatCurrency(buyer.maxBudget)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{buyer.reasoning}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {result.geoRelevance.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" /> Geographic Relevance
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.geoRelevance.map((geo) => (
                    <div key={geo.location} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="capitalize font-medium">{geo.location}</span>
                        <span className={scoreColor(geo.relevance)}>{geo.relevance}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted">
                        <div className="h-2 rounded-full bg-primary" style={{ width: `${geo.relevance}%` }} />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}
