import os
import json
import threading
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory, abort
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

from storage import storage
from ai_agents import verification_system

import pathlib

# Determine static folder: dist/public in production, client/dist in legacy
_project_root = pathlib.Path(__file__).resolve().parent.parent
_static_folder = _project_root / 'dist' / 'public'
if not _static_folder.exists():
    _static_folder = _project_root / 'client' / 'dist'

app = Flask(__name__, static_folder=str(_static_folder), static_url_path='')
CORS(app)

def log(message: str, source: str = "flask"):
    formatted_time = datetime.now().strftime("%I:%M:%S %p")
    print(f"{formatted_time} [{source}] {message}")

@app.route('/api/stats', methods=['GET'])
def get_stats():
    try:
        stats = storage.get_dashboard_stats()
        return jsonify(stats)
    except Exception as e:
        log(f"Error fetching stats: {e}")
        return jsonify({"error": "Failed to fetch stats"}), 500

@app.route('/api/trust-cards', methods=['GET'])
def get_trust_cards():
    try:
        category = request.args.get('category')
        search = request.args.get('search')

        if category == 'all':
            category = None

        trust_cards = storage.get_trust_cards(category)

        if search:
            search_lower = search.lower()
            trust_cards = [
                card for card in trust_cards
                if search_lower in card['claim']['text'].lower()
            ]

        return jsonify(trust_cards)
    except Exception as e:
        log(f"Error fetching trust cards: {e}")
        return jsonify({"error": "Failed to fetch trust cards"}), 500

@app.route('/api/agent-activity', methods=['GET'])
def get_agent_activity():
    try:
        activities = storage.get_agent_activity_with_claims(20)
        return jsonify(activities)
    except Exception as e:
        log(f"Error fetching agent activity: {e}")
        return jsonify({"error": "Failed to fetch agent activity"}), 500

@app.route('/api/claims', methods=['GET'])
def get_claims():
    try:
        category = request.args.get('category')
        if category and category != 'all':
            claims = storage.get_claims_by_category(category)
        else:
            claims = storage.get_all_claims()
        return jsonify([c.to_dict() for c in claims])
    except Exception as e:
        log(f"Error fetching claims: {e}")
        return jsonify({"error": "Failed to fetch claims"}), 500

@app.route('/api/claims/recent', methods=['GET'])
def get_recent_claims():
    try:
        claims = storage.get_recent_claims(10)
        return jsonify([c.to_dict() for c in claims])
    except Exception as e:
        log(f"Error fetching recent claims: {e}")
        return jsonify({"error": "Failed to fetch recent claims"}), 500

@app.route('/api/claims/<claim_id>', methods=['GET'])
def get_claim(claim_id):
    try:
        claim = storage.get_claim(claim_id)
        if not claim:
            return jsonify({"error": "Claim not found"}), 404
        verifications = storage.get_verifications_by_claim(claim_id)
        return jsonify({
            "claim": claim.to_dict(),
            "verifications": [v.to_dict() for v in verifications],
        })
    except Exception as e:
        log(f"Error fetching claim {claim_id}: {e}")
        return jsonify({"error": "Failed to fetch claim"}), 500

@app.route('/api/news', methods=['GET'])
def get_news():
    try:
        today = datetime.now().strftime("%Y-%m-%d")
        news = [
            {
                "id": "gen-1",
                "title": "Major Technology Companies Announce New AI Initiatives",
                "description": "Leading tech firms unveil new artificial intelligence products designed to improve productivity and security for businesses and consumers.",
                "source": "Reuters",
                "category": "general",
                "date": today,
                "url": "https://www.reuters.com/technology/"
            },
            {
                "id": "gen-2",
                "title": "Global Stock Markets Rally on Positive Economic Data",
                "description": "International markets respond positively to employment figures and inflation reports, showing steady economic recovery across major economies.",
                "source": "Bloomberg",
                "category": "general",
                "date": today,
                "url": "https://www.bloomberg.com/markets/economics"
            },
            {
                "id": "dis-1",
                "title": "National Weather Service Issues Storm Preparedness Alert",
                "description": "Authorities have issued comprehensive preparation guidelines for residents in potential severe weather impact zones. Residents urged to stock emergency supplies.",
                "source": "NOAA",
                "category": "disaster",
                "date": today,
                "url": "https://www.weather.gov/wrn/Severe-Weather-Safety"
            },
            {
                "id": "dis-2",
                "title": "Emergency Management Agency Completes Annual Response Training",
                "description": "FEMA confirms all regional emergency response teams have completed annual training exercises to enhance disaster preparedness and recovery capabilities.",
                "source": "FEMA",
                "category": "disaster",
                "date": today,
                "url": "https://www.fema.gov/disaster"
            },
            {
                "id": "hea-1",
                "title": "CDC Launches Comprehensive Public Health Wellness Initiative",
                "description": "Centers for Disease Control launches new nationwide health initiative providing free resources, vaccinations, and preventive care guidance to communities.",
                "source": "CDC",
                "category": "health",
                "date": today,
                "url": "https://www.cdc.gov/healthypeople/index.html"
            },
            {
                "id": "hea-2",
                "title": "Medical Research Breakthrough in Disease Treatment",
                "description": "International medical researchers announce significant breakthrough in treatment methods for chronic disease conditions, offering hope for millions worldwide.",
                "source": "WHO",
                "category": "health",
                "date": today,
                "url": "https://www.who.int/news-room"
            },
            {
                "id": "soc-1",
                "title": "Community Organizations Win National Recognition Awards",
                "description": "Grassroots community organizations receive prestigious national awards for outstanding contributions to social development and community welfare.",
                "source": "AP News",
                "category": "social",
                "date": today,
                "url": "https://apnews.com/hub/social-issues"
            },
            {
                "id": "soc-2",
                "title": "Youth Development Programs Expand Nationwide",
                "description": "Popular youth education and mentorship programs announce expansion to fifteen new cities, reaching thousands of additional young people seeking opportunities.",
                "source": "NPR",
                "category": "social",
                "date": today,
                "url": "https://www.npr.org/sections/news/"
            }
        ]
        return jsonify(news)
    except Exception as e:
        log(f"Error fetching news: {e}")
        return jsonify({"error": "Failed to fetch news"}), 500

