import pytest
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from storage import MemStorage, Claim
import ai_agents
from ai_agents import MultiAgentVerificationSystem, _extract_json

class TestStorage:
    """Tests for the in-memory storage module."""

    def setup_method(self):
        """Set up a fresh storage instance for each test."""
        self.storage = MemStorage()

    def test_create_claim(self):
        """Test creating a new claim."""
        claim = self.storage.create_claim(
            text="Test claim text for verification",
            category="health",
            status="under_review",
        )

        assert claim.id is not None
        assert claim.text == "Test claim text for verification"
        assert claim.category == "health"
        assert claim.status == "under_review"
        assert claim.submitted_at is not None

    def test_get_claim(self):
        """Test retrieving a claim by ID."""
        created = self.storage.create_claim(
            text="Another test claim",
            category="disaster",
        )

        retrieved = self.storage.get_claim(created.id)
        assert retrieved is not None
        assert retrieved.id == created.id
        assert retrieved.text == created.text

    def test_get_claim_not_found(self):
        """Test retrieving a non-existent claim."""
        result = self.storage.get_claim("non-existent-id")
        assert result is None

    def test_update_claim(self):
        """Test updating a claim."""
        claim = self.storage.create_claim(
            text="Claim to update",
            category="social",
        )

        updated = self.storage.update_claim(
            claim.id,
            status="verified",
            credibility_score=85,
        )

        assert updated is not None
        assert updated.status == "verified"
        assert updated.credibility_score == 85

    def test_get_all_claims(self):
        """Test retrieving all claims."""
        self.storage.create_claim(text="Claim 1", category="health")
        self.storage.create_claim(text="Claim 2", category="disaster")
        self.storage.create_claim(text="Claim 3", category="social")

        claims = self.storage.get_all_claims()
        assert len(claims) == 3

    def test_get_claims_by_category(self):
        """Test filtering claims by category."""
        self.storage.create_claim(text="Health claim 1", category="health")
        self.storage.create_claim(text="Health claim 2", category="health")
        self.storage.create_claim(text="Disaster claim", category="disaster")

        health_claims = self.storage.get_claims_by_category("health")
        assert len(health_claims) == 2
        for claim in health_claims:
            assert claim.category == "health"

    def test_create_verification(self):
        """Test creating a verification record."""
        claim = self.storage.create_claim(text="Test claim", category="health")

        verification = self.storage.create_verification(
            claim_id=claim.id,
            agent_type="fact_verification",
            result={"verdict": "VALID", "isValid": True},
            confidence=85,
            explanation="Claim verified successfully",
        )

        assert verification.id is not None
        assert verification.claim_id == claim.id
        assert verification.agent_type == "fact_verification"
        assert verification.result["verdict"] == "VALID"

    def test_get_verifications_by_claim(self):
        """Test retrieving verifications for a claim."""
        claim = self.storage.create_claim(text="Test claim", category="health")

        self.storage.create_verification(
            claim_id=claim.id,
            agent_type="data_collection",
            result={"searchTerms": ["term1", "term2"]},
        )
        self.storage.create_verification(
            claim_id=claim.id,
            agent_type="fact_verification",
            result={"verdict": "VALID"},
        )

        verifications = self.storage.get_verifications_by_claim(claim.id)
        assert len(verifications) == 2

    def test_create_source(self):
        """Test creating a source."""
        source = self.storage.create_source(
            name="Test Source",
            type="web",
            url="https://example.com",
            reliability=80,
        )

        assert source.id is not None
        assert source.name == "Test Source"
        assert source.url == "https://example.com"

    def test_create_agent_activity(self):
        """Test creating agent activity."""
        claim = self.storage.create_claim(text="Test claim", category="health")

        activity = self.storage.create_agent_activity(
            agent_type="data_collection",
            action="Starting data collection",
            claim_id=claim.id,
            status="processing",
        )

        assert activity.id is not None
        assert activity.agent_type == "data_collection"
        assert activity.claim_id == claim.id

    def test_get_dashboard_stats(self):
        """Test getting dashboard statistics."""
        self.storage.create_claim(text="Claim 1", category="health")
        claim2 = self.storage.create_claim(text="Claim 2", category="disaster")
        self.storage.update_claim(claim2.id, status="false")

        stats = self.storage.get_dashboard_stats()

        assert stats["totalClaims"] == 2
        assert stats["activeAlerts"] == 1

    def test_get_trust_cards(self):
        """Test getting trust cards."""
        claim = self.storage.create_claim(text="Test claim", category="health")
        self.storage.create_verification(
            claim_id=claim.id,
            agent_type="contextual_explanation",
            result={},
            explanation="This is the summary",
        )

        trust_cards = self.storage.get_trust_cards()

        assert len(trust_cards) == 1
        assert trust_cards[0]["claim"]["id"] == claim.id
        assert trust_cards[0]["summary"] == "This is the summary"

    def test_claim_to_dict(self):
        """Test claim serialization."""
        claim = self.storage.create_claim(
            text="Test claim",
            category="health",
            credibility_score=75,
        )

        claim_dict = claim.to_dict()

        assert claim_dict["id"] == claim.id
        assert claim_dict["text"] == "Test claim"
        assert claim_dict["category"] == "health"
        assert claim_dict["credibilityScore"] == 75
        assert "submittedAt" in claim_dict


