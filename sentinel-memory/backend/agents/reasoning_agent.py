from backend.services.incident_service import IncidentService
from backend.services.llm_service import LLMService


class ReasoningAgent:
    def __init__(self, incidents: IncidentService, llm: LLMService) -> None:
        self.incidents = incidents
        self.llm = llm

    async def reason(self, incident: dict[str, object], memories: list[dict[str, object]]) -> str:
        return (
            "ReasoningAgent is a scaffold. Implement LLM-backed reasoning here using "
            "retrieved memories and the current incident context."
        )


class LearningAgent:
    def __init__(self, incidents: IncidentService, llm: LLMService) -> None:
        self.incidents = incidents
        self.llm = llm

    async def extract_lesson(self, outcome: dict[str, object]) -> str:
        return (
            "LearningAgent is a scaffold. Implement lesson extraction here and "
            "call Hindsight retain to store organizational memory."
        )
