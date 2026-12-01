"""
TruthBeTold — Multi-Agent Verification System
Uses CrewAI + Google Gemini for AI-powered fact-checking
with SerpAPI for real-time web search evidence.
"""

import os
import json
import re
import requests
import traceback
from typing import Dict, Any, List, Optional
from urllib.parse import quote_plus, urlparse

from dotenv import load_dotenv
load_dotenv()

GOOGLE_API_KEY = os.environ.get("GOOGLE_API_KEY", "")
SERPAPI_API_KEY = os.environ.get("SERPAPI_API_KEY", "")


# ============================================================================
# STEP 1: Web Search via SerpAPI
# ============================================================================

def search_with_serpapi(query: str, num: int = 5) -> Dict[str, Any]:
    """Search the web using SerpAPI for real, dynamic results."""
    sources: List[Dict[str, str]] = []
    summary = ""

    if SERPAPI_API_KEY:
        try:
            resp = requests.get(
                "https://serpapi.com/search.json",
                params={
                    "q": query,
                    "api_key": SERPAPI_API_KEY,
                    "engine": "google",
                    "num": num,
                    "gl": "us",
                    "hl": "en",
                },
                timeout=15,
            )
            if resp.ok:
                data = resp.json()

                # Answer box / knowledge graph
                ab = data.get("answer_box", {})
                summary = ab.get("answer") or ab.get("snippet") or ab.get("result", "")
                if not summary:
                    kg = data.get("knowledge_graph", {})
                    summary = kg.get("description", "")

                # Organic results
                for item in data.get("organic_results", [])[:num]:
                    link = item.get("link", "")
                    if not link:
                        continue
                    try:
                        host = urlparse(link).hostname or "Web"
                        host = host.replace("www.", "")
                    except Exception:
                        host = "Web"

                    sources.append({
                        "name": host,
                        "url": link,
                        "title": item.get("title", ""),
                        "snippet": (item.get("snippet") or "")[:250],
                    })

                if not summary and sources:
                    summary = sources[0].get("snippet", "")

                print(f"[serpapi] ✅ Found {len(sources)} results for: {query[:50]}...")
            else:
                print(f"[serpapi] ⚠ HTTP {resp.status_code} for: {query[:50]}")
        except Exception as e:
            print(f"[serpapi] ❌ Error: {e}")

    # DuckDuckGo fallback
    if not sources:
        try:
            resp = requests.get(
                f"https://api.duckduckgo.com/?q={quote_plus(query)}&format=json&skip_disambig=1&no_html=1",
                timeout=8,
            )
            if resp.ok:
                d = resp.json()
                if d.get("AbstractText"):
                    summary = d["AbstractText"]
                    sources.append({
                        "name": d.get("AbstractSource", "DuckDuckGo"),
                        "url": d.get("AbstractURL", "#"),
                        "title": d.get("Heading", query),
                        "snippet": d["AbstractText"][:250],
                    })
                for t in d.get("RelatedTopics", [])[:3]:
                    if isinstance(t, dict) and t.get("FirstURL") and t.get("Text"):
                        sources.append({
                            "name": "DuckDuckGo",
                            "url": t["FirstURL"],
                            "title": t["Text"][:80],
                            "snippet": t["Text"][:200],
                        })
        except Exception:
            pass

    if not sources:
        sources.append({
            "name": "Google",
            "url": f"https://www.google.com/search?q={quote_plus(query)}",
            "title": f"Search: {query}",
            "snippet": "No direct results. Search Google for more.",
        })

    return {"sources": sources, "summary": summary}


