import { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";
import { Globe, Shield, ArrowRight, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ domain: string }>;
}): Promise<Metadata> {
  const { domain } = await params;
  const domainName = decodeURIComponent(domain);

  const listing = await db.domainListing.findFirst({
    where: { name: { equals: domainName, mode: "insensitive" }, isActive: true },
  });

  const title = `${domainName} - This Domain Is For Sale`;
  const description = listing
    ? `${domainName} is available for ${formatPrice(Number(listing.askingPrice))}. Make an offer or buy now.`
    : `${domainName} may be available for purchase. Contact us for pricing.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
  };
}

export default async function ForSaleLandingPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const domainName = decodeURIComponent(domain);

  // Look up the listing
  const listing = await db.domainListing.findFirst({
    where: { name: { equals: domainName, mode: "insensitive" }, isActive: true },
    include: {
      user: { select: { name: true, email: true } },
    },
  });

  // Also check if it's just a domain in someone's portfolio marked as LISTED
  const portfolioDomain = !listing
    ? await db.domain.findFirst({
        where: { name: { equals: domainName, mode: "insensitive" }, status: "LISTED" },
        include: { user: { select: { name: true, email: true } } },
      })
    : null;

  if (!listing && !portfolioDomain) notFound();

  const price = listing ? Number(listing.askingPrice) : null;
  const description = listing?.description;
  const tld = domainName.includes(".") ? `.${domainName.split(".").slice(1).join(".")}` : "";

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4">
      {/* Hero section — this is what buyers see when they type the domain */}
      <div className="text-center max-w-2xl mx-auto space-y-8">
        {/* Domain name - big and bold */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
            <Globe className="h-4 w-4" />
            This domain is for sale
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
            {domainName}
          </h1>
        </div>

        {/* Price */}
        {price && (
          <div className="text-3xl font-bold text-primary">
            {formatPrice(price)}
          </div>
        )}

        {/* Description */}
        {description && (
          <p className="text-lg text-muted-foreground max-w-lg mx-auto">
            {description}
          </p>
        )}

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {listing ? (
            <>
              <Button size="lg" className="text-lg px-8" asChild>
                <Link href={`/login?redirect=/marketplace/${listing.id}`}>
                  Buy Now {price && `— ${formatPrice(price)}`}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8" asChild>
                <Link href={`/login?redirect=/marketplace/${listing.id}`}>
                  <Mail className="mr-2 h-5 w-5" />
                  Make an Offer
                </Link>
              </Button>
            </>
          ) : (
            <Button size="lg" className="text-lg px-8" asChild>
              <Link href="/register">
                <Mail className="mr-2 h-5 w-5" />
                Contact Seller
              </Link>
            </Button>
          )}
        </div>

        {/* Trust signals */}
        <div className="flex flex-wrap gap-6 justify-center text-sm text-muted-foreground pt-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-500" />
            Secure Escrow Payment
          </div>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Fast Domain Transfer
          </div>
        </div>
      </div>

      {/* Domain stats card */}
      <Card className="mt-12 max-w-md w-full">
        <CardContent className="pt-6 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Domain</span>
            <span className="font-medium">{domainName}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">TLD</span>
            <span className="font-medium">{tld}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Length</span>
            <span className="font-medium">{domainName.split(".")[0].length} characters</span>
          </div>
          {price && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Price</span>
              <span className="font-bold text-primary">{formatPrice(price)}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Powered by */}
      <p className="mt-8 text-xs text-muted-foreground">
        Powered by{" "}
        <Link href="/" className="text-primary hover:underline">
          DomainFolio
        </Link>
      </p>
    </div>
  );
}
