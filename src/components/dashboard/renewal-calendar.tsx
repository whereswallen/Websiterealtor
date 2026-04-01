"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { differenceInDays } from "date-fns";

interface RenewalItem {
  id: string;
  name: string;
  renewalDate: string;
  renewalCost: number | null;
}

interface RenewalCalendarProps {
  renewals: RenewalItem[];
}

export function RenewalCalendar({ renewals }: RenewalCalendarProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Upcoming Renewals</CardTitle>
      </CardHeader>
      <CardContent>
        {renewals.length === 0 ? (
          <p className="text-sm text-muted-foreground">No upcoming renewals</p>
        ) : (
          <div className="space-y-3">
            {renewals.map((item) => {
              const daysUntil = differenceInDays(new Date(item.renewalDate), new Date());
              const urgency = daysUntil <= 7 ? "destructive" : daysUntil <= 30 ? "warning" : "secondary";
              return (
                <div key={item.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(item.renewalDate)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.renewalCost && (
                      <span className="text-sm text-muted-foreground">
                        {formatCurrency(item.renewalCost)}
                      </span>
                    )}
                    <Badge variant={urgency}>
                      {daysUntil <= 0 ? "Overdue" : `${daysUntil}d`}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
