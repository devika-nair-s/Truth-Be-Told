import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { verificationSystem } from "./ai-agents";
import { insertClaimSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/stats", async (_req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.get("/api/trust-cards", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const search = req.query.search as string | undefined;

      let trustCards = await storage.getTrustCards(
        category && category !== "all" ? category : undefined
      );

      if (search) {
        trustCards = trustCards.filter(card =>
          card.claim.text.toLowerCase().includes(search.toLowerCase())
        );
      }

      res.json(trustCards);
    } catch (error) {
      console.error("Error fetching trust cards:", error);
      res.status(500).json({ error: "Failed to fetch trust cards" });
    }
  });

  app.get("/api/agent-activity", async (_req, res) => {
    try {
      const activities = await storage.getAgentActivityWithClaims(20);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching agent activity:", error);
      res.status(500).json({ error: "Failed to fetch agent activity" });
    }
  });

  app.get("/api/claims/recent", async (_req, res) => {
    try {
      const claims = await storage.getRecentClaims(10);
      res.json(claims);
    } catch (error) {
      console.error("Error fetching recent claims:", error);
      res.status(500).json({ error: "Failed to fetch recent claims" });
    }
  });

  app.get("/api/news", async (_req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const news = [
        // General news (top priority)
        {
          id: "gen-1",
          title: "Technology Innovation Report Released Today",
          description: "A comprehensive report on emerging technologies has been released by leading research institutions.",
          source: "Tech Daily",
          category: "general",
          date: today,
          url: "https://example.com/tech-report"
        },
        {
          id: "gen-2",
          title: "Global Economic Trends Show Positive Growth",
          description: "International markets respond positively to the latest economic indicators and policy announcements.",
          source: "Economics Weekly",
          category: "general",
          date: today,
          url: "https://example.com/economy"
        },
        // Disaster news
        {
          id: "dis-1",
          title: "Weather Alert: Preparation Guidelines Released",
          description: "Authorities have released updated preparation guidelines for residents in potential impact zones.",
          source: "Weather Alert",
          category: "disaster",
          date: today,
          url: "https://example.com/weather"
        },
        {
          id: "dis-2",
          title: "Emergency Response Teams Complete Training",
          description: "Local emergency response teams have completed their annual training exercises to improve preparedness.",
          source: "Safety News",
          category: "disaster",
          date: today,
          url: "https://example.com/emergency"
        },
        // Health news
        {
          id: "hea-1",
          title: "Public Health Campaign Launches Nationwide",
          description: "A new public health initiative aims to improve wellness across all communities with free resources.",
          source: "Health Ministry",
          category: "health",
          date: today,
          url: "https://example.com/health-campaign"
        },
        {
          id: "hea-2",
          title: "Medical Breakthrough Announced by Researchers",
          description: "Researchers have made a significant breakthrough in treating a common medical condition.",
          source: "Medical Times",
          category: "health",
          date: today,
          url: "https://example.com/medical-breakthrough"
        },
        // Social news
        {
          id: "soc-1",
          title: "Community Initiative Receives Recognition",
          description: "A local community project has been recognized for its outstanding contributions to society.",
          source: "Social News",
          category: "social",
          date: today,
          url: "https://example.com/community"
        },
        {
          id: "soc-2",
          title: "Youth Programs Expand to New Cities",
          description: "Popular youth development programs are being expanded to reach more communities nationwide.",
          source: "Youth Today",
          category: "social",
          date: today,
          url: "https://example.com/youth"
        }
      ];
      res.json(news);
    } catch (error) {
      console.error("Error fetching news:", error);
      res.status(500).json({ error: "Failed to fetch news" });
    }
  });

  app.post("/api/claims", async (req, res) => {
    try {
      const validatedData = insertClaimSchema.parse(req.body);

      await storage.createAgentActivity({
        agentType: "data_collection",
        action: "Received new claim for verification",
        claimId: null,
        status: "processing",
        metadata: { category: validatedData.category },
      });

      const claim = await storage.createClaim(validatedData);

      await storage.createAgentActivity({
        agentType: "data_collection",
        action: "Claim submitted to verification pipeline",
        claimId: claim.id,
        status: "completed",
        metadata: { claimId: claim.id },
      });

      const sources = await storage.getAllSources();

      setImmediate(async () => {
        try {
          await storage.createAgentActivity({
            agentType: "fact_verification",
            action: "Starting multi-agent verification",
            claimId: claim.id,
            status: "processing",
            metadata: { sourceCount: sources.length },
          });

          const verificationResult = await verificationSystem.verifyClaim(claim, sources);

          // Store used sources with actual URLs from search results
          for (const usedSource of verificationResult.usedSources) {
            if (usedSource.url) {
              await storage.createSource({
                name: usedSource.name,
                type: usedSource.type || "web",
                url: usedSource.url,
                reliability: 75,
              });
            }
          }

          for (const result of verificationResult.verificationResults) {
            await storage.createVerification({
              claimId: claim.id,
              agentType: result.agentType,
              result: result.result,
              confidence: result.confidence,
              sources: result.sources,
              explanation: result.explanation,
            });

            await storage.createAgentActivity({
              agentType: result.agentType as any,
              action: `Completed ${result.agentType.replace(/_/g, " ")} analysis - Verdict: ${verificationResult.isValid ? "VALID" : "INVALID"}`,
              claimId: claim.id,
              status: "completed",
              metadata: { confidence: result.confidence, isValid: verificationResult.isValid },
            });
          }

          await storage.updateClaim(claim.id, {
            status: verificationResult.isValid ? "verified" : "false",
            credibilityScore: verificationResult.credibilityScore,
            sourceCount: sources.length,
            verifiedAt: new Date(),
          });

          await storage.createAgentActivity({
            agentType: "public_communication",
            action: "Trust Card generated and published",
            claimId: claim.id,
            status: "completed",
            metadata: {
              status: verificationResult.finalStatus,
              score: verificationResult.credibilityScore,
            },
          });

          console.log(`Verification completed for claim ${claim.id}: ${verificationResult.finalStatus}`);
        } catch (error) {
          console.error("Error during verification:", error);

          await storage.updateClaim(claim.id, {
            status: "under_review",
          });

          await storage.createAgentActivity({
            agentType: "fact_verification",
            action: "Verification failed - retrying",
            claimId: claim.id,
            status: "failed",
            metadata: { error: String(error) },
          });
        }
      });

      res.status(201).json(claim);
    } catch (error: any) {
      console.error("Error creating claim:", error);

      if (error.name === "ZodError") {
        res.status(400).json({ error: "Invalid claim data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create claim" });
      }
    }
  });

  return httpServer;
}
