from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class AgentAnalysisRequest(BaseModel):
    incident_id: str


class AgentAnalysisResponse(BaseModel):
    incident_id: str
    risk: str
    attack_type: Optional[str] = None
    entities: list[str] = []
    indicators: list[str] = []
    similar_incidents: list[dict] = []
    recommendations: list[dict] = []
    reasoning: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class AgentChatRequest(BaseModel):
    message: str
    incident_id: Optional[str] = None
    history: list[dict] = []


class AgentChatResponse(BaseModel):
    response: str
    sources: list[str] = []
    timestamp: datetime = Field(default_factory=datetime.utcnow)
