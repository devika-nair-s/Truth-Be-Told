import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Verification status enum
export const verificationStatuses = ["verified", "disputed", "false", "under_review"] as const;
export type VerificationStatus = typeof verificationStatuses[number];

// Crisis category enum
export const crisisCategories = ["disaster", "health", "social"] as const;
export type CrisisCategory = typeof crisisCategories[number];

// Agent type enum
export const agentTypes = ["data_collection", "fact_verification", "contextual_explanation", "public_communication"] as const;
export type AgentType = typeof agentTypes[number];

// Claims table
export const claims = pgTable("claims", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  text: text("text").notNull(),
  category: text("category").notNull(),
  status: text("status").notNull().default("under_review"),
  credibilityScore: integer("credibility_score"),
  sourceCount: integer("source_count").default(0),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
  verifiedAt: timestamp("verified_at"),
});

// Verifications table (stores AI agent verification results)
export const verifications = pgTable("verifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  claimId: varchar("claim_id").notNull().references(() => claims.id),
  agentType: text("agent_type").notNull(),
  result: jsonb("result").notNull(),
  confidence: integer("confidence"),
  sources: jsonb("sources"),
  explanation: text("explanation"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Sources table (tracks verification sources)
export const sources = pgTable("sources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(),
  url: text("url"),
  reliability: integer("reliability").default(50),
  lastChecked: timestamp("last_checked"),
});

// Agent activity log
export const agentActivity = pgTable("agent_activity", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  agentType: text("agent_type").notNull(),
  action: text("action").notNull(),
  claimId: varchar("claim_id"),
  status: text("status").notNull(),
  metadata: jsonb("metadata"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

// Insert schemas
export const insertClaimSchema = createInsertSchema(claims).omit({
  id: true,
  submittedAt: true,
  verifiedAt: true,
}).extend({
  text: z.string().min(10, "Claim must be at least 10 characters"),
  category: z.enum(crisisCategories),
});

export const insertVerificationSchema = createInsertSchema(verifications).omit({
  id: true,
  createdAt: true,
});

export const insertSourceSchema = createInsertSchema(sources).omit({
  id: true,
  lastChecked: true,
});

export const insertAgentActivitySchema = createInsertSchema(agentActivity).omit({
  id: true,
  timestamp: true,
});

// Types
export type InsertClaim = z.infer<typeof insertClaimSchema>;
export type Claim = typeof claims.$inferSelect;

export type InsertVerification = z.infer<typeof insertVerificationSchema>;
export type Verification = typeof verifications.$inferSelect;

export type InsertSource = z.infer<typeof insertSourceSchema>;
export type Source = typeof sources.$inferSelect;

export type InsertAgentActivity = z.infer<typeof insertAgentActivitySchema>;
export type AgentActivity = typeof agentActivity.$inferSelect;

// Additional types for frontend
export interface TrustCard {
  claim: Claim;
  verifications: Verification[];
  sources: Source[];
  summary: string;
}

export interface DashboardStats {
  totalClaims: number;
  verifiedToday: number;
  activeAlerts: number;
  avgVerificationTime: number;
}

export interface AgentActivityWithClaim extends AgentActivity {
  claimText?: string;
}
