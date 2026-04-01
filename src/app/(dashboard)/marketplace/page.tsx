"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShoppingCart, Search, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";

interface Listing {
  id: string;
  name: string;
  tld: string;
  askingPrice: string | number;
  description: string | null;
  category: string | null;
  viewCount: number;
  createdAt: string;
  user: { id: string; name: string | null };
  _count: { offers: number };
}

export default function MarketplacePage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [tldFilter, setTldFilter] = useState("all");

  const fetchListings = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (sort) params.set("sort", sort);
    if (tldFilter !== "all") params.set("tld", tldFilter);

    const res = await fetch(`/api/marketplace/listings?${params}`);
    if (res.ok) {
      const data = await res.json();
      setListings(data.listings);
    }
    setLoading(false);
  };

  useEffect(() => { fetchListings(); }, [sort, tldFilter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ShoppingCart className="h-8 w-8 text-primary" /> Marketplace
          </h1>
          <p className="text-muted-foreground mt-1">Buy and sell domains from other investors</p>
        </div>
        <Button asChild>
          <Link href="/marketplace/sell">
            <Tag className="mr-2 h-4 w-4" /> Sell a Domain
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <form onSubmit={(e) => { e.preventDefault(); fetchListings(); }} className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search domains..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </form>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="price-asc">Price: Low</SelectItem>
            <SelectItem value="price-desc">Price: High</SelectItem>
            <SelectItem value="popular">Most Viewed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={tldFilter} onValueChange={setTldFilter}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All TLDs</SelectItem>
            <SelectItem value=".com">.com</SelectItem>
            <SelectItem value=".ca">.ca</SelectItem>
            <SelectItem value=".net">.net</SelectItem>
            <SelectItem value=".io">.io</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Listings grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No listings yet. Be the first to list a domain for sale!
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <Link key={listing.id} href={`/marketplace/${listing.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader>
                  <CardTitle className="text-lg">{listing.name}</CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline">{listing.tld}</Badge>
                    {listing.category && <Badge variant="secondary">{listing.category}</Badge>}
                  </div>
                </CardHeader>
                <CardContent>
                  {listing.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{listing.description}</p>
                  )}
                </CardContent>
                <CardFooter className="flex justify-between">
                  <span className="text-xl font-bold text-primary">
                    {formatCurrency(Number(listing.askingPrice))}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{listing._count.offers} offers</span>
                    <span>{listing.viewCount} views</span>
                  </div>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
