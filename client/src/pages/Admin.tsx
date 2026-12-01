import { useQuery } from "@tanstack/react-query";
import { DashboardStats } from "@/components/DashboardStats";
import { AgentActivityTimeline } from "@/components/AgentActivityTimeline";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Activity, Database, Zap, Lock } from "lucide-react";
import { useState } from "react";
import type { DashboardStats as DashboardStatsType, AgentActivityWithClaim, Claim } from "@shared/schema";

const ADMIN_PASSWORD = "TBTmumbaihacks";

export default function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStatsType>({
    queryKey: ["/api/stats"],
  });

  const { data: activities, isLoading: activitiesLoading } = useQuery<AgentActivityWithClaim[]>({
    queryKey: ["/api/agent-activity"],
  });

  const { data: recentClaims, isLoading: claimsLoading } = useQuery<Claim[]>({
    queryKey: ["/api/claims/recent"],
  });

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setPasswordError("");
    } else {
      setPasswordError("Invalid password");
      setPasswordInput("");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <Card className="w-full max-w-md p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="h-8 w-8 text-primary" />
              </div>
            </div>
            <h1 className="text-3xl font-bold">Admin Access</h1>
            <p className="text-muted-foreground">
              Enter the admin password to access the dashboard
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <Input
                id="password"
                type="password"
                placeholder="Enter admin password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setPasswordError("");
                }}
                data-testid="input-admin-password"
                className={passwordError ? "border-red-500" : ""}
              />
              {passwordError && (
                <p className="text-sm text-red-500" data-testid="error-invalid-password">
                  {passwordError}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              data-testid="button-unlock-admin"
            >
              Unlock Admin Dashboard
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
            <p className="text-muted-foreground">
              Monitor system performance and agent activity
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsAuthenticated(false);
              setPasswordInput("");
            }}
            data-testid="button-logout-admin"
          >
            Logout
          </Button>
        </div>

        {statsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : stats ? (
          <DashboardStats stats={stats} claims={recentClaims} />
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Activity className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">System Status</h3>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">AI Agents</span>
                <Badge className="bg-verified text-verified-foreground">Active</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Verification Pipeline</span>
                <Badge className="bg-verified text-verified-foreground">Running</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Data Collection</span>
                <Badge className="bg-verified text-verified-foreground">Online</Badge>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-under-review/10 flex items-center justify-center">
                <Zap className="h-5 w-5 text-under-review" />
              </div>
              <h3 className="text-lg font-semibold">Processing Queue</h3>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Pending Verification</span>
                <span className="font-semibold">{recentClaims?.filter(c => c.status === "under_review").length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">In Progress</span>
                <span className="font-semibold">{activities?.filter(a => a.status === "processing").length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Completed Today</span>
                <span className="font-semibold">{stats?.verifiedToday || 0}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-verified/10 flex items-center justify-center">
                <Database className="h-5 w-5 text-verified" />
              </div>
              <h3 className="text-lg font-semibold">Data Sources</h3>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Government APIs</span>
                <Badge className="bg-verified text-verified-foreground text-xs">3</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">News Sources</span>
                <Badge className="bg-verified text-verified-foreground text-xs">5</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Fact Checkers</span>
                <Badge className="bg-verified text-verified-foreground text-xs">4</Badge>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {activitiesLoading ? (
            <Skeleton className="h-96" />
          ) : activities ? (
            <AgentActivityTimeline activities={activities} />
          ) : null}

          <Card className="p-6">
            <h3 className="text-xl font-semibold mb-6">Recent Claims</h3>
            <div className="space-y-3" data-testid="recent-claims-list">
              {claimsLoading ? (
                <>
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </>
              ) : recentClaims && recentClaims.length > 0 ? (
                recentClaims.slice(0, 10).map((claim) => (
                  <div
                    key={claim.id}
                    className="p-3 bg-muted/30 rounded-md text-sm"
                    data-testid={`recent-claim-${claim.id}`}
                  >
                    <div className="font-medium line-clamp-2 mb-1">
                      {claim.text}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge className="text-xs capitalize" variant="outline">
                        {claim.category}
                      </Badge>
                      <span>•</span>
                      <span className="capitalize">{claim.status.replace(/_/g, " ")}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No recent claims
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
