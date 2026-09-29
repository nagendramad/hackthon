from typing import Any

from backend.config import settings


class LLMService:
    def __init__(self) -> None:
        self.api_key = settings.LLM_API_KEY
        self.model = settings.LLM_MODEL

    def generate(self, prompt: str, *, temperature: float = 0.2) -> str:
        raise NotImplementedError(
            "LLM generation is not implemented in this scaffold. "
            "Connect your provider here."
        )

    async def agenerate(self, prompt: str, *, temperature: float = 0.2) -> str:
        raise NotImplementedError(
            "Async LLM generation is not implemented in this scaffold."
        )
