from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class OutcomeBase(BaseModel):
    action: str
    result: str
    success: bool
    notes: Optional[str] = None
    lesson: Optional[str] = None


class OutcomeCreate(OutcomeBase):
    incident_id: str


class Outcome(OutcomeBase):
    id: str
    incident_id: str
    timestamp: datetime

    class Config:
        from_attributes = True
