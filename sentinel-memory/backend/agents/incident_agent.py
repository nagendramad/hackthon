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
        incident = await self._load_incident(request.incident_id)
        analysis = await self.incidents.analyze(incident)
        memories = await self.incidents.retrieve_memories(incident, top_k=10)

        reflected = {}
        if memories:
            query = self._build_reflect_query(incident)
            try:
                reflected = await self.incidents.hindsight.reflect(query)
            except Exception:
                reflected = {}

        recommendations = self._generate_recommendations(incident, memories, reflected)
        reasoning = self._build_reasoning(incident, memories, recommendations, reflected)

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
                    "relevance_score": m.get("scores", {}).get("final"),
                }
                for m in memories[:5]
            ],
            recommendations=recommendations,
            reasoning=reasoning,
        )

    async def chat(self, request: AgentChatRequest) -> AgentChatResponse:
        context = {"incident_id": request.incident_id} if request.incident_id else {}
        memories = await self.incidents.retrieve_memories(context, top_k=5)

        memory_context = "\n".join(m.get("content", "") for m in memories)
        query = request.message or "Summarize relevant historical memory."

        reflected = {}
        try:
            reflected = await self.incidents.hindsight.reflect(query)
        except Exception:
            reflected = {}

        answer = reflected.get("text") if isinstance(reflected, dict) else str(reflected)
        if not answer:
            answer = (
                "No synthesized memory insight was available for this question. "
                "I can still help investigate the current incident using available context."
            )

        return AgentChatResponse(
            response=answer,
            sources=[m.get("id", "") for m in memories],
        )

    async def _load_incident(self, incident_id: str) -> dict[str, object]:
        return {"incident_id": incident_id}

    def _build_reflect_query(self, incident: dict[str, object]) -> str:
        parts = []
        if incident.get("attack_type"):
            parts.append(f"{incident['attack_type']} incident")
        if incident.get("asset"):
            parts.append(f"involving asset {incident['asset']}")
        if incident.get("user"):
            parts.append(f"and user {incident['user']}")
        if incident.get("description"):
            parts.append(f"Context: {incident['description']}")
        parts.append("What actions previously worked, failed, and what lessons apply?")
        return " ".join(parts)

    def _generate_recommendations(
        self,
        incident: dict[str, object],
        memories: list[dict[str, object]],
        reflected: dict[str, object],
    ) -> list[dict[str, object]]:
        recommendations: list[dict[str, object]] = []
        seen_actions = set()

        for memory in memories:
            text = memory.get("text") or memory.get("content") or ""
            metadata = memory.get("metadata") or {}
            action = metadata.get("action")
            success = metadata.get("success")
            result = metadata.get("result")
            incident_id = metadata.get("incident_id")

            if not action:
                continue

            normalized_action = str(action).strip().lower()
            if normalized_action in seen_actions:
                continue
            seen_actions.add(normalized_action)

            reason_parts = []
            if incident_id:
                reason_parts.append(f"Referenced in {incident_id}.")
            if result:
                reason_parts.append(f"Previous result: {result}.")
            if text:
                reason_parts.append(text)

            confidence = 0.6 if success is True else 0.5 if success is False else 0.55

            recommendations.append(
                {
                    "action": str(action),
                    "priority": 2 if success is True else 3,
                    "reason": " ".join(reason_parts) if reason_parts else "Suggested based on historical memory.",
                    "historical_evidence": [text] if text else [],
                    "confidence": confidence,
                }
            )

        if not recommendations:
            recommendations.append(
                {
                    "action": "Investigate incident further",
                    "priority": 3,
                    "reason": "No historical memory available.",
                    "historical_evidence": [],
                    "confidence": 0.4,
                }
            )

        recommendations.sort(key=lambda item: (item.get("priority", 5), -float(item.get("confidence", 0))))
        return recommendations

    def _build_reasoning(
        self,
        incident: dict[str, object],
        memories: list[dict[str, object]],
        recommendations: list[dict[str, object]],
        reflected: dict[str, object],
    ) -> str:
        reasoning_parts = []

        if reflected.get("text"):
            reasoning_parts.append(reflected["text"])
        else:
            reasoning_parts.append(
                "Hindsight reflection did not return a synthesized answer in this run."
            )

        if memories:
            reasoning_parts.append(
                f"Retrieved {len(memories)} relevant historical memories."
            )
        else:
            reasoning_parts.append(
                "No directly relevant historical memories were retrieved."
            )

        if recommendations:
            actions = ", ".join(item.get("action", "unknown") for item in recommendations[:5])
            reasoning_parts.append(f"Top candidate actions: {actions}.")
        else:
            reasoning_parts.append("No actionable recommendations were generated from available memory.")

        return " ".join(reasoning_parts)