def collect_evidence(claim_text: str, category: str) -> Dict[str, Any]:
    """Run multiple search queries to gather comprehensive evidence."""
    queries = [
        claim_text,
        f'"{claim_text}" fact check',
        f"{claim_text} {category} true or false",
    ]

    all_sources: List[Dict[str, str]] = []
    all_snippets: List[str] = []
    seen_urls = set()

    for q in queries:
        result = search_with_serpapi(q, num=4)
        for src in result["sources"]:
            if src["url"] not in seen_urls:
                seen_urls.add(src["url"])
                all_sources.append(src)
                if src.get("snippet"):
                    all_snippets.append(src["snippet"])

    evidence_text = "\n".join([
        f"Source: {s['name']} ({s['url']})\nTitle: {s['title']}\nExcerpt: {s['snippet']}\n"
        for s in all_sources[:8]
    ])

    print(f"[evidence] Collected {len(all_sources)} unique sources, {len(all_snippets)} snippets")
    return {
        "sources": all_sources,
        "snippets": all_snippets,
        "evidence_text": evidence_text,
    }


# ============================================================================
# STEP 2: AI Analysis with Google Gemini (direct API — reliable)
# ============================================================================

def analyze_with_gemini(claim_text: str, category: str, evidence_text: str) -> Optional[Dict[str, Any]]:
    """Use Google Gemini API directly for reliable AI analysis."""
    if not GOOGLE_API_KEY:
        print("[gemini] ⚠ No GOOGLE_API_KEY — skipping AI analysis")
        return None

    try:
        import google.generativeai as genai
        genai.configure(api_key=GOOGLE_API_KEY)
        model = genai.GenerativeModel("gemini-3.8-flash")

        prompt = f"""You are a senior fact-checker at a major news organization. Analyze this claim against the real web evidence and provide a thorough verification.

CLAIM: "{claim_text}"
CATEGORY: {category}

WEB EVIDENCE:
{evidence_text}

INSTRUCTIONS:
1. Carefully compare the claim against ALL the evidence provided
2. Determine if the claim is TRUE (supported by evidence) or FALSE (contradicted by evidence)
3. Assign a credibility score from 0-100:
   - 0-20: Clearly false, debunked by reliable sources
   - 21-40: Likely false, little supporting evidence
   - 41-60: Uncertain/partially true, mixed evidence
   - 61-80: Likely true, some supporting evidence
   - 81-100: Confirmed true by multiple reliable sources
4. Write a detailed verification summary explaining your reasoning
5. Cite specific sources from the evidence

Respond with ONLY valid JSON (no markdown code blocks):
{{
  "verdict": "TRUE" or "FALSE",
  "credibilityScore": <number 0-100>,
  "verificationSummary": "<detailed 3-4 sentence explanation of what the evidence shows, citing specific sources>",
  "reasoning": "<2-3 sentence reasoning for the verdict>",
  "confidence": <number 50-100>,
  "keySources": ["<source name that supports/contradicts>"],
  "publicGuidance": "<1-2 sentence practical advice for the public about this claim>"
}}"""

        print("[gemini] 🤖 Sending claim to Gemini for analysis...")

        # Retry with backoff for rate limits
        raw = None
        for attempt in range(3):
            try:
                response = model.generate_content(prompt)
                raw = response.text.strip()
                print(f"[gemini] Raw response length: {len(raw)} chars")
                break
            except Exception as retry_err:
                err_str = str(retry_err).lower()
                if "429" in err_str or "rate" in err_str or "quota" in err_str or "resource" in err_str:
                    wait = (attempt + 1) * 10
                    print(f"[gemini] ⚠ Rate limited, retrying in {wait}s (attempt {attempt+1}/3)...")
                    import time
                    time.sleep(wait)
                else:
                    print(f"[gemini] ❌ Non-retryable error: {retry_err}")
                    return None

        if not raw:
            print("[gemini] ❌ All retry attempts failed")
            return None

        # Parse JSON from response
        parsed = _extract_json(raw)
        if parsed and "credibilityScore" in parsed:
            # Normalize
            parsed["credibilityScore"] = max(0, min(100, int(parsed["credibilityScore"])))
            parsed["confidence"] = max(50, min(100, int(parsed.get("confidence", 75))))
            parsed["isValid"] = parsed.get("verdict", "FALSE") == "TRUE"
            print(f"[gemini] ✅ Analysis complete: {parsed['verdict']} (score: {parsed['credibilityScore']})")
            return parsed

        print(f"[gemini] ⚠ Could not parse JSON, raw: {raw[:200]}")
        return None

    except Exception as e:
        print(f"[gemini] ❌ Error: {e}")
        traceback.print_exc()
        return None


