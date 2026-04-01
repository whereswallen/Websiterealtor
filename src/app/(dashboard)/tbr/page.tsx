"use client";

import { useState } from "react";
import { ListChecks, ArrowUpDown, Star, MapPin, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

interface TbrResult {
  domain: string;
  tld: string;
  aiScore: number;
  estimatedValue: number;
  category: string;
  isGeo: boolean;
  geoLocation: string | null;
  keywordMatch: string | null;
  topBuyerType: string;
  factors: {
    valueScore: number;
    demandScore: number;
    lengthScore: number;
    compositionScore: number;
    tldScore: number;
    geoScore: number;
  };
  recommendation: string;
  reasoning: string;
}

interface TbrResponse {
  total: number;
  scored: number;
  strongBuy: number;
  buy: number;
  watch: number;
  skip: number;
  results: TbrResult[];
}

const recColors: Record<string, string> = {
  STRONG_BUY: "bg-emerald-500 text-white",
  BUY: "bg-blue-500 text-white",
  WATCH: "bg-amber-500 text-white",
  SKIP: "bg-muted text-muted-foreground",
};

const catColors: Record<string, "default" | "secondary" | "outline" | "success" | "warning"> = {
  "geo-premium": "success",
  "keyword-premium": "default",
  "short-premium": "warning",
  brandable: "secondary",
  standard: "outline",
};

export default function TbrPage() {
  const [domains, setDomains] = useState("");
  const [response, setResponse] = useState<TbrResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [minScore, setMinScore] = useState("");
  const [tldFilter, setTldFilter] = useState("all");
  const [geoOnly, setGeoOnly] = useState(false);

  const handleScore = async (e: React.FormEvent) => {
    e.preventDefault();
    const domainList = domains.split("\n").map((d) => d.trim()).filter(Boolean);
    if (!domainList.length) return;
    setLoading(true);

    const criteria: Record<string, unknown> = {};
    if (minScore) criteria.minAiScore = parseInt(minScore);
    if (tldFilter !== "all") criteria.tlds = [tldFilter];
    if (geoOnly) criteria.geoOnly = true;

    const res = await fetch("/api/tbr/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domains: domainList, criteria }),
    });

    if (res.ok) setResponse(await res.json());
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <ListChecks className="h-8 w-8 text-primary" />
          TBR / Drop List Intelligence
        </h1>
        <p className="text-muted-foreground mt-1">
          Paste a TBR list. AI scores every domain and pushes you a ranked shortlist.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Score a TBR/Drop List</CardTitle>
          <CardDescription>
            Paste domains from CIRA TBR, Pool, SnapNames, or any drop list. Max 500.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleScore} className="space-y-4">
            <textarea
              className="flex min-h-[200px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm font-mono placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder={"Paste domains (one per line)\ntorontodental.ca\nvancouverplumber.ca\nacme.ca\nbolt.ca\ninvest.ca\n..."}
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
            />

            <div className="flex gap-4 items-end">
              <div className="space-y-2">
                <Label className="text-xs">Min AI Score</Label>
                <Input
                  type="number"
                  placeholder="e.g., 50"
                  value={minScore}
                  onChange={(e) => setMinScore(e.target.value)}
                  className="w-28"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">TLD Filter</Label>
                <Select value={tldFilter} onValueChange={setTldFilter}>
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value=".ca">.ca</SelectItem>
                    <SelectItem value=".com">.com</SelectItem>
                    <SelectItem value=".net">.net</SelectItem>
                    <SelectItem value=".io">.io</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant={geoOnly ? "default" : "outline"}
                onClick={() => setGeoOnly(!geoOnly)}
                className="gap-1"
              >
                <MapPin className="h-4 w-4" /> Geo Only
              </Button>
              <Button type="submit" disabled={loading} className="ml-auto">
                {loading ? "Scoring..." : "Score List"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {response && (
        <>
          {/* Summary stats */}
          <div className="grid gap-4 md:grid-cols-5">
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold">{response.total}</div>
                <p className="text-xs text-muted-foreground">Total Scanned</p>
              </CardContent>
            </Card>
            <Card className="border-emerald-500/50">
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-emerald-500">{response.strongBuy}</div>
                <p className="text-xs text-muted-foreground">Strong Buy</p>
              </CardContent>
            </Card>
            <Card className="border-blue-500/50">
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-blue-500">{response.buy}</div>
                <p className="text-xs text-muted-foreground">Buy</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-amber-500">{response.watch}</div>
                <p className="text-xs text-muted-foreground">Watch</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-muted-foreground">{response.skip}</div>
                <p className="text-xs text-muted-foreground">Skip</p>
              </CardContent>
            </Card>
          </div>

          {/* Results table */}
          <Card>
            <CardHeader>
              <CardTitle>Ranked Results</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="px-3 py-3 text-left font-medium">Rank</th>
                      <th className="px-3 py-3 text-left font-medium">Domain</th>
                      <th className="px-3 py-3 text-center font-medium">AI Score</th>
                      <th className="px-3 py-3 text-center font-medium">Rec</th>
                      <th className="px-3 py-3 text-right font-medium">Est. Value</th>
                      <th className="px-3 py-3 text-center font-medium">Category</th>
                      <th className="px-3 py-3 text-left font-medium">Reasoning</th>
                    </tr>
                  </thead>
                  <tbody>
                    {response.results.map((r, i) => (
                      <tr key={r.domain} className="border-b hover:bg-muted/50">
                        <td className="px-3 py-3 text-muted-foreground">#{i + 1}</td>
                        <td className="px-3 py-3">
                          <div className="font-medium">{r.domain}</div>
                          <div className="flex gap-1 mt-1">
                            {r.isGeo && (
                              <Badge variant="outline" className="text-xs gap-1">
                                <MapPin className="h-3 w-3" /> {r.geoLocation}
                              </Badge>
                            )}
                            {r.keywordMatch && (
                              <Badge variant="outline" className="text-xs gap-1">
                                <Tag className="h-3 w-3" /> {r.keywordMatch}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={`text-lg font-bold ${
                            r.aiScore >= 70 ? "text-emerald-500" :
                            r.aiScore >= 50 ? "text-blue-500" :
                            r.aiScore >= 35 ? "text-amber-500" : "text-muted-foreground"
                          }`}>
                            {r.aiScore}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${recColors[r.recommendation]}`}>
                            {r.recommendation.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-medium">
                          {formatCurrency(r.estimatedValue)}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <Badge variant={catColors[r.category] || "outline"} className="text-xs">
                            {r.category.replace("-", " ")}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted-foreground max-w-[250px]">
                          {r.reasoning}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
