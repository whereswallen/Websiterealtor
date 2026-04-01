"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Globe,
  DollarSign,
  Search,
  Bell,
  Settings,
  BookmarkCheck,
  MapPin,
  Target,
  Mail,
  ListChecks,
  CreditCard,
  ShoppingCart,
  Tag,
  Handshake,
  Receipt,
  BarChart3,
  FileSpreadsheet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

const mainNav = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Domains", href: "/domains", icon: Globe },
  { name: "Finances", href: "/finances", icon: DollarSign },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Import/Export", href: "/import", icon: FileSpreadsheet },
];

const aiTools = [
  { name: "CA Valuation", href: "/valuation-ca", icon: MapPin },
  { name: "Keyword Scoring", href: "/keyword-analysis", icon: Target },
  { name: "Buyer Outreach", href: "/outreach", icon: Mail },
  { name: "TBR Intelligence", href: "/tbr", icon: ListChecks },
];

const marketplaceNav = [
  { name: "Browse Listings", href: "/marketplace", icon: ShoppingCart },
  { name: "Sell a Domain", href: "/marketplace/sell", icon: Tag },
  { name: "My Offers", href: "/marketplace/my-offers", icon: Handshake },
  { name: "Purchase History", href: "/purchase/history", icon: Receipt },
];

const discoveryNav = [
  { name: "Discover", href: "/discover", icon: Search },
  { name: "Watchlist", href: "/discover/watchlist", icon: BookmarkCheck },
  { name: "Alerts", href: "/alerts", icon: Bell },
];

const bottomNav = [
  { name: "Pricing", href: "/pricing", icon: CreditCard },
  { name: "Settings", href: "/settings", icon: Settings },
];

function NavSection({ items, label }: { items: typeof mainNav; label?: string }) {
  const pathname = usePathname();
  return (
    <div>
      {label && (
        <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
          {label}
        </p>
      )}
      <ul role="list" className="flex flex-col gap-y-1">
        {items.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <li key={item.name}>
              <Link
                href={item.href}
                className={cn(
                  "group flex gap-x-3 rounded-md p-2 text-sm font-medium leading-6 transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AppSidebar() {
  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col">
      <div className="flex grow flex-col gap-y-4 overflow-y-auto border-r bg-card px-6 pb-4">
        <div className="flex h-16 shrink-0 items-center">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Globe className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold">DomainFolio</span>
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-y-4">
          <NavSection items={mainNav} />
          <Separator />
          <NavSection items={aiTools} label="AI Tools" />
          <Separator />
          <NavSection items={marketplaceNav} label="Marketplace" />
          <Separator />
          <NavSection items={discoveryNav} label="Discovery" />
          <div className="mt-auto">
            <Separator className="mb-4" />
            <NavSection items={bottomNav} />
          </div>
        </nav>
      </div>
    </aside>
  );
}
