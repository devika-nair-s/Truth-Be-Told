import { Card } from "@/components/ui/card";
import { Globe, Search, ExternalLink } from "lucide-react";
import type { Source } from "@shared/schema";

interface SourceCitationGridProps {
  sources: Source[];
  claimText?: string;
}

export function SourceCitationGrid({ sources, claimText }: SourceCitationGridProps) {
  // Filter out sources without URLs and separate them
  const sourcesWithUrls = sources.filter(s => s.url && s.url.trim());
  const sourcesWithoutUrls = sources.filter(s => !s.url || !s.url.trim());

  // Render actual verified sources with URLs
  const renderActualSources = () => {
    if (sourcesWithUrls.length === 0 && sourcesWithoutUrls.length > 0) {
      return null; // Will show fallback below
    }

    return sourcesWithUrls.map((source) => {
      let displayDomain = "Unknown Source";
      try {
        const url = new URL(source.url!);
        displayDomain = url.hostname.replace("www.", "").split(".")[0];
        // Capitalize first letter
        displayDomain = displayDomain.charAt(0).toUpperCase() + displayDomain.slice(1);
      } catch {
        displayDomain = source.name || "Web Source";
      }

      return (
        <a
          key={source.id}
          href={source.url!}
          target="_blank"
          rel="noopener noreferrer"
          className="block"
          data-testid={`link-source-${source.id}`}
        >
          <Card className="p-4 hover-elevate transition-all cursor-pointer h-full">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Globe className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate" data-testid={`text-source-name-${source.id}`}>
                  {displayDomain}
                </div>
                <div className="text-xs text-muted-foreground truncate mt-1">
                  {source.url}
                </div>
                {source.reliability && (
                  <div className="text-xs text-muted-foreground mt-2">
                    Reliability: {source.reliability}%
                  </div>
                )}
              </div>
              <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-1" aria-hidden="true" />
            </div>
          </Card>
        </a>
      );
    });
  };

  // Don't render any fallback - keep empty if no sources
  const renderFallback = () => {
    return null;
  };

  return (
    <div className="space-y-3" data-testid="source-grid">
      {sourcesWithUrls.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {renderActualSources()}
          {renderFallback()}
        </div>
      )}
      {sourcesWithUrls.length === 0 && (
        <div className="text-sm text-muted-foreground italic">
          Verification in progress. Sources will appear once analysis is complete.
        </div>
      )}
    </div>
  );
}
