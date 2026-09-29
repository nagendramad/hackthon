from typing import Any

from fastapi import APIRouter

from backend.services.hindsight_service import HindsightService, HindsightServiceError

router = APIRouter()


@router.get("/health")
async def health() -> dict[str, Any]:
    try:
        hindsight = HindsightService()
        hindsight_status = await hindsight.health()
        return {"status": "ok", "hindsight": hindsight_status}
    except Exception as exc:
        return {"status": "degraded", "hindsight": {"error": str(exc)}}
