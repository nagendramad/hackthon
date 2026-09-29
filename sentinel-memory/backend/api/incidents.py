from datetime import datetime, timezone
from typing import Any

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


@router.get("/incidents/{incident_id}", response_model=Incident)
async def get_incident(incident_id: str) -> Incident:
    raise HTTPException(status_code=404, detail="Incident not found in scaffold")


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
