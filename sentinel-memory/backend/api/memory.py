from typing import Any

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
