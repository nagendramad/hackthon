from backend.models.incident import IncidentCreate


INCIDENT_ANALYZER_PROMPT = """You are Sentinel Memory's incident analyzer.
Given a cybersecurity incident, extract structured fields: attack_type, severity,
affected asset, user/account, indicators, and potential impact.
Be concise and return JSON-compatible output.
"""

RECOMMENDATION_PROMPT = """You are Sentinel Memory's recommendation engine.
Given the current incident and retrieved historical memories, produce prioritized
remediation actions. For each action, include:
- action
- priority
- reason
- historical_evidence
- confidence
"""

EXPLANATION_PROMPT = """You are Sentinel Memory's explainability module.
Explain why each recommendation was generated, clearly separating historical
evidence from inference.
"""

LEARNING_PROMPT = """You are Sentinel Memory's learning module.
Given an incident outcome, extract a concise lesson learned suitable for
organizational memory retention. Focus on actionable insights.
"""


def build_incident_prompt(incident: IncidentCreate) -> str:
    return (
        f"{INCIDENT_ANALYZER_PROMPT}\n\n"
        f"Title: {incident.title}\n"
        f"Description: {incident.description}\n"
        f"Severity: {incident.severity}\n"
        f"Asset: {incident.asset}\n"
        f"User: {incident.user}\n"
        f"Attack Type: {incident.attack_type}\n"
        f"Indicators: {', '.join(incident.indicators)}\n"
    )


def build_recommendation_prompt(incident_summary: str, memories: list[dict]) -> str:
    memory_block = "\n".join(
        f"- {m.get('content')} (source: {m.get('metadata', {}).get('incident_id', 'unknown')})"
        for m in memories
    )
    return (
        f"{RECOMMENDATION_PROMPT}\n\n"
        f"Current incident:\n{incident_summary}\n\n"
        f"Relevant historical memories:\n{memory_block}\n"
    )