# ============================================================================
# STEP 3: CrewAI Multi-Agent Verification
# ============================================================================

def verify_with_crewai(claim_text: str, category: str, evidence_text: str, sources: List[Dict]) -> Optional[Dict[str, Any]]:
    """Use CrewAI multi-agent system with Gemini for verification."""
    if not GOOGLE_API_KEY:
        print("[crewai] ⚠ No GOOGLE_API_KEY — skipping CrewAI")
        return None

    try:
        from crewai import Agent, Task, Crew, LLM

        llm = LLM(
            model="gemini/gemini-3.8-flash",
            api_key=GOOGLE_API_KEY,
            temperature=0.3,
        )
        print("[crewai] ✅ LLM initialized")

        # --- Agent 1: Fact Checker ---
        fact_checker = Agent(
            role="Senior Fact-Checking Analyst",
            goal="Determine if a claim is TRUE or FALSE by analyzing real web evidence thoroughly",
            backstory=(
                "You are a veteran fact-checker with 15 years of experience at Reuters. "
                "You meticulously cross-reference claims against multiple credible sources. "
                "You never make assumptions — you follow the evidence."
            ),
            verbose=False,
            allow_delegation=False,
            llm=llm,
        )

        fact_task = Task(
            description=f"""Analyze this claim against web evidence and determine TRUE or FALSE.

CLAIM: "{claim_text}"
CATEGORY: {category}

EVIDENCE FROM WEB SEARCH:
{evidence_text}

Provide your analysis. You MUST respond with ONLY this JSON:
{{
  "verdict": "TRUE" or "FALSE",
  "credibilityScore": <0-100>,
  "reasoning": "<3-4 detailed sentences explaining your verdict, citing specific sources from the evidence>",
  "confidence": <50-100>,
  "keySources": ["<source1>", "<source2>"]
}}""",
            expected_output="JSON object with verdict, credibilityScore, reasoning, confidence, and keySources",
            agent=fact_checker,
        )

        # --- Agent 2: Public Communication ---
        communicator = Agent(
            role="Public Communication Specialist",
            goal="Translate fact-check results into clear, accessible public summaries",
            backstory=(
                "You are a science communicator and journalist who specializes in making "
                "complex verification results understandable to everyday people. "
                "You always cite sources and provide actionable guidance."
            ),
            verbose=False,
            allow_delegation=False,
            llm=llm,
        )

        comm_task = Task(
            description=f"""Based on the fact-check analysis, write a public-friendly verification summary.

CLAIM: "{claim_text}"
CATEGORY: {category}

EVIDENCE:
{evidence_text}

Write a detailed, helpful summary. You MUST respond with ONLY this JSON:
{{
  "verificationSummary": "<3-4 sentence summary explaining what the evidence shows about this claim, citing specific sources and facts>",
  "publicGuidance": "<1-2 practical sentences advising the public>",
  "explanation": "<detailed paragraph about the verification process and findings>"
}}""",
            expected_output="JSON object with verificationSummary, publicGuidance, and explanation",
            agent=communicator,
        )

        # Run the crew
        crew = Crew(
            agents=[fact_checker, communicator],
            tasks=[fact_task, comm_task],
            verbose=False,
        )

        print("[crewai] 🚀 Running multi-agent verification crew...")

        # Retry with backoff for rate limits
        crew_output = None
        for attempt in range(3):
            try:
                crew_output = crew.kickoff()
                break
            except Exception as retry_err:
                err_str = str(retry_err).lower()
                if "429" in err_str or "rate" in err_str or "quota" in err_str or "resource" in err_str or "clienterror" in err_str:
                    wait = (attempt + 1) * 20
                    print(f"[crewai] ⚠ Rate limited, retrying in {wait}s (attempt {attempt+1}/3)...")
                    import time
                    time.sleep(wait)
                else:
                    print(f"[crewai] ❌ Non-retryable error: {retry_err}")
                    return None

        if not crew_output:
            print("[crewai] ❌ All retry attempts failed")
            return None

        # Parse results from both tasks
        fact_raw = str(fact_task.output) if fact_task.output else ""
        comm_raw = str(comm_task.output) if comm_task.output else ""

        print(f"[crewai] Fact output: {fact_raw[:200]}")
        print(f"[crewai] Comm output: {comm_raw[:200]}")

        fact_result = _extract_json(fact_raw)
        comm_result = _extract_json(comm_raw)

        if fact_result and "credibilityScore" in fact_result:
            # Merge communication results
            if comm_result:
                fact_result["verificationSummary"] = comm_result.get("verificationSummary", fact_result.get("reasoning", ""))
                fact_result["publicGuidance"] = comm_result.get("publicGuidance", "Verify with trusted sources before sharing.")
                fact_result["explanation"] = comm_result.get("explanation", "")

            fact_result["credibilityScore"] = max(0, min(100, int(fact_result["credibilityScore"])))
            fact_result["confidence"] = max(50, min(100, int(fact_result.get("confidence", 75))))
            fact_result["isValid"] = fact_result.get("verdict", "FALSE") == "TRUE"
            print(f"[crewai] ✅ Crew complete: {fact_result['verdict']} (score: {fact_result['credibilityScore']})")
            return fact_result

        print(f"[crewai] ⚠ Could not parse crew output")
        return None

    except Exception as e:
        print(f"[crewai] ❌ Error: {e}")
        traceback.print_exc()
        return None


