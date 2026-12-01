import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertTriangle, XCircle, Clock } from "lucide-react";
import type { VerificationStatus } from "@shared/schema";

interface VerificationBadgeProps {
  status: VerificationStatus;
  size?: "sm" | "default" | "lg";
}

export function VerificationBadge({ status, size = "default" }: VerificationBadgeProps) {
  const config = {
    verified: {
      icon: CheckCircle2,
      label: "VERIFIED",
      className: "bg-verified text-verified-foreground font-bold uppercase tracking-wide",
    },
    disputed: {
      icon: AlertTriangle,
      label: "DISPUTED",
      className: "bg-disputed text-disputed-foreground font-bold uppercase tracking-wide",
    },
    false: {
      icon: XCircle,
      label: "FALSE",
      className: "bg-false text-false-foreground font-bold uppercase tracking-wide",
    },
    under_review: {
      icon: Clock,
      label: "UNDER REVIEW",
      className: "bg-under-review text-under-review-foreground font-bold uppercase tracking-wide",
    },
  };

  const { icon: Icon, label, className } = config[status];
  const iconSize = size === "sm" ? "h-3 w-3" : size === "lg" ? "h-5 w-5" : "h-4 w-4";

  return (
    <Badge
      className={`${className} ${size === "sm" ? "text-xs" : size === "lg" ? "text-sm" : "text-xs"} gap-1 px-2 py-1`}
      data-testid={`badge-status-${status}`}
    >
      <Icon className={iconSize} aria-hidden="true" />
      <span className="sr-only">Status: </span>
      {label}
    </Badge>
  );
}
