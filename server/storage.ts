import type {
  Claim,
  InsertClaim,
  Verification,
  InsertVerification,
  Source,
  InsertSource,
  AgentActivity,
  InsertAgentActivity,
  TrustCard,
  DashboardStats,
  AgentActivityWithClaim,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getClaim(id: string): Promise<Claim | undefined>;
  getAllClaims(): Promise<Claim[]>;
  getClaimsByCategory(category: string): Promise<Claim[]>;
  getRecentClaims(limit?: number): Promise<Claim[]>;
  createClaim(claim: InsertClaim): Promise<Claim>;
  updateClaim(id: string, updates: Partial<Claim>): Promise<Claim | undefined>;

  getVerificationsByClaim(claimId: string): Promise<Verification[]>;
  createVerification(verification: InsertVerification): Promise<Verification>;

  getAllSources(): Promise<Source[]>;
  getSource(id: string): Promise<Source | undefined>;
  createSource(source: InsertSource): Promise<Source>;

  getAgentActivity(limit?: number): Promise<AgentActivity[]>;
  getAgentActivityWithClaims(limit?: number): Promise<AgentActivityWithClaim[]>;
  createAgentActivity(activity: InsertAgentActivity): Promise<AgentActivity>;

  getTrustCards(category?: string): Promise<TrustCard[]>;
  getDashboardStats(): Promise<DashboardStats>;
}

export class MemStorage implements IStorage {
  private claims: Map<string, Claim>;
  private verifications: Map<string, Verification>;
  private sources: Map<string, Source>;
  private agentActivities: Map<string, AgentActivity>;

  constructor() {
    this.claims = new Map();
    this.verifications = new Map();
    this.sources = new Map();
    this.agentActivities = new Map();
  }

  async getClaim(id: string): Promise<Claim | undefined> {
    return this.claims.get(id);
  }

  async getAllClaims(): Promise<Claim[]> {
    return Array.from(this.claims.values()).sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }

  async getClaimsByCategory(category: string): Promise<Claim[]> {
    return Array.from(this.claims.values())
      .filter(claim => claim.category === category)
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }

  async getRecentClaims(limit: number = 10): Promise<Claim[]> {
    const allClaims = await this.getAllClaims();
    return allClaims.slice(0, limit);
  }

  async createClaim(insertClaim: InsertClaim): Promise<Claim> {
    const id = randomUUID();
    const claim: Claim = {
      id,
      text: insertClaim.text,
      category: insertClaim.category,
      status: insertClaim.status ?? "under_review",
      credibilityScore: insertClaim.credibilityScore ?? null,
      sourceCount: insertClaim.sourceCount ?? 0,
      submittedAt: new Date(),
      verifiedAt: null,
    };
    this.claims.set(id, claim);
    return claim;
  }

  async updateClaim(id: string, updates: Partial<Claim>): Promise<Claim | undefined> {
    const claim = this.claims.get(id);
    if (!claim) return undefined;

    const updated = { ...claim, ...updates };
    this.claims.set(id, updated);
    return updated;
  }

  async getVerificationsByClaim(claimId: string): Promise<Verification[]> {
    return Array.from(this.verifications.values())
      .filter(v => v.claimId === claimId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createVerification(insertVerification: InsertVerification): Promise<Verification> {
    const id = randomUUID();
    const verification: Verification = {
      id,
      claimId: insertVerification.claimId,
      agentType: insertVerification.agentType,
      result: insertVerification.result,
      confidence: insertVerification.confidence ?? null,
      sources: insertVerification.sources ?? null,
      explanation: insertVerification.explanation ?? null,
      createdAt: new Date(),
    };
    this.verifications.set(id, verification);
    return verification;
  }

  async getAllSources(): Promise<Source[]> {
    return Array.from(this.sources.values());
  }

  async getSource(id: string): Promise<Source | undefined> {
    return this.sources.get(id);
  }

  async createSource(insertSource: InsertSource): Promise<Source> {
    const id = randomUUID();
    const source: Source = {
      id,
      name: insertSource.name,
      type: insertSource.type,
      url: insertSource.url ?? null,
      reliability: insertSource.reliability ?? 50,
      lastChecked: new Date(),
    };
    this.sources.set(id, source);
    return source;
  }

  async getAgentActivity(limit: number = 20): Promise<AgentActivity[]> {
    return Array.from(this.agentActivities.values())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  async getAgentActivityWithClaims(limit: number = 20): Promise<AgentActivityWithClaim[]> {
    const activities = await this.getAgentActivity(limit);
    return Promise.all(
      activities.map(async (activity) => {
        if (activity.claimId) {
          const claim = await this.getClaim(activity.claimId);
          return {
            ...activity,
            claimText: claim?.text,
          };
        }
        return activity;
      })
    );
  }

  async createAgentActivity(insertActivity: InsertAgentActivity): Promise<AgentActivity> {
    const id = randomUUID();
    const activity: AgentActivity = {
      id,
      agentType: insertActivity.agentType,
      action: insertActivity.action,
      claimId: insertActivity.claimId ?? null,
      status: insertActivity.status ?? "processing",
      metadata: insertActivity.metadata ?? null,
      timestamp: new Date(),
    };
    this.agentActivities.set(id, activity);
    return activity;
  }

  async getTrustCards(category?: string): Promise<TrustCard[]> {
    const claims = category
      ? await this.getClaimsByCategory(category)
      : await this.getAllClaims();

    const trustCards = await Promise.all(
      claims.map(async (claim) => {
        const verifications = await this.getVerificationsByClaim(claim.id);

        // Extract actual sources used during fact-checking from verifications
        const sourcesSet = new Map<string, Source>();
        verifications.forEach(v => {
          if (v.sources && Array.isArray(v.sources)) {
            v.sources.forEach((src: any) => {
              if (src.url && !sourcesSet.has(src.url)) {
                const source: Source = {
                  id: src.url, // Use URL as unique ID
                  name: src.name || "Web Source",
                  type: src.type || "web",
                  url: src.url,
                  reliability: 75,
                  lastChecked: new Date(),
                };
                sourcesSet.set(src.url, source);
              }
            });
          }
        });

        const sources = Array.from(sourcesSet.values()).slice(0, 5);

        const summary = verifications.find(v => v.agentType === "contextual_explanation")?.explanation
          || "Verification in progress. Our AI agents are currently analyzing this claim across multiple trusted sources.";

        return {
          claim,
          verifications,
          sources,
          summary,
        };
      })
    );

    return trustCards;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const allClaims = await this.getAllClaims();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const verifiedToday = allClaims.filter(
      c => c.verifiedAt && new Date(c.verifiedAt) >= today
    ).length;

    const activeAlerts = allClaims.filter(
      c => c.status === "false" || c.status === "disputed"
    ).length;

    const verifiedClaims = allClaims.filter(c => c.verifiedAt);
    const avgVerificationTime = verifiedClaims.length > 0
      ? Math.round(
          verifiedClaims.reduce((sum, c) => {
            const diff = new Date(c.verifiedAt!).getTime() - new Date(c.submittedAt).getTime();
            return sum + diff / 1000;
          }, 0) / verifiedClaims.length
        )
      : 0;

    return {
      totalClaims: allClaims.length,
      verifiedToday,
      activeAlerts,
      avgVerificationTime,
    };
  }
}

export const storage = new MemStorage();
