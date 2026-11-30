from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.user import User
from app.schemas import ParseReportRequest, ParseReportResponse
from app.services.ai_service import parse_report_text

router = APIRouter()


@router.post("/parse-report", response_model=ParseReportResponse)
def parse_report(
    request: ParseReportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Parse natural language text into structured operational report data.
    Used for Wispr Flow voice dictation input processing.
    """
    result = parse_report_text(request.text, current_user.store_id, current_user.department_id)
    return result


@router.get("/supported-intents")
def get_supported_intents():
    """Return list of supported report intents for frontend reference"""
    from app.schemas import ReportType
    return {
        "intents": [
            {"value": rt.value, "label": rt.value.replace("_", " ").title()}
            for rt in ReportType
        ]
    }