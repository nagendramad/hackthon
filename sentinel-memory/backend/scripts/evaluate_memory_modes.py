import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from backend.services.hindsight_service import HindsightService, HindsightServiceError
from backend.services.incident_service import IncidentService
from backend.agents.incident_agent import IncidentAgent
from backend.models.agent import AgentAnalysisRequest

INCIDENT_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "incidents"


def load_incident(path: Path) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


async def evaluate_modes(incident_id: str) -> dict:
    service = HindsightService()
    incident_service = IncidentService(service)
    agent = IncidentAgent(incident_service, None)

    try:
        request = AgentAnalysisRequest(incident_id=incident_id)
        response = await agent.analyze(request)
        return {
            "incident_id": incident_id,
            "status": "ok",
            "risk": response.risk if hasattr(response, "risk") else response.get("risk"),
            "attack_type": response.attack_type if hasattr(response, "attack_type") else response.get("attack_type"),
            "recommendations": response.recommendations if hasattr(response, "recommendations") else response.get("recommendations", []),
            "reasoning": response.reasoning if hasattr(response, "reasoning") else response.get("reasoning", ""),
            "similar_incidents": response.similar_incidents if hasattr(response, "similar_incidents") else response.get("similar_incidents", []),
        }
    except Exception as exc:
        return {
            "incident_id": incident_id,
            "status": "error",
            "error": str(exc),
            "recommendations": [],
            "reasoning": "",
            "similar_incidents": [],
        }


async def main() -> None:
    files = sorted(INCIDENT_DIR.glob("inc-*.json"))[:10]
    results = []

    for path in files:
        incident = load_incident(path)
        incident_id = incident.get("incident_id", path.stem)
        print(f"Evaluating {incident_id}...")
        evaluation = await evaluate_modes(incident_id)
        results.append(evaluation)

    output_path = Path(__file__).resolve().parent.parent.parent / "docs" / "evaluation_results.json"
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)

    print(f"\nEvaluation complete. Results saved to {output_path}")
    print(f"Evaluated {len(results)} incidents")
    ok = sum(1 for item in results if item.get("status") == "ok")
    print(f"Successful evaluations: {ok}/{len(results)}")


if __name__ == "__main__":
    asyncio.run(main())
