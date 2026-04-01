"use client";

import { useState } from "react";
import { Search, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/utils";

interface ValuationResult {
  domain: string;
  factors: {
    lengthScore: number;
    tldScore: number;
    keywordScore: number;
    compositionScore: number;
    comparableScore: number;
    totalEstimate: number;
  };
  breakdown: Array<{
    factor: string;
    score: number;
    description: string;
  }>;
  comparableSales: Array<{
    domainName: string;
    salePrice: number;
    saleDate: string;
    source: string;
  }>;
}

interface BulkResult {
  domain: string;
  estimate: number;
}

export default function ValuationsPage() {
  const [singleDomain, setSingleDomain] = useState("");
  const [bulkDomains, setBulkDomains] = useState("");
  const [result, setResult] = useState<ValuationResult | null>(null);
  const [bulkResults, setBulkResults] = useState<BulkResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSingleValuation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleDomain) return;
    setLoading(true);

    const res = await fetch("/api/valuations/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: singleDomain }),
    });

    if (res.ok) {
      setResult(await res.json());
    }
    setLoading(false);
  };

  const handleBulkValuation = async (e: React.FormEvent) => {
    e.preventDefault();
    const domains = bulkDomains.split("\n").map((d) => d.trim()).filter(Boolean);
    if (domains.length === 0) return;
    setLoading(true);

    const res = await fetch("/api/valuations/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domains }),
    });

    if (res.ok) {
      const data = await res.json();
      setBulkResults(data.results);
    }
    setLoading(false);
  };

  const scoreColor = (score: number) => {
    if (score >= 70) return "text-emerald-500";
    if (score >= 40) return "text-amber-500";
    return "text-red-500";
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Domain Valuations</h1>

      <Tabs defaultValue="single">
        <TabsList>
          <TabsTrigger value="single">Single Domain</TabsTrigger>
          <TabsTrigger value="bulk">Bulk Valuation</TabsTrigger>
        </TabsList>

        <TabsContent value="single" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Estimate Domain Value</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSingleValuation} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Enter domain name (e.g., toronto.ca, example.com)"
                    value={singleDomain}
                    onChange={(e) => setSingleDomain(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button type="submit" disabled={loading}>
                  {loading ? "Analyzing..." : "Estimate"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {result && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{result.domain}</span>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-emerald-500" />
                      <span className="text-2xl text-emerald-500">
                        {formatCurrency(result.factors.totalEstimate)}
                      </span>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {result.breakdown.map((item) => (
                      <div key={item.factor} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{item.factor}</span>
                          <span className={`text-sm font-bold ${scoreColor(item.score)}`}>
                            {item.score}/100
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-muted">
                          <div
                            className="h-2 rounded-full bg-primary transition-all"
                            style={{ width: `${item.score}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {result.comparableSales.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Comparable Sales</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {result.comparableSales.map((sale, i) => (
                        <div key={i} className="flex items-center justify-between border-b pb-2 last:border-0">
                          <span className="text-sm">{sale.domainName}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{sale.source}</Badge>
                            <span className="font-medium">{formatCurrency(sale.salePrice)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="bulk" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bulk Domain Valuation</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBulkValuation} className="space-y-4">
                <textarea
                  className="flex min-h-[150px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder="Enter one domain per line (max 50)&#10;example.com&#10;toronto.ca&#10;aitools.io"
                  value={bulkDomains}
                  onChange={(e) => setBulkDomains(e.target.value)}
                />
                <Button type="submit" disabled={loading}>
                  {loading ? "Analyzing..." : "Estimate All"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {bulkResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="px-4 py-3 text-left font-medium">Domain</th>
                        <th className="px-4 py-3 text-right font-medium">Estimated Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkResults
                        .sort((a, b) => b.estimate - a.estimate)
                        .map((r) => (
                          <tr key={r.domain} className="border-b">
                            <td className="px-4 py-3">{r.domain}</td>
                            <td className="px-4 py-3 text-right font-medium">
                              {formatCurrency(r.estimate)}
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