@app.route('/api/claims', methods=['POST'])
def create_claim():
    try:
        data = request.get_json()

        text = data.get('text', '').strip()
        category = data.get('category', '')

        if not text or len(text) < 10:
            return jsonify({"error": "Claim must be at least 10 characters"}), 400

        if category not in ['disaster', 'health', 'social']:
            return jsonify({"error": "Invalid category"}), 400

        storage.create_agent_activity(
            agent_type="data_collection",
            action="Received new claim for verification",
            claim_id=None,
            status="processing",
            metadata={"category": category},
        )

        claim = storage.create_claim(
            text=text,
            category=category,
            status="under_review",
            source_count=0,
        )

        storage.create_agent_activity(
            agent_type="data_collection",
            action="Claim submitted to verification pipeline",
            claim_id=claim.id,
            status="completed",
            metadata={"claimId": claim.id},
        )

        sources = storage.get_all_sources()

        def verify_in_background():
            try:
                storage.create_agent_activity(
                    agent_type="fact_verification",
                    action="Starting multi-agent verification",
                    claim_id=claim.id,
                    status="processing",
                    metadata={"sourceCount": len(sources)},
                )

                verification_result = verification_system.verify_claim(
                    claim_text=claim.text,
                    claim_category=claim.category,
                    sources=sources,
                )

                for used_source in verification_result.get("usedSources", []):
                    if used_source.get("url"):
                        storage.create_source(
                            name=used_source["name"],
                            type=used_source.get("type", "web"),
                            url=used_source["url"],
                            reliability=75,
                        )

                for result in verification_result.get("verificationResults", []):
                    storage.create_verification(
                        claim_id=claim.id,
                        agent_type=result["agentType"],
                        result=result["result"],
                        confidence=result.get("confidence"),
                        sources=result.get("sources"),
                        explanation=result.get("explanation"),
                    )

                    is_valid = verification_result.get("isValid", False)
                    storage.create_agent_activity(
                        agent_type=result["agentType"],
                        action=f"Completed {result['agentType'].replace('_', ' ')} analysis - Verdict: {'VALID' if is_valid else 'INVALID'}",
                        claim_id=claim.id,
                        status="completed",
                        metadata={"confidence": result.get("confidence"), "isValid": is_valid},
                    )

                storage.update_claim(
                    claim.id,
                    status=verification_result["finalStatus"],
                    credibility_score=verification_result["credibilityScore"],
                    source_count=len(verification_result.get("usedSources", [])),
                    verified_at=datetime.now(),
                )

                storage.create_agent_activity(
                    agent_type="public_communication",
                    action="Trust Card generated and published",
                    claim_id=claim.id,
                    status="completed",
                    metadata={
                        "status": verification_result["finalStatus"],
                        "score": verification_result["credibilityScore"],
                    },
                )

                log(f"Verification completed for claim {claim.id}: {verification_result['finalStatus']}")

            except Exception as e:
                log(f"Error during verification: {e}")

                storage.update_claim(claim.id, status="under_review")

                storage.create_agent_activity(
                    agent_type="fact_verification",
                    action="Verification failed - retrying",
                    claim_id=claim.id,
                    status="failed",
                    metadata={"error": str(e)},
                )

        thread = threading.Thread(target=verify_in_background)
        thread.daemon = True
        thread.start()

        return jsonify(claim.to_dict()), 201

    except Exception as e:
        log(f"Error creating claim: {e}")
        return jsonify({"error": "Failed to create claim"}), 500

# Catch-all for unknown /api/* routes — return proper JSON 404
@app.route('/api/<path:path>', methods=['GET', 'POST', 'PUT', 'DELETE'])
def api_not_found(path):
    return jsonify({"error": f"API endpoint /api/{path} not found"}), 404

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    static_folder = app.static_folder
    if not static_folder or not os.path.isdir(static_folder):
        return jsonify({
            "status": "running",
            "message": "TruthBeTold API is running. Frontend not built yet.",
            "api_endpoints": [
                "/api/stats",
                "/api/claims",
                "/api/claims/recent",
                "/api/trust-cards",
                "/api/agent-activity",
                "/api/news",
            ]
        })
    if path and os.path.exists(os.path.join(static_folder, path)):
        return send_from_directory(static_folder, path)
    index_path = os.path.join(static_folder, 'index.html')
    if os.path.exists(index_path):
        return send_from_directory(static_folder, 'index.html')
    return jsonify({"status": "running", "message": "TruthBeTold API is running."})

from seed_data import seed_initial_data
import time
import threading

# Run seed data in background so it executes regardless of __main__ or Gunicorn
def delayed_seed():
    time.sleep(2)
    try:
        seed_initial_data()
    except Exception as e:
        log(f"Error seeding initial data: {e}")

seed_thread = threading.Thread(target=delayed_seed)
seed_thread.daemon = True
seed_thread.start()

if __name__ == '__main__':
    port = int(os.environ.get('API_PORT', os.environ.get('PORT', 5001)))
    log(f"serving on port {port}")
    app.run(host='0.0.0.0', port=port, debug=False)
