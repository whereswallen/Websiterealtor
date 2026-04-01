import { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { Shield, Clock, Eye, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(new Date(date));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await db.domainListing.findUnique({ where: { id } });

  if (!listing) return { title: "Domain Not Found" };

  return {
    title: `${listing.name} - Domain For Sale | DomainFolio`,
    description: `${listing.name} is available for ${formatPrice(Number(listing.askingPrice))}. ${listing.description || `Premium ${listing.tld} domain name for sale.`}`,
    openGraph: {
      title: `${listing.name} - For Sale`,
      description: `Premium domain ${listing.name} available for ${formatPrice(Number(listing.askingPrice))}`,
      type: "website",
    },
  };
}

export default async function PublicListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const listing = await db.domainListing.findUnique({
    where: { id, isActive: true },
    include: {
      user: { select: { name: true, createdAt: true } },
      domain: { select: { estimatedValue: true, tld: true, registrar: true } },
      _count: { select: { offers: true } },
    },
  });

  if (!listing) notFound();

  // Increment views
  await db.domainListing.update({ where: { id }, data: { viewCount: { increment: 1 } } });

  const domainAge = listing.domain.registrar ? "Established" : "Unknown";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <h1 className="text-4xl font-bold">{listing.name}</h1>
            <div className="flex items-center gap-2 mt-3">
              <Badge variant="outline" className="text-sm">{listing.tld}</Badge>
              {listing.category && <Badge variant="secondary">{listing.category}</Badge>}
            </div>
          </div>

          {listing.description && (
            <Card>
              <CardHeader><CardTitle>About This Domain</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{listing.description}</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Domain Details</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">TLD</span>
                  <p className="font-medium">{listing.tld}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Length</span>
                  <p className="font-medium">{listing.name.split(".")[0].length} characters</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Registrar</span>
                  <p className="font-medium">{listing.domain.registrar || "Not specified"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Listed</span>
                  <p className="font-medium">{formatDate(listing.createdAt)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Trust signals */}
          <div className="grid grid-cols-3 gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="h-4 w-4 text-emerald-500" />
              Secure Escrow
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              Fast Transfer
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Eye className="h-4 w-4" />
              {listing.viewCount} views
            </div>
          </div>
        </div>

        {/* Purchase sidebar */}
        <div className="space-y-4">
          <Card className="border-primary/50 sticky top-8">
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">Price</CardTitle>
              <div className="text-4xl font-bold text-primary">
                {formatPrice(Number(listing.askingPrice))}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full" size="lg" asChild>
                <Link href={`/login?redirect=/marketplace/${listing.id}`}>
                  Buy Now <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href={`/login?redirect=/marketplace/${listing.id}`}>
                  Make an Offer
                </Link>
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                Sign in to purchase or make an offer.
                {listing._count.offers > 0 && ` ${listing._count.offers} offers received.`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">Seller</p>
              <p className="font-medium">{listing.user.name || "Verified Seller"}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Member since {formatDate(listing.user.createdAt)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
