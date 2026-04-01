"use client";

import { useState } from "react";
import { Search, BookmarkPlus, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/utils";

interface DiscoveredDomain {
  id: string;
  name: string;
  tld: string;
  source: string;
  auctionPrice: string | number | null;
  auctionEndDate: string | null;
  expiryDate: string | null;
  scrapedAt: string;
  metrics: Record<string, unknown> | null;
}

export default function DiscoverPage() {
  const [domains, setDomains] = useState<DiscoveredDomain[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [tldFilter, setTldFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [total, setTotal] = useState(0);

  const fetchDomains = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (tldFilter !== "all") params.set("tld", tldFilter);
    if (sourceFilter !== "all") params.set("source", sourceFilter);

    const res = await fetch(`/api/discover?${params}`);
    if (res.ok) {
      const data = await res.json();
      setDomains(data.domains);
      setTotal(data.total);
    }
    setLoading(false);
  };

  const addToWatchlist = async (domainName: string, source: string) => {
    await fetch("/api/discover/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domainName, source }),
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDomains();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Domain Discovery</h1>
        <Badge variant="secondary">{total} domains found</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" /> Search & Filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by keyword..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? "Searching..." : "Search"}
              </Button>
            </div>
            <div className="flex gap-4">
              <Select value={tldFilter} onValueChange={setTldFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="TLD" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All TLDs</SelectItem>
                  <SelectItem value=".com">.com</SelectItem>
                  <SelectItem value=".ca">.ca</SelectItem>
                  <SelectItem value=".net">.net</SelectItem>
                  <SelectItem value=".org">.org</SelectItem>
                  <SelectItem value=".io">.io</SelectItem>
                  <SelectItem value=".ai">.ai</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="Source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="EXPIREDDOMAINS">Expired Domains</SelectItem>
                  <SelectItem value="GODADDY_AUCTION">GoDaddy Auctions</SelectItem>
                  <SelectItem value="NAMEJET">NameJet</SelectItem>
                  <SelectItem value="DYNADOT">Dynadot</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="rounded-md border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left font-medium">Domain</th>
                <th className="px-4 py-3 text-left font-medium">Source</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
                <th className="px-4 py-3 text-left font-medium">Expiry/Auction End</th>
                <th className="px-4 py-3 text-left font-medium">Scraped</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {domains.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    {loading ? "Loading..." : "No domains found. Try a different search or wait for the next scrape."}
                  </td>
                </tr>
              ) : (
                domains.map((d) => (
                  <tr key={d.id} className="border-b transition-colors hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{d.source}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {d.auctionPrice ? formatCurrency(Number(d.auctionPrice)) : "-"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {d.expiryDate ? formatDate(d.expiryDate) : d.auctionEndDate ? formatDate(d.auctionEndDate) : "-"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(d.scrapedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => addToWatchlist(d.name, d.source)}
                      >
                        <BookmarkPlus className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
