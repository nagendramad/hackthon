from backend.services.incident_service import IncidentService
from backend.services.llm_service import LLMService


class ReasoningAgent:
    def __init__(self, incidents: IncidentService, llm: LLMService) -> None:
        self.incidents = incidents
        self.llm = llm

    async def reason(self, incident: dict[str, object], memories: list[dict[str, object]]) -> str:
        if not memories:
            return "No historical memory was available for reasoning."

        query = (
            f"Given incident: {incident}. "
            "Using these historical memories, what is the most likely effective response and why?"
        )
        try:
            reflected = await self.incidents.hindsight.reflect(query)
            if isinstance(reflected, dict) and reflected.get("text"):
                return reflected["text"]
        except Exception:
            pass

        texts = [m.get("text") or m.get("content") or "" for m in memories[:5]]
        return " | ".join(texts)


class LearningAgent:
    def __init__(self, incidents: IncidentService, llm: LLMService) -> None:
        self.incidents = incidents
        self.llm = llm

    async def extract_lesson(self, incident_id: str, outcome: dict[str, object]) -> str:
        action = outcome.get("action", "unknown action")
        success = outcome.get("success")
        result = outcome.get("result")
        notes = outcome.get("notes") or ""
        base_lesson = outcome.get("lesson")

        if base_lesson:
            lesson = str(base_lesson)
        else:
            outcome_label = "succeeded" if success else "failed"
            lesson = (
                f"For incident {incident_id}, {action} {outcome_label}. "
                f"Result: {result or 'not specified'}. "
                f"Notes: {notes or 'none'}."
            )
            if success:
                lesson += " Repeat this approach for similar future incidents."
            else:
                lesson += " Avoid relying solely on this approach without additional controls."

        await self.incidents.hindsight.retain(
            content=lesson,
            metadata={
                "incident_id": incident_id,
                "action": action,
                "result": result,
                "success": success,
                "type": "lesson",
            },
        )
        return lesson
