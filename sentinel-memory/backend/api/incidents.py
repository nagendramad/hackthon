from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import json
from fastapi import APIRouter, HTTPException

from backend.models.incident import Incident, IncidentCreate
from backend.models.memory import MemoryRetrievalResponse
from backend.models.outcome import OutcomeCreate
from backend.agents.reasoning_agent import LearningAgent
from backend.services.hindsight_service import HindsightService, HindsightServiceError
from backend.services.incident_service import IncidentService

router = APIRouter()

hindsight = HindsightService()
incident_service = IncidentService(hindsight)
learning_agent = LearningAgent(incident_service, None)

INCIDENT_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "incidents"


def _load_incident_text(path: Path) -> str:
    with open(path, "r", encoding="utf-8") as f:
        incident = json.load(f)
    return (
        f"Incident {incident.get('incident_id')}: {incident.get('title')}. "
        f"Attack type: {incident.get('attack_type')}. "
        f"Asset: {incident.get('asset')}. User: {incident.get('user')}. "
        f"Severity: {incident.get('severity')}. "
        f"Description: {incident.get('description')} "
        f"Lesson: {incident.get('lessons_learned')}"
    )


@router.post("/incidents", response_model=Incident)
async def create_incident(payload: IncidentCreate) -> Incident:
    return Incident(
        id="INC-001",
        title=payload.title,
        description=payload.description,
        severity=payload.severity,
        attack_type=payload.attack_type,
        asset=payload.asset,
        user=payload.user,
        indicators=payload.indicators,
        status="OPEN",
        timestamp=datetime.now(timezone.utc),
    )


@router.get("/incidents", response_model=list[Incident])
async def list_incidents() -> list[dict[str, Any]]:
    incidents = []
    for path in sorted(INCIDENT_DIR.glob("inc-*.json")):
        try:
            with open(path, "r", encoding="utf-8") as f:
                incident = json.load(f)
            incidents.append(incident)
        except Exception:
            continue
    return incidents


@router.get("/incidents/{incident_id}", response_model=Incident)
async def get_incident(incident_id: str) -> dict[str, Any]:
    path = INCIDENT_DIR / f"{incident_id.lower()}.json"
    if not path.exists():
        path = INCIDENT_DIR / f"{incident_id}.json"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Incident not found")
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


@router.get("/incidents/{incident_id}/memory", response_model=MemoryRetrievalResponse)
async def get_incident_memory(incident_id: str, top_k: int = 10) -> MemoryRetrievalResponse:
    try:
        results = await hindsight.recall(
            f"incident {incident_id}",
            top_k=top_k,
            context={"incident_id": incident_id},
        )
    except HindsightServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return MemoryRetrievalResponse(
        memories=results,
        total=len(results),
    )


@router.post("/incidents/{incident_id}/outcome")
async def record_outcome(incident_id: str, payload: OutcomeCreate) -> dict[str, Any]:
    retained = await incident_service.record_outcome_and_retain(
        incident_id=incident_id,
        outcome=payload.model_dump(),
    )
    lesson = await learning_agent.extract_lesson(incident_id, payload.model_dump())
    return {
        "incident_id": incident_id,
        "retained_memory": retained,
        "lesson": lesson,
    }


@router.post("/data/load")
async def load_incident_dataset() -> dict[str, Any]:
    results = []
    for path in sorted(INCIDENT_DIR.glob("inc-*.json")):
        try:
            content = _load_incident_text(path)
            result = await hindsight.retain(content)
            results.append({"file": path.name, "status": "ok", "result": result})
        except Exception as exc:
            results.append({"file": path.name, "status": "error", "error": str(exc)})
    return {"loaded": len(results), "results": results}

