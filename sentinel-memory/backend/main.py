from datetime import datetime, timezone
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.config import settings
from backend.models.agent import (
    AgentAnalysisRequest,
    AgentAnalysisResponse,
    AgentChatRequest,
    AgentChatResponse,
)
from backend.models.incident import Incident, IncidentCreate
from backend.models.memory import MemoryRetrievalRequest, MemoryRetrievalResponse
from backend.models.outcome import OutcomeCreate
from backend.services.hindsight_service import HindsightService, HindsightServiceError
from backend.services.incident_service import IncidentService
from backend.services.llm_service import LLMService
from backend.agents.incident_agent import IncidentAgent
from backend.agents.reasoning_agent import LearningAgent, ReasoningAgent
from backend.services.hindsight_service import HindsightServiceError


class RetainMemoryRequest(BaseModel):
    content: str
    metadata: dict[str, Any] = {}


class ReflectMemoryRequest(BaseModel):
    query: str


app = FastAPI(title=settings.PROJECT_NAME, version=settings.VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

hindsight = HindsightService()
incident_service = IncidentService(hindsight)
llm_service = LLMService()
agent = IncidentAgent(incident_service, llm_service)
reasoning_agent = ReasoningAgent(incident_service, llm_service)
learning_agent = LearningAgent(incident_service, llm_service)


@app.get("/health")
async def health() -> dict[str, Any]:
    return await hindsight.health()


@app.post(f"{settings.API_V1_STR}/incidents", response_model=Incident)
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


@app.get(f"{settings.API_V1_STR}/incidents/{{incident_id}}", response_model=Incident)
async def get_incident(incident_id: str) -> Incident:
    raise HTTPException(status_code=404, detail="Incident not found in scaffold")


@app.post(f"{settings.API_V1_STR}/agent/analyze", response_model=AgentAnalysisResponse)
async def analyze_incident(request: AgentAnalysisRequest) -> AgentAnalysisResponse:
    return await agent.analyze(request)


@app.post(f"{settings.API_V1_STR}/agent/chat", response_model=AgentChatResponse)
async def chat_agent(request: AgentChatRequest) -> AgentChatResponse:
    return await agent.chat(request)


@app.get(
    f"{settings.API_V1_STR}/incidents/{{incident_id}}/memory",
    response_model=MemoryRetrievalResponse,
)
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


@app.post(f"{settings.API_V1_STR}/incidents/{{incident_id}}/outcome")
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


@app.post(f"{settings.API_V1_STR}/memory/retain")
async def retain_memory(payload: RetainMemoryRequest) -> dict[str, Any]:
    try:
        result = await hindsight.retain(payload.content, metadata=payload.metadata)
    except HindsightServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return result


@app.post(f"{settings.API_V1_STR}/memory/reflect")
async def reflect_memory(payload: ReflectMemoryRequest) -> dict[str, Any]:
    try:
        result = await hindsight.reflect(payload.query)
    except HindsightServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return result


@app.post(f"{settings.API_V1_STR}/evaluation/compare")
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
