import { Progress } from "@/components/ui/progress";

interface CredibilityScoreProps {
  score: number;
  sourceCount: number;
}

export function CredibilityScore({ score, sourceCount }: CredibilityScoreProps) {
  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-verified";
    if (score >= 50) return "text-disputed";
    return "text-false";
  };

  return (
    <div className="space-y-2" data-testid="credibility-score">
      <div className="flex items-baseline justify-between">
        <div>
          <span className={`text-2xl font-bold ${getScoreColor(score)}`} data-testid="score-value">
            {score}
          </span>
          <span className="text-sm text-muted-foreground ml-1">/100</span>
        </div>
        <span className="text-xs text-muted-foreground">
          Based on {sourceCount} {sourceCount === 1 ? "source" : "sources"}
        </span>
      </div>
      <Progress value={score} className="h-2" data-testid="score-progress" />
    </div>
  );
}
