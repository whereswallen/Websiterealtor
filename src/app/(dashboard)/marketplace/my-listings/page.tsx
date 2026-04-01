"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface MyListing {
  id: string;
  name: string;
  tld: string;
  askingPrice: string | number;
  isActive: boolean;
  viewCount: number;
  createdAt: string;
  _count: { offers: number };
  offers: Array<{
    id: string;
    amount: string | number;
    createdAt: string;
    buyer: { name: string | null };
  }>;
}

export default function MyListingsPage() {
  const [listings, setListings] = useState<MyListing[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchListings = async () => {
    const res = await fetch("/api/marketplace/my-listings");
    if (res.ok) setListings(await res.json());
    setLoading(false);
  };

  useEffect(() => { fetchListings(); }, []);

  const handleOffer = async (offerId: string, action: "accept" | "reject") => {
    await fetch(`/api/marketplace/offers/${offerId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    fetchListings();
  };

  const toggleListing = async (id: string, isActive: boolean) => {
    await fetch(`/api/marketplace/listings/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    fetchListings();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">My Listings</h1>
        <Button asChild>
          <Link href="/marketplace/sell"><Plus className="mr-2 h-4 w-4" /> New Listing</Link>
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : listings.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No listings yet. List a domain for sale to get started.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {listings.map((listing) => (
            <Card key={listing.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">{listing.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                      <span>{formatCurrency(Number(listing.askingPrice))}</span>
                      <span>{listing.viewCount} views</span>
                      <span>{listing._count.offers} offers</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={listing.isActive ? "success" : "secondary"}>
                      {listing.isActive ? "Active" : "Paused"}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleListing(listing.id, listing.isActive)}
                    >
                      {listing.isActive ? "Pause" : "Activate"}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              {listing.offers.length > 0 && (
                <CardContent>
                  <h4 className="text-sm font-medium mb-2">Pending Offers</h4>
                  <div className="space-y-2">
                    {listing.offers.map((offer) => (
                      <div key={offer.id} className="flex items-center justify-between border rounded-md p-3">
                        <div>
                          <span className="font-medium">{formatCurrency(Number(offer.amount))}</span>
                          <span className="text-sm text-muted-foreground ml-2">
                            from {offer.buyer.name || "Anonymous"}
                          </span>
                          <span className="text-xs text-muted-foreground ml-2">
                            {formatDate(offer.createdAt)}
                          </span>
                        </div>
                        <div className="flex gap-1">
                          <Button size="sm" variant="default" onClick={() => handleOffer(offer.id, "accept")}>
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleOffer(offer.id, "reject")}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
