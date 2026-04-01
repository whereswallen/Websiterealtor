"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, DollarSign, Eye, MessageSquare } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";

interface ListingDetail {
  id: string;
  name: string;
  tld: string;
  askingPrice: string | number;
  minOfferPrice: string | number | null;
  description: string | null;
  category: string | null;
  viewCount: number;
  createdAt: string;
  user: { id: string; name: string | null };
  offers: Array<{ id: string; amount: string | number; createdAt: string }>;
  domain: { estimatedValue: string | number | null; manualValuation: string | number | null; registrar: string | null };
}

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [offerAmount, setOfferAmount] = useState("");
  const [offerMessage, setOfferMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [offerDialogOpen, setOfferDialogOpen] = useState(false);

  useEffect(() => {
    fetch(`/api/marketplace/listings/${params.id}`)
      .then((r) => r.json())
      .then(setListing)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params.id]);

  const handleMakeOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/marketplace/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: params.id,
        amount: parseFloat(offerAmount),
        message: offerMessage || undefined,
      }),
    });
    if (res.ok) {
      setOfferDialogOpen(false);
      setOfferAmount("");
      setOfferMessage("");
      // Refresh
      const updated = await fetch(`/api/marketplace/listings/${params.id}`).then((r) => r.json());
      setListing(updated);
    }
    setSubmitting(false);
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  if (!listing) return <p className="text-muted-foreground">Listing not found.</p>;

  const valuation = Number(listing.domain.manualValuation || listing.domain.estimatedValue || 0);
  const highestOffer = listing.offers[0] ? Number(listing.offers[0].amount) : 0;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/marketplace"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Marketplace</Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-3xl">{listing.name}</CardTitle>
                  <CardDescription className="flex items-center gap-2 mt-2">
                    <Badge variant="outline">{listing.tld}</Badge>
                    {listing.category && <Badge variant="secondary">{listing.category}</Badge>}
                    <span className="text-xs">Listed {formatDate(listing.createdAt)}</span>
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-primary">
                    {formatCurrency(Number(listing.askingPrice))}
                  </div>
                  <p className="text-xs text-muted-foreground">Asking Price</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {listing.description && <p className="text-sm">{listing.description}</p>}
            </CardContent>
          </Card>

          {/* Domain details */}
          <Card>
            <CardHeader><CardTitle>Domain Details</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Registrar</span>
                <span>{listing.domain.registrar || "Unknown"}</span>
              </div>
              {valuation > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Estimated Value</span>
                  <span>{formatCurrency(valuation)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Views</span>
                <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {listing.viewCount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Offers</span>
                <span>{listing.offers.length}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar: actions */}
        <div className="space-y-4">
          <Card className="border-primary/50">
            <CardHeader>
              <CardTitle>Make a Purchase</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full" size="lg">
                <DollarSign className="mr-2 h-4 w-4" />
                Buy Now - {formatCurrency(Number(listing.askingPrice))}
              </Button>

              <Dialog open={offerDialogOpen} onOpenChange={setOfferDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <MessageSquare className="mr-2 h-4 w-4" /> Make an Offer
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Make an Offer on {listing.name}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleMakeOffer} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Your Offer ($)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={offerAmount}
                        onChange={(e) => setOfferAmount(e.target.value)}
                        placeholder={listing.minOfferPrice ? `Min: $${listing.minOfferPrice}` : "Enter amount"}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Message (optional)</Label>
                      <textarea
                        className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        value={offerMessage}
                        onChange={(e) => setOfferMessage(e.target.value)}
                        placeholder="Why you're interested..."
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={submitting}>
                      {submitting ? "Submitting..." : "Submit Offer"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              {highestOffer > 0 && (
                <p className="text-xs text-center text-muted-foreground">
                  Highest offer: {formatCurrency(highestOffer)}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Seller</CardTitle></CardHeader>
            <CardContent>
              <p className="font-medium">{listing.user.name || "Anonymous"}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
