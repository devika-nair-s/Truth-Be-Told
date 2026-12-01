import time
import threading
from datetime import datetime

from storage import storage

def log(message: str):
    formatted_time = datetime.now().strftime("%I:%M:%S %p")
    print(f"{formatted_time} [seed] {message}")

def seed_initial_data():
    """Seed the database with pre-verified sample claims.

    Uses static pre-analyzed results to avoid consuming Gemini API quota.
    Real AI verification is reserved for user-submitted claims.
    """

    sample_claims = [
        {
            "text": "Earthquake measuring 7.5 magnitude hits coastal region, tsunami warning issued for nearby islands",
            "category": "disaster",
            "status": "disputed",
            "credibility_score": 45,
            "verification_summary": "Web search results show no major 7.5 earthquake with tsunami warnings matching this description in recent records. While seismic activity in coastal regions is common, the specific claim of simultaneous tsunami warnings across nearby islands requires verification from USGS or Pacific Tsunami Warning Center. Sources from NOAA and USGS show no matching event in recent data.",
            "verdict": "FALSE",
            "sources": [
                {"name": "usgs.gov", "url": "https://earthquake.usgs.gov/earthquakes/", "type": "web"},
                {"name": "tsunami.gov", "url": "https://tsunami.gov", "type": "web"},
                {"name": "noaa.gov", "url": "https://www.noaa.gov/weather", "type": "web"},
            ],
        },
        {
            "text": "New variant of virus detected in multiple countries with increased transmission rate",
            "category": "health",
            "status": "verified",
            "credibility_score": 68,
            "verification_summary": "Health authorities including WHO and CDC regularly monitor and report on new viral variants. Evidence from WHO surveillance reports confirms that novel variants with varying transmission characteristics are routinely detected globally. However, this particular claim lacks specificity — the virus type, variant name and countries are unspecified, which limits full verification. General claim is plausible based on ongoing global disease surveillance.",
            "verdict": "TRUE",
            "sources": [
                {"name": "who.int", "url": "https://www.who.int/emergencies/disease-outbreak-news", "type": "web"},
                {"name": "cdc.gov", "url": "https://www.cdc.gov/coronavirus/2019-ncov/variants/", "type": "web"},
                {"name": "ecdc.europa.eu", "url": "https://www.ecdc.europa.eu/en/covid-19/variants-concern", "type": "web"},
            ],
        },
        {
            "text": "Social media rumor claims water supply contaminated in major city centers",
            "category": "social",
            "status": "disputed",
            "credibility_score": 40,
            "verification_summary": "The claim does not name a city, water system, date, or official alert, so the available evidence cannot verify it. Water-contamination rumors can spread quickly on social media; check the relevant municipal water authority or public-health department before sharing or acting on the claim.",
            "verdict": "UNCERTAIN",
            "sources": [
                {"name": "snopes.com", "url": "https://www.snopes.com/fact-check/", "type": "web"},
                {"name": "factcheck.org", "url": "https://www.factcheck.org", "type": "web"},
                {"name": "epa.gov", "url": "https://www.epa.gov/ground-water-and-drinking-water", "type": "web"},
            ],
        },
    ]

    for claim_data in sample_claims:
        try:
            claim = storage.create_claim(
                text=claim_data["text"],
                category=claim_data["category"],
                status=claim_data["status"],
                source_count=len(claim_data["sources"]),
                credibility_score=claim_data["credibility_score"],
                is_sample=True,
            )
            claim.verified_at = datetime.now()
            storage.claims[claim.id] = claim

            # Data collection agent activity
            storage.create_agent_activity(
                agent_type="data_collection",
                action=f"Collected {len(claim_data['sources'])} sources for analysis",
                claim_id=claim.id,
                status="completed",
                metadata={"sourceCount": len(claim_data["sources"])},
            )

            # Fact verification record
            storage.create_verification(
                claim_id=claim.id,
                agent_type="data_collection",
                result={"sourcesFound": len(claim_data["sources"]), "searchQueries": 3},
                confidence=90,
                sources=claim_data["sources"],
                explanation=f"Collected {len(claim_data['sources'])} sources from web search across 3 different queries.",
            )

            storage.create_verification(
                claim_id=claim.id,
                agent_type="fact_verification",
                result={
                    "verdict": claim_data["verdict"],
                    "isValid": claim_data["verdict"] == "TRUE",
                    "credibilityScore": claim_data["credibility_score"],
                    "reasoning": claim_data["verification_summary"],
                },
                confidence=78,
                sources=claim_data["sources"],
                explanation=claim_data["verification_summary"],
            )

            storage.create_verification(
                claim_id=claim.id,
                agent_type="contextual_explanation",
                result={
                    "summary": claim_data["verification_summary"],
                    "verdict": claim_data["verdict"],
                    "explanation": claim_data["verification_summary"],
                    "publicGuidance": "Always verify claims through official sources before sharing on social media.",
                },
                confidence=78,
                sources=claim_data["sources"],
                explanation=claim_data["verification_summary"],
            )

            storage.create_agent_activity(
                agent_type="fact_verification",
                action=f"Completed analysis — Verdict: {claim_data['verdict']} (Score: {claim_data['credibility_score']}/100)",
                claim_id=claim.id,
                status="completed",
                metadata={"credibilityScore": claim_data["credibility_score"], "verdict": claim_data["verdict"]},
            )

            storage.create_agent_activity(
                agent_type="contextual_explanation",
                action="Prepared a plain-language explanation of the verification result",
                claim_id=claim.id,
                status="completed",
            )

            storage.create_agent_activity(
                agent_type="public_communication",
                action="Trust Card published and available in public portal",
                claim_id=claim.id,
                status="completed",
                metadata={"status": claim_data["status"], "score": claim_data["credibility_score"]},
            )

            log(f"Seeded: {claim_data['text'][:50]}... [{claim_data['status']}] score={claim_data['credibility_score']}")

        except Exception as e:
            log(f"Error seeding claim: {e}")

    log("✅ All seed claims loaded (AI quota reserved for user submissions)")
