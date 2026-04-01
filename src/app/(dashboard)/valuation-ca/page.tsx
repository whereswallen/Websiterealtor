"use client";

import { useState } from "react";
import { MapPin, TrendingUp, Users, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/utils";

interface ValuationResult {
  domain: string;
  tld: string;
  estimatedValue: number;
  confidenceScore: number;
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
  comparableSales?: Array<{
    domainName: string;
    salePrice: number;
    saleDate: string;
    region: string;
    source: string;
  }>;
}

export default function CanadianValuationPage() {
  const [domain, setDomain] = useState("");
  const [bulkDomains, setBulkDomains] = useState("");
  const [region, setRegion] = useState("CA");
  const [result, setResult] = useState<ValuationResult | null>(null);
  const [bulkResults, setBulkResults] = useState<ValuationResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleValuation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain) return;
    setLoading(true);

    const res = await fetch("/api/valuation-ca", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain, region }),
    });

    if (res.ok) setResult(await res.json());
    setLoading(false);
  };

  const handleBulkValuation = async (e: React.FormEvent) => {
    e.preventDefault();
    const domains = bulkDomains.split("\n").map((d) => d.trim()).filter(Boolean);
    if (!domains.length) return;
    setLoading(true);

    const res = await fetch("/api/valuation-ca", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domains, region }),
    });

    if (res.ok) {
      const data = await res.json();
      setBulkResults(data.results);
    }
    setLoading(false);
  };

  const scoreColor = (score: number) =>
    score >= 70 ? "text-emerald-500" : score >= 40 ? "text-amber-500" : "text-red-500";

  const confidenceColor = (score: number) =>
    score >= 70 ? "success" as const : score >= 40 ? "warning" as const : "destructive" as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <MapPin className="h-8 w-8 text-primary" />
          Canadian Domain Valuation
        </h1>
        <p className="text-muted-foreground mt-1">
          AI-powered valuation trained on actual .ca sale data. Not US-centric garbage.
        </p>
      </div>

      <Tabs defaultValue="single">
        <TabsList>
          <TabsTrigger value="single">Single Domain</TabsTrigger>
          <TabsTrigger value="bulk">Bulk Valuation</TabsTrigger>
        </TabsList>

        <TabsContent value="single" className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleValuation} className="flex gap-2">
                <Input
                  placeholder="e.g., torontodentist.ca, vancouver.ca, invest.ca"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="flex-1"
                />
                <Select value={region} onValueChange={setRegion}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CA">Canada</SelectItem>
                    <SelectItem value="US">US Market</SelectItem>
                    <SelectItem value="UK">UK Market</SelectItem>
                    <SelectItem value="AU">Australia</SelectItem>
                  </SelectContent>
                </Select>
                <Button type="submit" disabled={loading}>
                  {loading ? "Analyzing..." : "Value Domain"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {result && (
            <>
              {/* Main result card */}
              <Card className="border-primary/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl">{result.domain}</CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <Badge variant={confidenceColor(result.confidenceScore)}>
                          {result.confidenceScore}% confidence
                        </Badge>
                        {result.isGeo && <Badge variant="secondary">Geographic</Badge>}
                        {result.factors.keywordMatch && (
                          <Badge variant="secondary">Keyword: {result.factors.keywordMatch}</Badge>
                        )}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-primary">
                        {formatCurrency(result.estimatedValue)}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Range: {formatCurrency(result.priceRange.low)} - {formatCurrency(result.priceRange.high)}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-sm">{result.marketInsight}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Factor breakdown */}
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" /> Valuation Factors
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {[
                      { name: "Domain Length", score: result.factors.lengthScore, value: result.factors.lengthValue },
                      { name: "Geographic Premium", score: result.factors.geoScore, value: result.factors.geoPremium },
                      { name: "Keyword Value", score: result.factors.keywordScore, value: result.factors.keywordValue },
                      { name: "Composition", score: result.factors.compositionScore, value: null },
                      { name: "TLD Value", score: result.factors.tldScore, value: null },
                      { name: "Comparable Sales", score: result.factors.comparableScore, value: result.factors.comparableAvg },
                    ].map((factor) => (
                      <div key={factor.name} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">{factor.name}</span>
                          <div className="flex items-center gap-2">
                            {factor.value !== null && factor.value > 0 && (
                              <span className="text-muted-foreground">+{formatCurrency(factor.value)}</span>
                            )}
                            <span className={scoreColor(factor.score)}>{factor.score}/100</span>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-muted">
                          <div
                            className="h-2 rounded-full bg-primary transition-all"
                            style={{ width: `${factor.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Users className="h-5 w-5" /> Target Buyers
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {result.topBuyerTypes.length > 0 ? (
                      <div className="space-y-3">
                        {result.topBuyerTypes.map((type) => (
                          <div key={type} className="flex items-center gap-2">
                            <Badge variant="outline">{type.replace("_", " ")}</Badge>
                          </div>
                        ))}
                        {result.factors.geoLocation && (
                          <p className="text-sm text-muted-foreground mt-4">
                            Primary market: <span className="font-medium capitalize">{result.factors.geoLocation}</span>, {region}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">General market appeal</p>
                    )}

                    {result.comparableSales && result.comparableSales.length > 0 && (
                      <div className="mt-6 border-t pt-4">
                        <h4 className="text-sm font-medium mb-3">Comparable Sales</h4>
                        <div className="space-y-2">
                          {result.comparableSales.map((sale, i) => (
                            <div key={i} className="flex justify-between text-sm">
                              <span>{sale.domainName}</span>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">{sale.region}</Badge>
                                <span className="font-medium">{formatCurrency(sale.salePrice)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="bulk" className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleBulkValuation} className="space-y-4">
                <textarea
                  className="flex min-h-[150px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder={"Paste domains (one per line, max 100)\ntorontodentist.ca\nvancouver.ca\ninvest.ca"}
                  value={bulkDomains}
                  onChange={(e) => setBulkDomains(e.target.value)}
                />
                <Button type="submit" disabled={loading}>
                  {loading ? "Analyzing..." : "Value All"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {bulkResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Results ({bulkResults.length} domains)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="px-4 py-3 text-left font-medium">Domain</th>
                        <th className="px-4 py-3 text-right font-medium">Value</th>
                        <th className="px-4 py-3 text-center font-medium">Confidence</th>
                        <th className="px-4 py-3 text-left font-medium">Type</th>
                        <th className="px-4 py-3 text-left font-medium">Insight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkResults.map((r) => (
                        <tr key={r.domain} className="border-b hover:bg-muted/50">
                          <td className="px-4 py-3 font-medium">{r.domain}</td>
                          <td className="px-4 py-3 text-right font-bold text-primary">
                            {formatCurrency(r.estimatedValue)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge variant={confidenceColor(r.confidenceScore)} className="text-xs">
                              {r.confidenceScore}%
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1">
                              {r.isGeo && <Badge variant="secondary" className="text-xs">Geo</Badge>}
                              {r.factors.keywordMatch && <Badge variant="outline" className="text-xs">{r.factors.keywordMatch}</Badge>}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground max-w-[300px] truncate">
                            {r.marketInsight}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
