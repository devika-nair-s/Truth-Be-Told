import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Shield, Zap, Globe, CheckCircle2 } from "lucide-react";

export default function Home() {
  return (
    <div className="relative min-h-screen">
      {/* Fixed Spline Background */}
      <div className="fixed inset-0 w-full h-screen -z-10 overflow-hidden">
        <iframe
          src='https://my.spline.design/100followers-1qOvJJx8VFCjc7NiDEn4iESj/'
          frameBorder='0'
          width='100%'
          height='100%'
          style={{ border: 'none', display: 'block' }}
        />
      </div>

      {/* Hero Section */}
      <div className="relative h-screen flex items-center justify-center">
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="max-w-4xl mx-auto px-6 text-center text-white z-10">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              TruthBeTold
            </h1>
            <p className="text-lg md:text-xl mb-8 text-white/90 max-w-2xl mx-auto">
              Real-time crisis response system that verifies claims, cross-checks sources, and delivers trusted information when you need it most.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Link href="/dashboard">
                <Button
                  size="lg"
                  className="text-base px-8 backdrop-blur-sm bg-white/20 border border-white/30 text-white hover:bg-white/30"
                  data-testid="button-dashboard"
                >
                  View Dashboard
                </Button>
              </Link>
              <Link href="/portal">
                <Button
                  size="lg"
                  variant="outline"
                  className="text-base px-8 backdrop-blur-sm bg-white/10 border border-white/30 text-white hover:bg-white/20"
                  data-testid="button-portal"
                >
                  Public Portal
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Content Sections */}
      <div className="relative z-20 bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-verified/10 rounded-full flex items-center justify-center mx-auto">
                <Shield className="h-8 w-8 text-verified" />
              </div>
              <h3 className="font-semibold text-lg">Multi-Source Verification</h3>
              <p className="text-sm text-muted-foreground">
                Cross-check claims against government bulletins, news APIs, and trusted fact-checkers
              </p>
            </div>

            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-under-review/10 rounded-full flex items-center justify-center mx-auto">
                <Zap className="h-8 w-8 text-under-review" />
              </div>
              <h3 className="font-semibold text-lg">Real-Time Response</h3>
              <p className="text-sm text-muted-foreground">
                AI agents process and verify claims in seconds during critical situations
              </p>
            </div>

            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Globe className="h-8 w-8 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Crisis-Optimized</h3>
              <p className="text-sm text-muted-foreground">
                Purpose-built for disasters, pandemics, and social emergencies
              </p>
            </div>

            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-verified/10 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-8 w-8 text-verified" />
              </div>
              <h3 className="font-semibold text-lg">Transparent Process</h3>
              <p className="text-sm text-muted-foreground">
                See exactly how each claim was verified with full source citations
              </p>
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-md p-8 md:p-12">
            <h2 className="text-3xl font-bold mb-6 text-center">How TruthBeTold Works</h2>
            <div className="space-y-6 max-w-3xl mx-auto">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  1
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Claim Monitoring</h4>
                  <p className="text-sm text-muted-foreground">
                    Data Collection Agents continuously monitor social media platforms, news feeds, and official bulletins for emerging claims
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  2
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Multi-Agent Verification</h4>
                  <p className="text-sm text-muted-foreground">
                    Fact Verification Agents cross-reference claims against multiple trusted sources using advanced AI models
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  3
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Contextual Analysis</h4>
                  <p className="text-sm text-muted-foreground">
                    Contextual Explanation Agents generate clear summaries that help you understand the verification results
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                  4
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Trust Cards Delivered</h4>
                  <p className="text-sm text-muted-foreground">
                    Receive easy-to-understand Trust Cards with credibility scores, source citations, and verification status
                  </p>
                </div>
              </div>
            </div>

            <div className="text-center mt-8">
              <Link href="/dashboard">
                <Button size="lg" data-testid="button-get-started">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
