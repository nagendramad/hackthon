import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from backend.services.hindsight_service import HindsightService, HindsightServiceError
from backend.services.incident_service import IncidentService
from backend.agents.incident_agent import IncidentAgent
from backend.agents.reasoning_agent import LearningAgent

INCIDENT_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "incidents"


def load_incident(path: Path) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


async def safe(coro, *, fallback=None, label=None):
    try:
        return await coro
    except Exception as exc:
        if label:
            print(f"{label} failed: {exc}")
        return fallback


async def main() -> None:
    service = HindsightService()
    incident_service = IncidentService(service)
    agent = IncidentAgent(incident_service, None)
    learner = LearningAgent(incident_service, None)

    files = sorted(INCIDENT_DIR.glob("inc-*.json"))[:5]

    print("Loading incidents into Hindsight...")
    for path in files:
        incident = load_incident(path)
        content = (
            f"Incident {incident.get('incident_id')}: {incident.get('title')}. "
            f"Attack type: {incident.get('attack_type')}. "
            f"Asset: {incident.get('asset')}. User: {incident.get('user')}. "
            f"Severity: {incident.get('severity')}. "
            f"Description: {incident.get('description')} "
            f"Lesson: {incident.get('lessons_learned')}"
        )
        result = await safe(
            service.retain(
                content=content,
                metadata={
                    "incident_id": incident.get("incident_id"),
                    "attack_type": incident.get("attack_type"),
                    "asset": incident.get("asset"),
                    "user": incident.get("user"),
                    "severity": incident.get("severity"),
                },
            ),
            label=f"RETAIN {incident.get('incident_id')}",
        )
        print(f"Retained: {incident.get('incident_id')} -> {result is not None}")

    print("\nTesting RECALL...")
    memories = await safe(
        service.recall("PowerShell compromised service account", top_k=3),
        fallback=[],
        label="RECALL",
    )
    print(f"Recalled {len(memories)} memories")
    for memory in memories[:3]:
        text = memory.get("text") or memory.get("content") or ""
        print(f"  - {text[:100]}...")

    print("\nTesting REFLECT...")
    reflection = await safe(
        service.reflect("What should we do when we see PowerShell with a compromised service account?"),
        fallback={},
        label="REFLECT",
    )
    text = ((reflection or {}).get("text") or "") if isinstance(reflection, dict) else str(reflection or "")
    print(f"Reflection: {text[:200]}...")

    print("\nTesting agent analysis...")
    analysis = await safe(agent.analyze({"incident_id": "INC-001"}), fallback={}, label="analyze")
    print(f"Risk: {analysis.get('risk')}")
    print(f"Attack type: {analysis.get('attack_type')}")
    print(f"Similar incidents: {len(analysis.get('similar_incidents', []))}")
    print(f"Recommendations: {len(analysis.get('recommendations', []))}")
    print(f"Reasoning: {analysis.get('reasoning', '')[:200]}...")

    print("\nTesting learning loop...")
    for path in files[:2]:
        incident = load_incident(path)
        incident_id = incident.get("incident_id", path.stem)
        outcome = {
            "action": incident.get("actions_taken", ["investigate"])[0],
            "result": incident.get("action_outcome", "outcome not specified"),
            "success": "failed" not in (incident.get("action_outcome") or "").lower(),
            "notes": incident.get("post_mortem", ""),
            "lesson": incident.get("lessons_learned"),
        }
        lesson = await safe(
            learner.extract_lesson(incident_id, outcome),
            fallback=outcome.get("lesson", ""),
            label=f"learning {incident_id}",
        )
        print(f"Learned lesson for {incident_id}: {(lesson or '')[:100]}...")

    print("\nEnd-to-end integration test complete!")


if __name__ == "__main__":
    asyncio.run(main())
