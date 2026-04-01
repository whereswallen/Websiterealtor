"use client";

import { useState, useEffect } from "react";
import { Mail, Plus, Users, Send, Eye, MessageSquare, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Campaign {
  id: string;
  domainName: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  stats: {
    total: number;
    sent: number;
    opened: number;
    replied: number;
    converted: number;
  };
}

interface BuyerAnalysis {
  domain: string;
  targetIndustries: string[];
  targetCities: string[];
  buyerProfile: string;
  searchStrategy: Array<{ source: string; query: string; filterBy: string; expectedResults: number }>;
  estimatedPoolSize: number;
}

interface GeneratedEmail {
  subject: string;
  body: string;
  tone: string;
  followUpDays: number;
}

export default function OutreachPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [domain, setDomain] = useState("");
  const [analysis, setAnalysis] = useState<BuyerAnalysis | null>(null);
  const [email, setEmail] = useState<GeneratedEmail | null>(null);
  const [emailTone, setEmailTone] = useState("professional");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetch("/api/outreach/campaigns")
      .then((r) => r.json())
      .then(setCampaigns)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const analyzeBuyers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain) return;
    setAnalyzing(true);
    setAnalysis(null);

    const res = await fetch("/api/outreach/prospects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain }),
    });

    if (res.ok) setAnalysis(await res.json());
    setAnalyzing(false);
  };

  const generateEmail = async () => {
    setGenerating(true);
    const res = await fetch("/api/outreach/generate-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain,
        prospect: {
          businessName: "Example Business",
          contactName: "John Smith",
          industry: analysis?.targetIndustries[0] || "services",
          city: analysis?.targetCities[0] || "Toronto",
        },
        tone: emailTone,
      }),
    });

    if (res.ok) setEmail(await res.json());
    setGenerating(false);
  };

  const createCampaign = async () => {
    const res = await fetch("/api/outreach/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domainName: domain, name: `Sell ${domain}` }),
    });

    if (res.ok) {
      const newCampaign = await res.json();
      setCampaigns([newCampaign, ...campaigns]);
      setDialogOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Mail className="h-8 w-8 text-primary" />
          Buyer Outreach
        </h1>
        <p className="text-muted-foreground mt-1">
          Find businesses that need your domains. Generate personalized outreach. Close deals.
        </p>
      </div>

      <Tabs defaultValue="find">
        <TabsList>
          <TabsTrigger value="find">Find Buyers</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns ({campaigns.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="find" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Analyze a Domain</CardTitle>
              <CardDescription>
                Enter a domain you want to sell. We&apos;ll identify who needs it and draft your pitch.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={analyzeBuyers} className="flex gap-2">
                <Input
                  placeholder="e.g., torontoplumber.ca, calgarylawyer.ca"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" disabled={analyzing}>
                  {analyzing ? "Analyzing..." : "Find Buyers"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {analysis && (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Target Industries</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {analysis.targetIndustries.length > 0 ? (
                        analysis.targetIndustries.map((i) => (
                          <Badge key={i} className="capitalize">{i}</Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">General market</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Target Cities</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {analysis.targetCities.length > 0 ? (
                        analysis.targetCities.map((c) => (
                          <Badge key={c} variant="secondary" className="capitalize">{c}</Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">National</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Prospect Pool</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">~{analysis.estimatedPoolSize}</div>
                    <p className="text-xs text-muted-foreground">potential buyers</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" /> Buyer Profile
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{analysis.buyerProfile}</p>
                  {analysis.searchStrategy.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <h4 className="text-sm font-medium">How to find them:</h4>
                      {analysis.searchStrategy.map((s, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Badge variant="outline" className="text-xs">{s.source}</Badge>
                          <span>Search &quot;{s.query}&quot; &mdash; {s.filterBy}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Email generator */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5" /> Generate Outreach Email
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Select value={emailTone} onValueChange={setEmailTone}>
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="professional">Professional</SelectItem>
                        <SelectItem value="casual">Casual</SelectItem>
                        <SelectItem value="direct">Direct</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button onClick={generateEmail} disabled={generating}>
                      {generating ? "Generating..." : "Generate Email"}
                    </Button>
                  </div>

                  {email && (
                    <div className="rounded-lg border p-4 space-y-3">
                      <div>
                        <Label className="text-xs text-muted-foreground">Subject</Label>
                        <p className="font-medium">{email.subject}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Body</Label>
                        <pre className="text-sm whitespace-pre-wrap font-sans mt-1">{email.body}</pre>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t">
                        <span>Follow up after {email.followUpDays} days</span>
                        <Button size="sm" variant="outline" onClick={createCampaign}>
                          Create Campaign
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="campaigns" className="space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : campaigns.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No campaigns yet. Find buyers for a domain to create your first campaign.
              </CardContent>
            </Card>
          ) : (
            campaigns.map((c) => (
              <Card key={c.id}>
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{c.name}</h3>
                      <p className="text-sm text-muted-foreground">{c.domainName}</p>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Send className="h-4 w-4" /> {c.stats.sent}
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Eye className="h-4 w-4" /> {c.stats.opened}
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MessageSquare className="h-4 w-4" /> {c.stats.replied}
                      </div>
                      <Badge variant={c.isActive ? "success" : "secondary"}>
                        {c.isActive ? "Active" : "Paused"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
