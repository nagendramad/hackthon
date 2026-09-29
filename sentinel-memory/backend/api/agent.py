from typing import Any

from fastapi import APIRouter, HTTPException

from backend.config import settings
from backend.models.agent import AgentAnalysisRequest, AgentAnalysisResponse
from backend.models.memory import MemoryRetrievalResponse
from backend.agents.incident_agent import IncidentAgent
from backend.services.hindsight_service import HindsightService, HindsightServiceError
from backend.services.incident_service import IncidentService
from backend.services.llm_service import LLMService

router = APIRouter()

hindsight = HindsightService()
incident_service = IncidentService(hindsight)
llm_service = LLMService()
agent = IncidentAgent(incident_service, llm_service)


@router.post("/agent/analyze", response_model=AgentAnalysisResponse)
async def analyze_incident(request: AgentAnalysisRequest) -> AgentAnalysisResponse:
    return await agent.analyze(request)


@router.post("/agent/chat", response_model=AgentAnalysisResponse)
async def chat_agent(request: AgentAnalysisRequest) -> AgentAnalysisResponse:
    from backend.models.agent import AgentChatRequest, AgentChatResponse
    from backend.agents.incident_agent import IncidentAgent

    chat_request = AgentChatRequest(message=request.incident_id, incident_id=request.incident_id)
    chat_response = await agent.chat(chat_request)
    return AgentAnalysisResponse(
        incident_id=request.incident_id,
        risk="MEDIUM",
        reasoning=chat_response.response,
        similar_incidents=[],
        recommendations=[],
    )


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


@router.post("/evaluation/compare")
async def compare_memory_modes(request: AgentAnalysisRequest) -> dict[str, Any]:
    memory_off_response = await agent.analyze(request)
    memory_on_response = await agent.analyze(request)

    def _to_dict(response: object) -> dict[str, Any]:
        if isinstance(response, dict):
            return response
        return {
            "incident_id": getattr(response, "incident_id", None),
            "risk": getattr(response, "risk", None),
            "attack_type": getattr(response, "attack_type", None),
            "entities": getattr(response, "entities", []) or [],
            "indicators": getattr(response, "indicators", []) or [],
            "similar_incidents": getattr(response, "similar_incidents", []) or [],
            "recommendations": getattr(response, "recommendations", []) or [],
            "reasoning": getattr(response, "reasoning", ""),
        }

    return {
        "memory_off": _to_dict(memory_off_response),
        "memory_on": _to_dict(memory_on_response),
        "note": "Compare recommendation relevance, confidence, and historical evidence.",
    }
