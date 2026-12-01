import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VerificationBadge } from "./VerificationBadge";
import { CredibilityScore } from "./CredibilityScore";
import { SourceCitationGrid } from "./SourceCitationGrid";
import { ChevronDown, ChevronUp } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useState, useEffect } from "react";
import type { TrustCard as TrustCardType } from "@shared/schema";

interface TrustCardProps {
  trustCard: TrustCardType;
}

export function TrustCard({ trustCard }: TrustCardProps) {
  const { verifications, sources, summary } = trustCard;
  const claim = trustCard.claim as typeof trustCard.claim & { isSample?: boolean };
  const [isExpanded, setIsExpanded] = useState(claim.status && claim.status !== "pending");
  const [, setTimestampUpdate] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimestampUpdate(prev => prev + 1);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card
      className="p-6 min-h-48 hover-elevate transition-all relative"
      data-testid={`card-claim-${claim.id}`}
    >
      <div className="absolute top-6 right-6">
        <VerificationBadge status={claim.status as any} />
      </div>

      <div className="pr-32 space-y-4">
        {claim.isSample && (
          <Badge variant="outline" className="border-muted-foreground/40 text-muted-foreground">
            Pre-existing sample
          </Badge>
        )}
        <h3 className="text-xl font-semibold leading-tight" data-testid="text-claim-headline">
          {claim.text}
        </h3>

        {claim.credibilityScore !== null && claim.credibilityScore !== undefined && (
          <CredibilityScore score={claim.credibilityScore} sourceCount={sources.length} />
        )}

        <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1">
            <span className="font-medium">{claim.category.toUpperCase()}</span>
          </span>
          <span>•</span>
          <span data-testid="text-timestamp">
            Submitted {formatDistanceToNow(new Date(claim.submittedAt), { addSuffix: true })}
          </span>
          {claim.verifiedAt && (
            <>
              <span>•</span>
              <span data-testid="verified-timestamp">
                Verified {formatDistanceToNow(new Date(claim.verifiedAt), { addSuffix: true })}
              </span>
            </>
          )}
        </div>

        {isExpanded && (
          <div className="space-y-4 pt-4 border-t animate-in fade-in-50 slide-in-from-top-2">
            <div>
              <h4 className="font-semibold mb-2">Verification Summary</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{summary}</p>
            </div>

            <div>
              <h4 className="font-semibold mb-3">Source Citations</h4>
              <SourceCitationGrid sources={sources} claimText={claim.text} />
            </div>

            {verifications.length > 0 && (
              <div>
                <h4 className="font-semibold mb-3">Agent Verifications</h4>
                <div className="space-y-3">
                  {verifications.map((verification) => (
                    <div
                      key={verification.id}
                      className="text-sm p-3 rounded-md bg-muted/50"
                      data-testid={`verification-${verification.agentType}`}
                    >
                      <div className="font-medium capitalize mb-2">
                        {verification.agentType.replace(/_/g, " ")}
                      </div>
                      {verification.explanation && (
                        <p className="text-muted-foreground">{verification.explanation}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <Button
          variant="ghost"
          size="sm"
          className="mt-2 gap-2"
          onClick={() => setIsExpanded(!isExpanded)}
          data-testid="button-expand-details"
        >
          {isExpanded ? (
            <>
              <ChevronUp className="h-4 w-4" />
              Show Less
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" />
              Show Full Details
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}
