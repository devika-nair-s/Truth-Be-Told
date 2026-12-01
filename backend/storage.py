from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional, List, Dict, Any
from uuid import uuid4

VERIFICATION_STATUSES = ["verified", "disputed", "false", "under_review"]
CRISIS_CATEGORIES = ["disaster", "health", "social"]
AGENT_TYPES = ["data_collection", "fact_verification", "contextual_explanation", "public_communication"]

@dataclass
class Claim:
    id: str
    text: str
    category: str
    status: str = "under_review"
    credibility_score: Optional[int] = None
    source_count: int = 0
    is_sample: bool = False
    submitted_at: datetime = field(default_factory=datetime.now)
    verified_at: Optional[datetime] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "text": self.text,
            "category": self.category,
            "status": self.status,
            "credibilityScore": self.credibility_score,
            "sourceCount": self.source_count,
            "isSample": self.is_sample,
            "submittedAt": self.submitted_at.isoformat(),
            "verifiedAt": self.verified_at.isoformat() if self.verified_at else None,
        }

@dataclass
class Verification:
    id: str
    claim_id: str
    agent_type: str
    result: Dict[str, Any]
    confidence: Optional[int] = None
    sources: Optional[List[Dict[str, Any]]] = None
    explanation: Optional[str] = None
    created_at: datetime = field(default_factory=datetime.now)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "claimId": self.claim_id,
            "agentType": self.agent_type,
            "result": self.result,
            "confidence": self.confidence,
            "sources": self.sources,
            "explanation": self.explanation,
            "createdAt": self.created_at.isoformat(),
        }

@dataclass
class Source:
    id: str
    name: str
    type: str
    url: Optional[str] = None
    reliability: int = 50
    last_checked: Optional[datetime] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "type": self.type,
            "url": self.url,
            "reliability": self.reliability,
            "lastChecked": self.last_checked.isoformat() if self.last_checked else None,
        }

@dataclass
class AgentActivity:
    id: str
    agent_type: str
    action: str
    claim_id: Optional[str] = None
    status: str = "processing"
    metadata: Optional[Dict[str, Any]] = None
    timestamp: datetime = field(default_factory=datetime.now)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "agentType": self.agent_type,
            "action": self.action,
            "claimId": self.claim_id,
            "status": self.status,
            "metadata": self.metadata,
            "timestamp": self.timestamp.isoformat(),
        }