# ============================================================================
# Utility
# ============================================================================

def _extract_json(text: str) -> Optional[Dict[str, Any]]:
    """Extract JSON from text that may contain markdown code blocks."""
    if not text:
        return None
    try:
        # Try markdown code block first
        m = re.search(r'```(?:json)?\s*(\{[\s\S]*?\})\s*```', text)
        if m:
            return json.loads(m.group(1))
        # Try raw JSON
        m = re.search(r'\{[\s\S]*\}', text)
        if m:
            return json.loads(m.group())
    except json.JSONDecodeError:
        pass
    return None


# ============================================================================
# Main Verification Orchestrator
# ============================================================================

class MultiAgentVerificationSystem:
    def verify_claim(self, claim_text: str, claim_category: str, sources: List[Any]) -> Dict[str, Any]:
        """
        Full verification pipeline:
        1. Collect web evidence via SerpAPI
        2. Try CrewAI multi-agent analysis (preferred)
        3. Fall back to direct Gemini API if CrewAI fails
        4. Fall back to search-only analysis if both fail
        """
        print(f"\n{'='*60}")
        print(f"[pipeline] Starting verification: {claim_text[:60]}...")
        print(f"[pipeline] Category: {claim_category}")
        print(f"[pipeline] GOOGLE_API_KEY: {'✅ set' if GOOGLE_API_KEY else '❌ missing'}")
        print(f"[pipeline] SERPAPI_API_KEY: {'✅ set' if SERPAPI_API_KEY else '❌ missing'}")
        print(f"{'='*60}")

        # ---- Step 1: Collect evidence ----
        evidence = collect_evidence(claim_text, claim_category)
        web_sources = evidence["sources"]
        evidence_text = evidence["evidence_text"]

        verification_results = []
        used_sources = [{"name": s["name"], "url": s["url"], "type": "web"} for s in web_sources[:5]]

        # Data collection agent result
        verification_results.append({
            "agentType": "data_collection",
            "result": {"sourcesFound": len(web_sources), "searchQueries": 3},
            "confidence": 90,
            "sources": used_sources,
            "explanation": f"Collected {len(web_sources)} sources from SerpAPI web search across 3 different queries related to the claim.",
        })

        # ---- Step 2: AI Analysis (try CrewAI first, then direct Gemini) ----
        ai_result = None

        # Try CrewAI
        print("\n[pipeline] Attempting CrewAI multi-agent analysis...")
        ai_result = verify_with_crewai(claim_text, claim_category, evidence_text, web_sources)

        # Fallback to direct Gemini
        if not ai_result:
            print("[pipeline] CrewAI unavailable, using direct Gemini API...")
            ai_result = analyze_with_gemini(claim_text, claim_category, evidence_text)

        # ---- Step 3: Build final output ----
        if ai_result:
            # AI analysis succeeded
            is_valid = ai_result.get("isValid", False)
            score = ai_result["credibilityScore"]
            verdict = ai_result.get("verdict", "FALSE")

            verification_summary = ai_result.get("verificationSummary", "") or ai_result.get("reasoning", "")
            public_guidance = ai_result.get("publicGuidance", "Always verify claims with official sources.")
            explanation = ai_result.get("explanation", "") or ai_result.get("reasoning", "")

            # Fact verification agent
            verification_results.append({
                "agentType": "fact_verification",
                "result": {
                    "verdict": verdict,
                    "isValid": is_valid,
                    "credibilityScore": score,
                    "reasoning": ai_result.get("reasoning", verification_summary),
                },
                "confidence": ai_result.get("confidence", 75),
                "sources": used_sources,
                "explanation": ai_result.get("reasoning", verification_summary),
            })

            # Contextual explanation agent
            verification_results.append({
                "agentType": "contextual_explanation",
                "result": {
                    "summary": verification_summary,
                    "verdict": verdict,
                    "explanation": explanation,
                    "publicGuidance": public_guidance,
                },
                "confidence": ai_result.get("confidence", 75),
                "sources": used_sources,
                "explanation": verification_summary,
            })

            final_status = "verified" if is_valid else "false"

        else:
            # Complete fallback — no AI available
            print("[pipeline] ⚠ No AI analysis available, using evidence-based fallback")
            score, is_valid, final_status, verification_summary = self._evidence_fallback(
                claim_text, evidence["snippets"]
            )

            verification_results.append({
                "agentType": "fact_verification",
                "result": {
                    "verdict": "TRUE" if is_valid else "FALSE",
                    "isValid": is_valid,
                    "credibilityScore": score,
                    "reasoning": verification_summary,
                },
                "confidence": 50,
                "sources": used_sources,
                "explanation": verification_summary,
            })

            verification_results.append({
                "agentType": "contextual_explanation",
                "result": {
                    "summary": verification_summary,
                    "verdict": "TRUE" if is_valid else "FALSE",
                    "explanation": verification_summary,
                    "publicGuidance": "This claim was checked against web sources. Verify with official sources before sharing.",
                },
                "confidence": 50,
                "sources": used_sources,
                "explanation": verification_summary,
            })

        final = {
            "verificationResults": verification_results,
            "finalStatus": final_status,
            "credibilityScore": score,
            "isValid": is_valid,
            "usedSources": used_sources,
        }

        print(f"\n[pipeline] ✅ FINAL: status={final_status}, score={score}, sources={len(used_sources)}")
        print(f"{'='*60}\n")
        return final

    def _evidence_fallback(self, claim_text: str, snippets: List[str]) -> tuple:
        """Fallback scoring when no AI is available — uses keyword matching."""
        claim_words = set(claim_text.lower().split())
        relevant = 0
        for s in snippets:
            overlap = len(claim_words & set(s.lower().split()))
            if overlap >= 3:
                relevant += 1

        if relevant >= 4:
            return 60, True, "verified", f"Multiple web sources ({relevant}) contain information consistent with this claim. While AI analysis was unavailable, the volume of relevant sources suggests this claim has merit."
        elif relevant >= 2:
            return 40, False, "disputed", f"Some web sources ({relevant}) reference this topic, but the evidence is inconclusive. This claim requires further verification from official sources."
        else:
            return 20, False, "false", f"Very few web sources ({relevant}) contain information related to this claim. The lack of supporting evidence suggests this claim is unsubstantiated or false."


verification_system = MultiAgentVerificationSystem()
