import { storage } from "./storage";
import { verificationSystem } from "./ai-agents";

export async function seedInitialData() {
  const sources = await storage.getAllSources();

  const sampleClaims = [
    {
      text: "Earthquake measuring 7.5 magnitude hits coastal region, tsunami warning issued for nearby islands",
      category: "disaster" as const,
      status: "under_review" as const,
      sourceCount: 0,
    },
    {
      text: "New variant of virus detected in multiple countries with increased transmission rate",
      category: "health" as const,
      status: "under_review" as const,
      sourceCount: 0,
    },
    {
      text: "Social media rumor claims water supply contaminated in major city centers",
      category: "social" as const,
      status: "under_review" as const,
      sourceCount: 0,
    },
  ];

  for (const claimData of sampleClaims) {
    const claim = await storage.createClaim(claimData);

    await storage.createAgentActivity({
      agentType: "data_collection",
      action: "Claim submitted for verification",
      claimId: claim.id,
      status: "completed",
      metadata: { category: claim.category },
    });

    setTimeout(async () => {
      try {
        const verificationResult = await verificationSystem.verifyClaim(claim, sources);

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
            action: `Completed ${result.agentType.replace(/_/g, " ")}`,
            claimId: claim.id,
            status: "completed",
            metadata: { confidence: result.confidence },
          });
        }

        await storage.updateClaim(claim.id, {
          status: verificationResult.finalStatus,
          credibilityScore: verificationResult.credibilityScore,
          sourceCount: sources.length,
          verifiedAt: new Date(),
        });

        await storage.createAgentActivity({
          agentType: "public_communication",
          action: "Trust Card published",
          claimId: claim.id,
          status: "completed",
          metadata: {
            status: verificationResult.finalStatus,
            score: verificationResult.credibilityScore,
          },
        });

        console.log(`Seeded and verified claim: ${claim.text.substring(0, 50)}...`);
      } catch (error) {
        console.error("Error seeding claim:", error);
      }
    }, Math.random() * 3000);
  }
}
