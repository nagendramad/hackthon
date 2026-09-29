from typing import Any

from fastapi import APIRouter

from backend.services.hindsight_service import HindsightService, HindsightServiceError

router = APIRouter()


@router.get("/health")
async def health() -> dict[str, Any]:
    hindsight = HindsightService()
    return await hindsight.health()
