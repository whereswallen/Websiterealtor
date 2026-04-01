import { Badge } from "@/components/ui/badge";

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "success" | "warning" | "outline" }> = {
  ACTIVE: { label: "Active", variant: "success" },
  LISTED: { label: "Listed", variant: "default" },
  SOLD: { label: "Sold", variant: "secondary" },
  EXPIRED: { label: "Expired", variant: "destructive" },
  PARKED: { label: "Parked", variant: "warning" },
};

export function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { label: status, variant: "outline" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
