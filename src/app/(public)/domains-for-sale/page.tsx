import { Metadata } from "next";
import { db } from "@/lib/db";
import Link from "next/link";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = {
  title: "Premium Domains for Sale | DomainFolio Marketplace",
  description: "Browse and buy premium domain names. Find .com, .ca, and other TLD domains from verified sellers. Geographic domains, keyword domains, brandable names.",
  openGraph: {
    title: "Premium Domains for Sale | DomainFolio Marketplace",
    description: "Browse and buy premium domain names from verified sellers.",
    type: "website",
  },
};

function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

export default async function PublicMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; tld?: string; page?: string }>;
}) {
  const params = await searchParams;
  const page = parseInt(params.page || "1");
  const limit = 24;

  const where: Record<string, unknown> = { isActive: true };
  if (params.search) where.name = { contains: params.search, mode: "insensitive" };
  if (params.tld) where.tld = params.tld;

  const [listings, total] = await Promise.all([
    db.domainListing.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        _count: { select: { offers: true } },
      },
    }),
    db.domainListing.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* SEO heading */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold">Premium Domains for Sale</h1>
        <p className="text-lg text-muted-foreground mt-2">
          {total} domains available from verified sellers
        </p>
      </div>

      {/* Search */}
      <form className="max-w-xl mx-auto mb-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="search"
            placeholder="Search domains..."
            defaultValue={params.search}
            className="pl-10 h-12 text-lg"
          />
        </div>
      </form>

      {/* TLD filter chips */}
      <div className="flex gap-2 justify-center mb-8 flex-wrap">
        {[".com", ".ca", ".net", ".io", ".ai"].map((tld) => (
          <Link
            key={tld}
            href={`/domains-for-sale?tld=${tld}`}
            className={`px-4 py-2 rounded-full border text-sm font-medium transition-colors ${
              params.tld === tld
                ? "bg-primary text-primary-foreground"
                : "hover:bg-accent"
            }`}
          >
            {tld}
          </Link>
        ))}
        {params.tld && (
          <Link href="/domains-for-sale" className="px-4 py-2 rounded-full border text-sm hover:bg-accent">
            Clear
          </Link>
        )}
      </div>

      {/* Listings grid */}
      {listings.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg">No domains found matching your search.</p>
          <p className="text-sm mt-1">Try a different keyword or browse all domains.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((listing) => (
            <Link key={listing.id} href={`/domains-for-sale/${listing.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg break-all">{listing.name}</CardTitle>
                  <div className="flex gap-1">
                    <Badge variant="outline">{listing.tld}</Badge>
                    {listing.category && <Badge variant="secondary">{listing.category}</Badge>}
                  </div>
                </CardHeader>
                <CardContent>
                  {listing.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{listing.description}</p>
                  )}
                </CardContent>
                <CardFooter className="flex justify-between items-end">
                  <span className="text-xl font-bold text-primary">
                    {formatPrice(Number(listing.askingPrice))}
                  </span>
                  {listing._count.offers > 0 && (
                    <span className="text-xs text-muted-foreground">{listing._count.offers} offers</span>
                  )}
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/domains-for-sale?page=${p}${params.search ? `&search=${params.search}` : ""}${params.tld ? `&tld=${params.tld}` : ""}`}
              className={`px-3 py-1 rounded border text-sm ${
                p === page ? "bg-primary text-primary-foreground" : "hover:bg-accent"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}

      {/* SEO content */}
      <div className="mt-16 max-w-3xl mx-auto text-center">
        <h2 className="text-2xl font-bold mb-4">Buy Premium Domain Names</h2>
        <p className="text-muted-foreground">
          DomainFolio Marketplace connects domain investors with buyers looking for the perfect domain name.
          Browse our curated selection of .com, .ca, .net, .io, and other premium TLD domains.
          Every listing is from a verified seller with secure escrow payments through Stripe.
        </p>
      </div>
    </div>
  );
}
