import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { DashboardStats as DashboardStatsType } from "@shared/schema";

interface SimpleStatsProps {
  stats: DashboardStatsType;
}

export function SimpleStats({ stats }: SimpleStatsProps) {
  const statItems = [
    {
      label: "Total Claims Monitored",
      value: stats.totalClaims,
      trend: null,
      testId: "stat-total-claims",
    },
    {
      label: "Claims Verified Today",
      value: stats.verifiedToday,
      trend: stats.verifiedToday > 0 ? "up" : null,
      testId: "stat-verified-today",
    },
    {
      label: "Active Alerts",
      value: stats.activeAlerts,
      trend: stats.activeAlerts > 0 ? "up" : null,
      testId: "stat-active-alerts",
    },
    {
      label: "Avg Verification Time",
      value: `${stats.avgVerificationTime}s`,
      trend: stats.avgVerificationTime < 30 ? "down" : null,
      testId: "stat-avg-time",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {statItems.map((item) => (
        <Card
          key={item.label}
          className="p-6 space-y-2"
          data-testid={item.testId}
        >
          <div className="text-sm font-medium text-muted-foreground">
            {item.label}
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-4xl font-bold" data-testid={`${item.testId}-value`}>
              {item.value}
            </div>
            {item.trend && (
              <div className={item.trend === "up" ? "text-verified" : "text-false"}>
                {item.trend === "up" ? (
                  <TrendingUp className="h-5 w-5" aria-label="Trending up" />
                ) : (
                  <TrendingDown className="h-5 w-5" aria-label="Trending down" />
                )}
              </div>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
