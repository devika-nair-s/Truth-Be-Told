import { Badge } from "@/components/ui/badge";
import { Activity } from "lucide-react";

export function RealTimeIndicator() {
  return (
    <Badge variant="outline" className="gap-1.5 border-verified/30 text-verified">
      <Activity className="h-3 w-3 animate-pulse" aria-hidden="true" />
      <span className="text-xs font-medium">LIVE</span>
    </Badge>
  );
}
