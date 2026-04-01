"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Activity {
  id: string;
  type: string;
  description: string;
  amount?: number;
  date: string;
}

interface RecentActivityProps {
  activities: Activity[];
}

const typeBadgeVariant: Record<string, "default" | "secondary" | "destructive" | "success" | "warning"> = {
  PURCHASE: "default",
  SALE: "success",
  RENEWAL: "warning",
  REGISTRATION: "secondary",
};

export function RecentActivity({ activities }: RecentActivityProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent activity</p>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge variant={typeBadgeVariant[activity.type] || "secondary"}>
                    {activity.type}
                  </Badge>
                  <div>
                    <p className="text-sm font-medium">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(activity.date)}</p>
                  </div>
                </div>
                {activity.amount !== undefined && (
                  <span className="text-sm font-medium">
                    {activity.type === "SALE" ? "+" : "-"}{formatCurrency(activity.amount)}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
