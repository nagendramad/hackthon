import asyncio
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from dotenv import load_dotenv
from backend.services.hindsight_service import HindsightService, HindsightServiceError
from backend.services.incident_service import IncidentService
from backend.agents.reasoning_agent import LearningAgent
from backend.config import settings

load_dotenv()


INCIDENT_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "incidents"


def load_incident(path: Path) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


async def simulate_learning_loop(max_incidents: int = 5) -> list[dict]:
    service = HindsightService()
    incident_service = IncidentService(service)
    learner = LearningAgent(incident_service, None)

    results = []
    files = sorted(INCIDENT_DIR.glob("inc-*.json"))[:max_incidents]

    for path in files:
        incident = load_incident(path)
        incident_id = incident.get("incident_id", path.stem)

        outcome = {
            "action": incident.get("actions_taken", ["investigate"])[0],
            "result": incident.get("action_outcome", "outcome not specified"),
            "success": "failed" not in (incident.get("action_outcome") or "").lower(),
            "notes": incident.get("post_mortem", ""),
            "lesson": incident.get("lessons_learned"),
        }

        try:
            lesson = await learner.extract_lesson(incident_id, outcome)
            status = "retained"
        except Exception as exc:
            lesson = outcome.get("lesson") or f"Lesson extraction failed: {exc}"
            status = "error"

        results.append(
            {
                "incident_id": incident_id,
                "action": outcome.get("action"),
                "success": outcome.get("success"),
                "status": status,
                "lesson": lesson,
            }
        )

    return results


async def main() -> None:
    print("Learning loop simulation")
    results = await simulate_learning_loop(max_incidents=5)
    for item in results:
        print(json.dumps(item, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(main())
