import pytest
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class TestCrewAIAgentsIntegration:
    """Integration tests for CrewAI agents that require API key."""

    @pytest.fixture(autouse=True)
    def check_api_key(self):
        """Skip tests if no API key is available."""
        if not os.environ.get("GOOGLE_API_KEY"):
            pytest.skip("Google API key not available for integration tests")

    def test_data_collection_agent(self):
        """Test that data collection agent generates search terms."""
        from ai_agents import MultiAgentVerificationSystem

        system = MultiAgentVerificationSystem()
        result = system.verify_claim(
            claim_text="Earthquake measuring 7.5 hits coastal region",
            claim_category="disaster",
            sources=[],
        )

        assert result is not None
        assert "verificationResults" in result

        data_collection_result = next(
            (r for r in result["verificationResults"] if r["agentType"] == "data_collection"),
            None
        )
        assert data_collection_result is not None
        assert "searchTerms" in data_collection_result["result"]

    def test_fact_verification_agent(self):
        """Test that fact verification agent provides verdict."""
        from ai_agents import MultiAgentVerificationSystem

        system = MultiAgentVerificationSystem()
        result = system.verify_claim(
            claim_text="Water is composed of hydrogen and oxygen molecules",
            claim_category="health",
            sources=[],
        )

        assert result is not None

        fact_verification_result = next(
            (r for r in result["verificationResults"] if r["agentType"] == "fact_verification"),
            None
        )
        assert fact_verification_result is not None
        assert "verdict" in fact_verification_result["result"]
        assert fact_verification_result["result"]["verdict"] in ["VALID", "INVALID"]

    def test_contextual_explanation_agent(self):
        """Test that contextual explanation agent provides summary."""
        from ai_agents import MultiAgentVerificationSystem

        system = MultiAgentVerificationSystem()
        result = system.verify_claim(
            claim_text="Regular exercise improves cardiovascular health",
            claim_category="health",
            sources=[],
        )

        assert result is not None

        explanation_result = next(
            (r for r in result["verificationResults"] if r["agentType"] == "contextual_explanation"),
            None
        )
        assert explanation_result is not None
        assert explanation_result.get("explanation") is not None

    def test_full_verification_pipeline(self):
        """Test the complete verification pipeline."""
        from ai_agents import MultiAgentVerificationSystem

        system = MultiAgentVerificationSystem()
        result = system.verify_claim(
            claim_text="The Earth orbits around the Sun",
            claim_category="social",
            sources=[],
        )

        assert "verificationResults" in result
        assert len(result["verificationResults"]) == 3

        assert "finalStatus" in result
        assert result["finalStatus"] in ["verified", "false"]

        assert "credibilityScore" in result
        assert 0 <= result["credibilityScore"] <= 100

        assert "isValid" in result
        assert isinstance(result["isValid"], bool)

        assert "usedSources" in result
        assert isinstance(result["usedSources"], list)

    def test_false_claim_detection(self):
        """Test that obviously false claims are detected."""
        from ai_agents import MultiAgentVerificationSystem

        system = MultiAgentVerificationSystem()
        result = system.verify_claim(
            claim_text="The moon is made entirely of cheese and was discovered in 2020",
            claim_category="social",
            sources=[],
        )

        assert result is not None
        assert result["finalStatus"] == "false"
        assert result["isValid"] == False
        assert result["credibilityScore"] <= 35

    def test_true_claim_detection(self):
        """Test that obviously true claims are verified."""
        from ai_agents import MultiAgentVerificationSystem

        system = MultiAgentVerificationSystem()
        result = system.verify_claim(
            claim_text="Paris is the capital city of France",
            claim_category="social",
            sources=[],
        )

        assert result is not None
        assert result["finalStatus"] == "verified"
        assert result["isValid"] == True
        assert result["credibilityScore"] >= 60


class TestEndToEndVerification:
    """End-to-end tests for the complete application flow."""

    @pytest.fixture(autouse=True)
    def check_api_key(self):
        """Skip tests if no API key is available."""
        if not os.environ.get("GOOGLE_API_KEY"):
            pytest.skip("Google API key not available for integration tests")

    def test_claim_submission_and_verification(self):
        """Test submitting a claim and verifying it gets processed."""
        from storage import MemStorage
        from ai_agents import MultiAgentVerificationSystem
        from datetime import datetime

        storage = MemStorage()
        system = MultiAgentVerificationSystem()

        claim = storage.create_claim(
            text="COVID-19 vaccines have been approved by major health organizations worldwide",
            category="health",
        )

        storage.create_agent_activity(
            agent_type="data_collection",
            action="Claim submitted for verification",
            claim_id=claim.id,
            status="completed",
        )

        result = system.verify_claim(
            claim_text=claim.text,
            claim_category=claim.category,
            sources=[],
        )

        for verification_result in result["verificationResults"]:
            storage.create_verification(
                claim_id=claim.id,
                agent_type=verification_result["agentType"],
                result=verification_result["result"],
                confidence=verification_result.get("confidence"),
                sources=verification_result.get("sources"),
                explanation=verification_result.get("explanation"),
            )

        storage.update_claim(
            claim.id,
            status=result["finalStatus"],
            credibility_score=result["credibilityScore"],
            verified_at=datetime.now(),
        )

        updated_claim = storage.get_claim(claim.id)
        assert updated_claim is not None
        assert updated_claim.status in ["verified", "false"]
        assert updated_claim.credibility_score is not None
        assert updated_claim.verified_at is not None

        verifications = storage.get_verifications_by_claim(claim.id)
        assert len(verifications) == 3

        trust_cards = storage.get_trust_cards()
        assert len(trust_cards) == 1
        assert trust_cards[0]["claim"]["id"] == claim.id


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
