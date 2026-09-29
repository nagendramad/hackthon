from typing import Any

from backend.services.hindsight_service import HindsightService


class IncidentService:
    def __init__(self, hindsight: HindsightService) -> None:
        self.hindsight = hindsight

    async def analyze(self, incident: dict[str, Any]) -> dict[str, Any]:
        return {
            "attack_type": incident.get("attack_type"),
            "severity": incident.get("severity"),
            "entities": [
                incident.get("asset"),
                incident.get("user"),
            ],
            "indicators": incident.get("indicators", []),
        }

    async def retrieve_memories(self, incident: dict[str, Any], top_k: int = 10) -> list[dict[str, Any]]:
        query_parts = []
        if incident.get("attack_type"):
            query_parts.append(incident["attack_type"])
        if incident.get("description"):
            query_parts.append(incident["description"])
        if incident.get("asset"):
            query_parts.append(f"asset {incident['asset']}")
        if incident.get("user"):
            query_parts.append(f"user {incident['user']}")

        query = " ".join(query_parts) or "cybersecurity incident"
        return await self.hindsight.recall(query, top_k=top_k, context=incident)

    async def record_outcome_and_retain(self, incident_id: str, outcome: dict[str, Any]) -> dict[str, Any]:
        lesson = outcome.get("lesson")
        if not lesson:
            return {}

        memory = {
            "incident_id": incident_id,
            "type": "lesson",
            "content": lesson,
            "metadata": {
                "action": outcome.get("action"),
                "result": outcome.get("result"),
                "success": outcome.get("success"),
            },
        }
        return await self.hindsight.retain(memory)