class MemStorage:
    def __init__(self):
        self.claims: Dict[str, Claim] = {}
        self.verifications: Dict[str, Verification] = {}
        self.sources: Dict[str, Source] = {}
        self.agent_activities: Dict[str, AgentActivity] = {}

    def get_claim(self, id: str) -> Optional[Claim]:
        return self.claims.get(id)

    def get_all_claims(self) -> List[Claim]:
        claims = list(self.claims.values())
        return sorted(claims, key=lambda c: c.submitted_at, reverse=True)

    def get_claims_by_category(self, category: str) -> List[Claim]:
        claims = [c for c in self.claims.values() if c.category == category]
        return sorted(claims, key=lambda c: c.submitted_at, reverse=True)

    def get_recent_claims(self, limit: int = 10) -> List[Claim]:
        return self.get_all_claims()[:limit]

    def create_claim(self, text: str, category: str, status: str = "under_review",
                     source_count: int = 0, credibility_score: Optional[int] = None,
                     is_sample: bool = False) -> Claim:
        id = str(uuid4())
        claim = Claim(
            id=id,
            text=text,
            category=category,
            status=status,
            source_count=source_count,
            credibility_score=credibility_score,
            is_sample=is_sample,
            submitted_at=datetime.now(),
            verified_at=None,
        )
        self.claims[id] = claim
        return claim

    def update_claim(self, id: str, **updates) -> Optional[Claim]:
        claim = self.claims.get(id)
        if not claim:
            return None

        for key, value in updates.items():
            if hasattr(claim, key):
                setattr(claim, key, value)

        return claim

    def get_verifications_by_claim(self, claim_id: str) -> List[Verification]:
        verifications = [v for v in self.verifications.values() if v.claim_id == claim_id]
        return sorted(verifications, key=lambda v: v.created_at, reverse=True)

    def create_verification(self, claim_id: str, agent_type: str, result: Dict[str, Any],
                           confidence: Optional[int] = None, sources: Optional[List[Dict[str, Any]]] = None,
                           explanation: Optional[str] = None) -> Verification:
        id = str(uuid4())
        verification = Verification(
            id=id,
            claim_id=claim_id,
            agent_type=agent_type,
            result=result,
            confidence=confidence,
            sources=sources,
            explanation=explanation,
            created_at=datetime.now(),
        )
        self.verifications[id] = verification
        return verification

    def get_all_sources(self) -> List[Source]:
        return list(self.sources.values())

    def get_source(self, id: str) -> Optional[Source]:
        return self.sources.get(id)

    def create_source(self, name: str, type: str, url: Optional[str] = None,
                     reliability: int = 75) -> Source:
        id = str(uuid4())
        source = Source(
            id=id,
            name=name,
            type=type,
            url=url,
            reliability=reliability,
            last_checked=datetime.now(),
        )
        self.sources[id] = source
        return source

    def get_agent_activity(self, limit: int = 20) -> List[AgentActivity]:
        activities = list(self.agent_activities.values())
        sorted_activities = sorted(activities, key=lambda a: a.timestamp, reverse=True)
        return sorted_activities[:limit]

    def get_agent_activity_with_claims(self, limit: int = 20) -> List[Dict[str, Any]]:
        activities = self.get_agent_activity(limit)
        result = []
        for activity in activities:
            activity_dict = activity.to_dict()
            if activity.claim_id:
                claim = self.get_claim(activity.claim_id)
                if claim:
                    activity_dict["claimText"] = claim.text
            result.append(activity_dict)
        return result

    def create_agent_activity(self, agent_type: str, action: str, claim_id: Optional[str] = None,
                             status: str = "processing", metadata: Optional[Dict[str, Any]] = None) -> AgentActivity:
        id = str(uuid4())
        activity = AgentActivity(
            id=id,
            agent_type=agent_type,
            action=action,
            claim_id=claim_id,
            status=status,
            metadata=metadata,
            timestamp=datetime.now(),
        )
        self.agent_activities[id] = activity
        return activity

    def get_trust_cards(self, category: Optional[str] = None) -> List[Dict[str, Any]]:
        if category:
            claims = self.get_claims_by_category(category)
        else:
            claims = self.get_all_claims()

        trust_cards = []
        for claim in claims:
            verifications = self.get_verifications_by_claim(claim.id)

            sources_map = {}
            for v in verifications:
                if v.sources:
                    for src in v.sources:
                        if src.get("url") and src["url"] not in sources_map:
                            sources_map[src["url"]] = Source(
                                id=src["url"],
                                name=src.get("name", "Web Source"),
                                type=src.get("type", "web"),
                                url=src["url"],
                                reliability=75,
                                last_checked=datetime.now(),
                            )

            sources = list(sources_map.values())[:5]

            summary = next(
                (v.explanation for v in verifications if v.agent_type == "contextual_explanation" and v.explanation),
                "Verification in progress. Our AI agents are currently analyzing this claim across multiple trusted sources."
            )

            trust_cards.append({
                "claim": claim.to_dict(),
                "verifications": [v.to_dict() for v in verifications],
                "sources": [s.to_dict() for s in sources],
                "summary": summary,
            })

        return trust_cards

    def get_dashboard_stats(self) -> Dict[str, Any]:
        all_claims = self.get_all_claims()
        today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)

        verified_today = sum(1 for c in all_claims if c.verified_at and c.verified_at >= today)
        active_alerts = sum(1 for c in all_claims if c.status in ["false", "disputed"])

        verified_claims = [c for c in all_claims if c.verified_at]
        if verified_claims:
            total_time = sum(
                (c.verified_at - c.submitted_at).total_seconds()
                for c in verified_claims
            )
            avg_verification_time = round(total_time / len(verified_claims))
        else:
            avg_verification_time = 0

        return {
            "totalClaims": len(all_claims),
            "verifiedToday": verified_today,
            "activeAlerts": active_alerts,
            "avgVerificationTime": avg_verification_time,
        }

storage = MemStorage()
