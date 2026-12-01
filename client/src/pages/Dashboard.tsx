import { useQuery, useMutation } from "@tanstack/react-query";
import { SimpleStats } from "@/components/SimpleStats";
import { ClaimSubmissionForm } from "@/components/ClaimSubmissionForm";
import { AgentActivityTimeline } from "@/components/AgentActivityTimeline";
import { TrustCard } from "@/components/TrustCard";
import { CrisisCategories } from "@/components/CrisisCategories";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { DashboardStats as DashboardStatsType, TrustCard as TrustCardType, AgentActivityWithClaim, InsertClaim, CrisisCategory } from "@shared/schema";

export default function Dashboard() {
  const [selectedCategory, setSelectedCategory] = useState<CrisisCategory | "all">("all");
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStatsType>({
    queryKey: ["/api/stats"],
    refetchInterval: 10000,
  });

  const { data: trustCards, isLoading: cardsLoading } = useQuery<TrustCardType[]>({
    queryKey: ["/api/trust-cards", { category: selectedCategory }],
    refetchInterval: 5000,
  });

  const { data: activities, isLoading: activitiesLoading } = useQuery<AgentActivityWithClaim[]>({
    queryKey: ["/api/agent-activity"],
    refetchInterval: 5000,
  });

  const submitClaimMutation = useMutation({
    mutationFn: async (data: InsertClaim) => {
      const response = await apiRequest("POST", "/api/claims", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === "/api/trust-cards"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/agent-activity"] });
      toast({
        title: "Claim Submitted",
        description: "Your claim has been submitted for verification. AI agents are now processing it.",
      });
    },
    onError: () => {
      toast({
        title: "Submission Failed",
        description: "Failed to submit claim. Please try again.",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-2">Verification Dashboard</h1>
          <p className="text-muted-foreground">
            Real-time monitoring and verification of crisis-related claims
          </p>
        </div>

        {statsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : stats ? (
          <SimpleStats stats={stats} />
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <CrisisCategories
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
            />

            <div className="space-y-4">
              {cardsLoading ? (
                <>
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-48" />
                  ))}
                </>
              ) : trustCards && trustCards.length > 0 ? (
                trustCards.map((card) => <TrustCard key={card.claim.id} trustCard={card} />)
              ) : (
                <Card className="p-12 text-center">
                  <p className="text-muted-foreground">
                    No claims found for this category. Submit a claim below to get started.
                  </p>
                </Card>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <ClaimSubmissionForm
              onSubmit={(data) => submitClaimMutation.mutateAsync(data)}
              isPending={submitClaimMutation.isPending}
            />

            {activitiesLoading ? (
              <Skeleton className="h-96" />
            ) : activities ? (
              <AgentActivityTimeline activities={activities} />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
