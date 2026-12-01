import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Database, FileText, Send } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { AgentActivityWithClaim } from "@shared/schema";

interface AgentActivityTimelineProps {
  activities: AgentActivityWithClaim[];
}

const verificationStages = [
  {
    agentType: "data_collection",
    label: "Evidence search",
    completedMessage: "Evidence search complete",
    processingMessage: "Searching for relevant sources…",
  },
  {
    agentType: "fact_verification",
    label: "Claim assessment",
    completedMessage: "Claim assessment complete",
    processingMessage: "Assessing the available evidence…",
  },
  {
    agentType: "contextual_explanation",
    label: "Explanation",
    completedMessage: "Explanation prepared",
    processingMessage: "Preparing a clear explanation…",
  },
  {
    agentType: "public_communication",
    label: "Result published",
    completedMessage: "Verification result published",
    processingMessage: "Publishing the verification result…",
  },
] as const;

export function AgentActivityTimeline({ activities }: AgentActivityTimelineProps) {
  const getAgentIcon = (agentType: string) => {
    switch (agentType) {
      case "data_collection":
        return Database;
      case "fact_verification":
        return CheckCircle2;
      case "contextual_explanation":
        return FileText;
      case "public_communication":
        return Send;
      default:
        return Database;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-verified text-verified-foreground";
      case "processing":
        return "bg-under-review text-under-review-foreground";
      case "failed":
        return "bg-false text-false-foreground";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const latestClaimActivity = activities.find((activity) => activity.claimId);
  const latestClaimId = latestClaimActivity?.claimId;
  const latestClaimActivities = latestClaimId
    ? activities.filter((activity) => activity.claimId === latestClaimId)
    : [];

  const latestActivityByStage = new Map<string, AgentActivityWithClaim>();
  for (const activity of latestClaimActivities) {
    if (!latestActivityByStage.has(activity.agentType)) {
      latestActivityByStage.set(activity.agentType, activity);
    }
  }

  const claimText = latestClaimActivity?.claimText;

  return (
    <Card className="p-6">
      <h3 className="text-xl font-semibold">Verification progress</h3>
      {claimText && (
        <p className="text-sm text-muted-foreground mt-1 mb-6 line-clamp-2">
          {claimText}
        </p>
      )}
      <div className="space-y-4" data-testid="agent-activity-timeline">
        {latestClaimActivities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Submit a claim to see its verification progress.
          </div>
        ) : (
          verificationStages.map((stage, index) => {
            const activity = latestActivityByStage.get(stage.agentType);
            const Icon = getAgentIcon(stage.agentType);
            const isCompleted = activity?.status === "completed";
            const isFailed = activity?.status === "failed";
            const isProcessing = activity?.status === "processing";
            const StageStatusIcon = isCompleted ? CheckCircle2 : Circle;
            const message = isCompleted
              ? stage.completedMessage
              : isFailed
                ? "This step needs attention"
                : isProcessing
                  ? stage.processingMessage
                  : "Waiting to begin";

            return (
              <div
                key={stage.agentType}
                className="flex gap-4 relative"
                data-testid={`activity-stage-${stage.agentType}`}
              >
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isCompleted ? "bg-verified/10" : isFailed ? "bg-false/10" : "bg-primary/10"
                  }`}>
                    {isCompleted || isFailed ? (
                      <StageStatusIcon className={`h-5 w-5 ${isCompleted ? "text-verified" : "text-false"}`} aria-hidden="true" />
                    ) : (
                      <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                    )}
                  </div>
                  {index !== verificationStages.length - 1 && (
                    <div className="w-px h-full bg-border mt-2" />
                  )}
                </div>

                <div className="flex-1 pb-4">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div>
                      <div className="font-medium">
                        {stage.label}
                      </div>
                      <div className="text-sm text-muted-foreground mt-0.5">
                        {message}
                      </div>
                    </div>
                    {activity && (
                      <Badge
                        className={`${getStatusColor(activity.status)} font-medium text-xs`}
                        data-testid={`badge-status-${stage.agentType}`}
                      >
                        {activity.status}
                      </Badge>
                    )}
                  </div>
                  {activity && (
                    <div className="text-xs text-muted-foreground mt-2">
                      {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
