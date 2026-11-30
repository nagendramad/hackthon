import json
import re
from typing import Dict, List, Optional
from decimal import Decimal
from datetime import datetime

from app.schemas import (
    AIExtractedData,
    ReportType,
    TaskPriority,
    ParseReportResponse,
)


# Mock AI service - in production, this would call an LLM API
async def parse_report_with_llm(text: str, store_id: int, department_id: Optional[int]) -> Dict:
    """
    Simulates LLM-based intent classification and entity extraction.
    In production, replace with actual OpenAI/Anthropic API call.
    """
    text_lower = text.lower()
    
    # Intent classification based on keywords
    intent = ReportType.GENERAL_ISSUE
    missing_fields = []
    
    # Goods discrepancy keywords
    if any(kw in text_lower for kw in ["received", "invoice", "shortage", "missing", "discrepancy", "delivery", "supplier"]):
        intent = ReportType.GOODS_DISCREPANCY
    
    # Damage/Expiry keywords
    elif any(kw in text_lower for kw in ["damaged", "damage", "broken", "expired", "expiry", "spoiled", "rotten"]):
        if "expired" in text_lower or "expiry" in text_lower:
            intent = ReportType.EXPIRY_REPORT
        else:
            intent = ReportType.DAMAGE_REPORT
    
    # Maintenance keywords
    elif any(kw in text_lower for kw in ["freezer", "fridge", "cooler", "ac", "air condition", "light", "broken", "not working", "repair", "maintenance", "equipment", "machine"]):
        intent = ReportType.MAINTENANCE_REPORT
    
    # Replenishment keywords
    elif any(kw in text_lower for kw in ["empty", "low stock", "replenish", "restock", "shelf", "aisle", "out of stock"]):
        intent = ReportType.REPLENISHMENT_REQUEST
    
    # Shift handover keywords
    elif any(kw in text_lower for kw in ["handover", "shift", "handoff", "next shift", "incoming", "outgoing"]):
        intent = ReportType.GENERAL_ISSUE  # Will be handled separately
    
    # Extract quantities
    quantities = re.findall(r'\b(\d+(?:\.\d+)?)\s*(cartons?|boxes?|packets?|bottles?|cans?|units?|pieces?|kg|kgs|liters?|ltrs?)\b', text_lower)
    
    # Extract product names (simple approach - look for common product patterns)
    product = None
    if "cooking oil" in text_lower or "oil" in text_lower:
        product = "Cooking Oil"
    elif "biscuit" in text_lower:
        product = "Biscuit packets"
    elif "milk" in text_lower:
        product = "Milk"
    elif "bread" in text_lower:
        product = "Bread"
    
    # Extract location/aisle
    location = None
    aisle_match = re.search(r'aisle\s*(\d+)', text_lower)
    if aisle_match:
        location = f"Aisle {aisle_match.group(1)}"
    elif "dairy" in text_lower:
        location = "Dairy Section"
    elif "freezer" in text_lower:
        location = "Freezer Section"
    
    # Extract quantities for goods discrepancy
    expected_qty = None
    received_qty = None
    
    # Pattern: "expected X but received Y" or "invoice says X but got Y"
    exp_recv = re.search(r'(?:expected|invoice|ordered).*?(\d+).*?(?:received|got|got).*?(\d+)', text_lower)
    if exp_recv:
        expected_qty = Decimal(exp_recv.group(1))
        received_qty = Decimal(exp_recv.group(2))
    
    # Supplier name
    supplier = None
    supplier_match = re.search(r'(?:from|supplier)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)', text)
    if supplier_match:
        supplier = supplier_match.group(1)
    
    # Equipment name
    equipment = None
    if "freezer" in text_lower:
        equipment = "Freezer"
    elif "fridge" in text_lower:
        equipment = "Refrigerator"
    elif "ac" in text_lower or "air condition" in text_lower:
        equipment = "Air Conditioner"
    
    # Priority detection
    priority = TaskPriority.NORMAL
    if any(kw in text_lower for kw in ["urgent", "critical", "emergency", "immediately", "asap"]):
        priority = TaskPriority.URGENT
    elif any(kw in text_lower for kw in ["high priority", "important", "serious"]):
        priority = TaskPriority.HIGH
    
    # Determine missing fields based on intent
    if intent == ReportType.GOODS_DISCREPANCY:
        if not product:
            missing_fields.append("product")
        if expected_qty is None:
            missing_fields.append("expected_quantity")
        if received_qty is None:
            missing_fields.append("received_quantity")
        if not supplier:
            missing_fields.append("supplier_name")
    
    elif intent in [ReportType.DAMAGE_REPORT, ReportType.EXPIRY_REPORT]:
        if not product:
            missing_fields.append("product")
        if not quantities:
            missing_fields.append("quantity")
        if not location:
            missing_fields.append("location")
    
    elif intent == ReportType.MAINTENANCE_REPORT:
        if not equipment:
            missing_fields.append("equipment_name")
        if not location:
            missing_fields.append("location")
    
    elif intent == ReportType.REPLENISHMENT_REQUEST:
        if not product:
            missing_fields.append("product")
        if not location:
            missing_fields.append("location")
    
    return {
        "intent": intent,
        "product": product,
        "quantity": Decimal(str(quantities[0][0])) if quantities else None,
        "unit": quantities[0][1] if quantities else None,
        "location": location,
        "department": None,  # Will be filled from user context
        "issue_type": "Damaged" if intent == ReportType.DAMAGE_REPORT else ("Expired" if intent == ReportType.EXPIRY_REPORT else None),
        "priority": priority,
        "missing_fields": missing_fields,
        "requires_confirmation": len(missing_fields) == 0,
        "expected_quantity": expected_qty,
        "received_quantity": received_qty,
        "supplier_name": supplier,
        "invoice_number": None,
        "equipment_name": equipment,
        "handover_summary": None,
        "pending_items": None,
    }


def parse_report_text(text: str, store_id: int, department_id: Optional[int]) -> Dict:
    """
    Main entry point for AI report parsing.
    Returns structured extraction result for frontend review.
    """
    import asyncio
    
    # Run async function
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    
    result = loop.run_until_complete(parse_report_with_llm(text, store_id, department_id))
    
    # Add department from user context
    if department_id:
        from app.models.user import Department
        from app.core.database import SessionLocal
        db = SessionLocal()
        try:
            dept = db.query(Department).filter(Department.id == department_id).first()
            if dept:
                result["department"] = dept.department_name
        finally:
            db.close()
    
    return {
        "success": True,
        "extracted": result,
        "error": None,
        "original_text": text,
    }