class TestVerificationPipeline:
    """Tests for the current evidence and fallback verification helpers."""

    def test_extract_json_from_plain_text(self):
        result = _extract_json('Result: {"verdict": "TRUE", "confidence": 85}')

        assert result == {"verdict": "TRUE", "confidence": 85}

    def test_extract_json_from_markdown(self):
        result = _extract_json('```json\n{"verdict": "FALSE"}\n```')

        assert result == {"verdict": "FALSE"}

    def test_extract_json_returns_none_for_invalid_text(self):
        assert _extract_json("This is not JSON") is None

    def test_collect_evidence_deduplicates_sources(self, monkeypatch):
        source = {
            "name": "Example",
            "url": "https://example.com/article",
            "title": "Example article",
            "snippet": "Evidence excerpt",
        }
        monkeypatch.setattr(
            ai_agents,
            "search_with_serpapi",
            lambda *_args, **_kwargs: {"sources": [source], "summary": "Evidence excerpt"},
        )

        evidence = ai_agents.collect_evidence("A test claim", "health")

        assert len(evidence["sources"]) == 1
        assert evidence["sources"][0]["url"] == source["url"]
        assert "Evidence excerpt" in evidence["evidence_text"]

    def test_verify_claim_falls_back_without_an_api_key(self, monkeypatch):
        monkeypatch.setattr(ai_agents, "GOOGLE_API_KEY", "")
        monkeypatch.setattr(
            ai_agents,
            "collect_evidence",
            lambda *_args, **_kwargs: {"sources": [], "snippets": [], "evidence_text": ""},
        )

        result = MultiAgentVerificationSystem().verify_claim(
            claim_text="A test claim for offline verification",
            claim_category="health",
            sources=[],
        )

        assert result["finalStatus"] == "false"
        assert result["credibilityScore"] == 20
        assert len(result["verificationResults"]) == 3


class TestAPIEndpoints:
    """Tests for Flask API endpoints."""

    def setup_method(self):
        """Set up the Flask test client."""
        os.environ["TESTING"] = "true"
        sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

        from app import app
        from storage import storage

        self.storage = storage
        self.storage.claims.clear()
        self.storage.verifications.clear()
        self.storage.sources.clear()
        self.storage.agent_activities.clear()

        app.config['TESTING'] = True
        self.client = app.test_client()

    def test_get_stats(self):
        """Test the /api/stats endpoint."""
        response = self.client.get('/api/stats')

        assert response.status_code == 200
        data = response.get_json()
        assert "totalClaims" in data
        assert "verifiedToday" in data
        assert "activeAlerts" in data

    def test_get_trust_cards_empty(self):
        """Test getting trust cards when empty."""
        response = self.client.get('/api/trust-cards')

        assert response.status_code == 200
        data = response.get_json()
        assert isinstance(data, list)

    def test_get_agent_activity(self):
        """Test the /api/agent-activity endpoint."""
        response = self.client.get('/api/agent-activity')

        assert response.status_code == 200
        data = response.get_json()
        assert isinstance(data, list)

    def test_get_news(self):
        """Test the /api/news endpoint."""
        response = self.client.get('/api/news')

        assert response.status_code == 200
        data = response.get_json()
        assert isinstance(data, list)
        assert len(data) > 0

        for item in data:
            assert "id" in item
            assert "title" in item
            assert "category" in item

    def test_create_claim_valid(self):
        """Test creating a valid claim."""
        response = self.client.post('/api/claims', json={
            "text": "This is a test claim for verification purposes",
            "category": "health",
        })

        assert response.status_code == 201
        data = response.get_json()
        assert "id" in data
        assert data["text"] == "This is a test claim for verification purposes"
        assert data["category"] == "health"

    def test_create_claim_too_short(self):
        """Test creating a claim with text too short."""
        response = self.client.post('/api/claims', json={
            "text": "Short",
            "category": "health",
        })

        assert response.status_code == 400
        data = response.get_json()
        assert "error" in data

    def test_create_claim_invalid_category(self):
        """Test creating a claim with invalid category."""
        response = self.client.post('/api/claims', json={
            "text": "This is a valid length claim",
            "category": "invalid_category",
        })

        assert response.status_code == 400

    def test_get_recent_claims(self):
        """Test the /api/claims/recent endpoint."""
        self.storage.create_claim(text="Test claim 1 for testing", category="health")
        self.storage.create_claim(text="Test claim 2 for testing", category="disaster")

        response = self.client.get('/api/claims/recent')

        assert response.status_code == 200
        data = response.get_json()
        assert isinstance(data, list)
        assert len(data) == 2

    def test_trust_cards_filter_by_category(self):
        """Test filtering trust cards by category."""
        self.storage.create_claim(text="Health claim test", category="health")
        self.storage.create_claim(text="Disaster claim test", category="disaster")

        response = self.client.get('/api/trust-cards?category=health')

        assert response.status_code == 200
        data = response.get_json()
        for card in data:
            assert card["claim"]["category"] == "health"

    def test_trust_cards_search(self):
        """Test searching trust cards."""
        self.storage.create_claim(text="Earthquake hits region", category="disaster")
        self.storage.create_claim(text="New health policy announced", category="health")

        response = self.client.get('/api/trust-cards?search=earthquake')

        assert response.status_code == 200
        data = response.get_json()
        assert len(data) == 1
        assert "earthquake" in data[0]["claim"]["text"].lower()


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
