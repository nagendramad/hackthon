from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class MemoryItem(BaseModel):
    id: str
    incident_id: str
    memory_type: str
    content: str
    metadata: dict = {}
    created_at: datetime
    relevance_score: Optional[float] = None


class MemoryRetrievalRequest(BaseModel):
    query: str
    incident_context: dict = {}
    top_k: int = 10


class MemoryRetrievalResponse(BaseModel):
    memories: list[MemoryItem]
    total: int
