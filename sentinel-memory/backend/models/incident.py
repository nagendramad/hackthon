from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class IncidentBase(BaseModel):
    title: str
    description: str
    severity: str = Field(..., pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$")
    attack_type: Optional[str] = None
    asset: Optional[str] = None
    user: Optional[str] = None
    indicators: list[str] = []
    status: str = "OPEN"


class IncidentCreate(IncidentBase):
    pass


class Incident(IncidentBase):
    id: str
    timestamp: datetime
    root_cause: Optional[str] = None
    resolution: Optional[str] = None

    class Config:
        from_attributes = True
