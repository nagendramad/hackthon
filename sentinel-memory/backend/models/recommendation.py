from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class RecommendationBase(BaseModel):
    action: str
    priority: int = Field(..., ge=1, le=5)
    reason: str
    historical_evidence: list[str] = []
    confidence: float = Field(..., ge=0.0, le=1.0)


class RecommendationCreate(RecommendationBase):
    incident_id: str


class Recommendation(RecommendationBase):
    id: str
    incident_id: str
    status: str = "PENDING"
    created_at: datetime

    class Config:
        from_attributes = True
