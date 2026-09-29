from pathlib import Path
from typing import Any

import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.services.hindsight_service import HindsightService, HindsightServiceError

router = APIRouter()


class RetainMemoryRequest(BaseModel):
    content: str
    metadata: dict[str, Any] = {}


class ReflectMemoryRequest(BaseModel):
    query: str


@router.post("/memory/retain")
async def retain_memory(payload: RetainMemoryRequest) -> dict[str, Any]:
    hindsight = HindsightService()
    try:
        result = await hindsight.retain(payload.content, metadata=payload.metadata)
    except HindsightServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return result


@router.post("/memory/reflect")
async def reflect_memory(payload: ReflectMemoryRequest) -> dict[str, Any]:
    hindsight = HindsightService()
    try:
        result = await hindsight.reflect(payload.query)
    except HindsightServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return result


@router.get("/memory/visualization")
async def memory_visualization() -> dict[str, Any]:
    incident_dir = Path(__file__).resolve().parent.parent.parent.parent / "data" / "incidents"
    incidents = []
    lessons = []
    successes = []
    failures = []
    timeline = []

    for path in sorted(incident_dir.glob("inc-*.json")):
        try:
            with open(path, "r", encoding="utf-8") as f:
                incident = json.load(f)
        except Exception:
            continue

        incidents.append(
            {
                "id": incident.get("incident_id"),
                "title": incident.get("title"),
                "severity": incident.get("severity"),
                "attack_type": incident.get("attack_type"),
                "status": incident.get("status"),
            }
        )

        lesson = incident.get("lessons_learned")
        if lesson:
            lessons.append(
                {
                    "incident_id": incident.get("incident_id"),
                    "lesson": lesson,
                    "attack_type": incident.get("attack_type"),
                }
            )

        outcome_text = (incident.get("action_outcome") or "").lower()
        if "failed" in outcome_text:
            failures.append(
                {
                    "incident_id": incident.get("incident_id"),
                    "action": incident.get("actions_taken", [""])[0],
                    "outcome": incident.get("action_outcome"),
                }
            )
        else:
            successes.append(
                {
                    "incident_id": incident.get("incident_id"),
                    "action": incident.get("actions_taken", [""])[0],
                    "outcome": incident.get("action_outcome"),
                }
            )

        timeline.append(
            {
                "date": incident.get("timestamp"),
                "incident_id": incident.get("incident_id"),
                "title": incident.get("title"),
                "severity": incident.get("severity"),
                "status": incident.get("status"),
            }
        )

    return {
        "incidents": incidents,
        "lessons": lessons,
        "successes": successes,
        "failures": failures,
        "timeline": timeline,
        "stats": {
            "total_incidents": len(incidents),
            "lessons_count": len(lessons),
            "successes_count": len(successes),
            "failures_count": len(failures),
        },
    }
