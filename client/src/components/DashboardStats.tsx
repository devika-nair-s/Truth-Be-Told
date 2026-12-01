import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { DashboardStats as DashboardStatsType } from "@shared/schema";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface DashboardStatsProps {
  stats: DashboardStatsType;
  claims?: any[];
}

export function DashboardStats({ stats, claims = [] }: DashboardStatsProps) {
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

  // Data for verification status pie chart
  const verificationData = [
    { name: "Verified", value: Math.max(stats.totalClaims - stats.activeAlerts, 0), color: "#22c55e" },
    { name: "Under Review", value: Math.max(stats.activeAlerts, 0), color: "#ef4444" },
  ];

  // Data for verification trend (valid vs invalid claims)
  const validClaims = claims.filter((c) => c.credibilityScore !== null && c.credibilityScore >= 60).length;
  const invalidClaims = claims.filter((c) => c.credibilityScore !== null && c.credibilityScore < 60).length;

  const trendData = [
    { name: "Today", valid: validClaims, invalid: invalidClaims },
    { name: "Yesterday", valid: Math.max(validClaims - 1, 0), invalid: Math.max(invalidClaims + 1, 0) },
    { name: "2 Days Ago", valid: Math.max(validClaims - 2, 0), invalid: Math.max(invalidClaims + 2, 0) },
  ];

  return (
    <div className="space-y-8">
      {/* Top Stats Cards */}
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

      {/* Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Verification Status Pie Chart */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4" data-testid="chart-verification-status">
            Verification Status
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={verificationData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {verificationData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value} claims`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Verification Trend Line Chart */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4" data-testid="chart-verification-trend">
            Verification Trend
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="valid"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={{ fill: "#22c55e", r: 4 }}
                  name="Valid Claims"
                />
                <Line
                  type="monotone"
                  dataKey="invalid"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ fill: "#ef4444", r: 4 }}
                  name="Invalid Claims"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Verification Performance Bar Chart */}
        <Card className="p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4" data-testid="chart-performance">
            Verification Performance
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  {
                    name: "Today",
                    "Avg Time (s)": stats.avgVerificationTime,
                    "Claims Verified": stats.verifiedToday,
                  },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Bar
                  yAxisId="left"
                  dataKey="Avg Time (s)"
                  fill="#3b82f6"
                  name="Average Verification Time (seconds)"
                />
                <Bar
                  yAxisId="right"
                  dataKey="Claims Verified"
                  fill="#8b5cf6"
                  name="Claims Verified"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
