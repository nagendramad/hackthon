from backend.models.agent import (
    AgentAnalysisRequest,
    AgentAnalysisResponse,
    AgentChatRequest,
    AgentChatResponse,
)
from backend.services.incident_service import IncidentService
from backend.services.llm_service import LLMService


class IncidentAgent:
    def __init__(self, incidents: IncidentService, llm: LLMService) -> None:
        self.incidents = incidents
        self.llm = llm

    async def analyze(self, request: AgentAnalysisRequest) -> AgentAnalysisResponse:
        incident = {"incident_id": request.incident_id}
        analysis = await self.incidents.analyze(incident)
        memories = await self.incidents.retrieve_memories(incident)

        recommendations = await self._generate_recommendations(incident, memories)
        reasoning = await self._build_reasoning(incident, memories, recommendations)

        return AgentAnalysisResponse(
            incident_id=request.incident_id,
            risk=analysis.get("severity", "MEDIUM"),
            attack_type=analysis.get("attack_type"),
            entities=analysis.get("entities", []),
            indicators=analysis.get("indicators", []),
            similar_incidents=[
                {
                    "id": m.get("metadata", {}).get("incident_id", m.get("id")),
                    "content": m.get("content"),
                    "relevance_score": m.get("relevance_score"),
                }
                for m in memories
            ],
            recommendations=recommendations,
            reasoning=reasoning,
        )

    async def chat(self, request: AgentChatRequest) -> AgentChatResponse:
        context = {"incident_id": request.incident_id} if request.incident_id else {}
        memories = await self.incidents.retrieve_memories(context, top_k=5)

        user_message = request.message
        memory_context = "\n".join(m.get("content", "") for m in memories)

        response_text = (
            "This is a scaffold response. Wire this to your LLM provider and "
            "include retrieved memory context in the prompt."
        )

        return AgentChatResponse(
            response=response_text,
            sources=[m.get("id", "") for m in memories],
        )

    async def _generate_recommendations(
        self, incident: dict[str, object], memories: list[dict[str, object]]
    ) -> list[dict[str, object]]:
        if not memories:
            return [
                {
                    "action": "Investigate incident further",
                    "priority": 3,
                    "reason": "No historical memory available.",
                    "historical_evidence": [],
                    "confidence": 0.4,
                }
            ]
        return [
            {
                "action": "Review historical memory and validate recommendations",
                "priority": 2,
                "reason": "Memory found but LLM wiring is incomplete.",
                "historical_evidence": [m.get("content", "") for m in memories[:3]],
                "confidence": 0.5,
            }
        ]

    async def _build_reasoning(
        self,
        incident: dict[str, object],
        memories: list[dict[str, object]],
        recommendations: list[dict[str, object]],
    ) -> str:
        return (
            "Reasoning will be generated after wiring the LLM service. "
            f"Retrieved {len(memories)} historical memories and "
            f"{len(recommendations)} candidate recommendations."
        )
