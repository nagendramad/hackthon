import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_health() -> None:
    with patch("backend.services.hindsight_service.HindsightService.health", new_callable=AsyncMock, return_value={"status": "ok"}):
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_create_incident() -> None:
    payload = {
        "title": "Test incident",
        "description": "Test description",
        "severity": "HIGH",
        "attack_type": "PowerShell",
        "asset": "WS-104",
        "user": "admin-service",
        "indicators": ["encoded PowerShell"],
    }
    response = client.post("/api/v1/incidents", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Test incident"
    assert data["severity"] == "HIGH"


def test_analyze_incident_scaffold() -> None:
    with patch("backend.api.agent.agent.analyze", new_callable=AsyncMock, return_value={
        "incident_id": "INC-001",
        "risk": "HIGH",
        "attack_type": "PowerShell",
        "entities": ["WS-104", "admin-service"],
        "indicators": ["encoded PowerShell"],
        "similar_incidents": [],
        "recommendations": [
            {
                "action": "Review historical memory and validate recommendations",
                "priority": 2,
                "reason": "Memory found but LLM wiring is incomplete.",
                "historical_evidence": [],
                "confidence": 0.5,
            }
        ],
        "reasoning": "Scaffold reasoning.",
        "timestamp": "2026-01-01T00:00:00Z",
    }):
        response = client.post("/api/v1/agent/analyze", json={"incident_id": "INC-001"})
    assert response.status_code == 200
    data = response.json()
    assert data["incident_id"] == "INC-001"
    assert "recommendations" in data
    assert len(data["recommendations"]) == 1
    assert data["recommendations"][0]["action"] == "Review historical memory and validate recommendations"


def test_record_outcome_retains_lesson() -> None:
    outcome_payload = {
        "action": "endpoint isolation",
        "result": "failed",
        "success": False,
        "notes": "Attacker continued via valid service token.",
        "lesson": "Combine isolation with token revocation for service account compromises.",
    }
    with patch("backend.api.incidents.incident_service.record_outcome_and_retain", new_callable=AsyncMock, return_value={"success": True}) as retain_mock:
        with patch("backend.api.incidents.learning_agent.extract_lesson", new_callable=AsyncMock, return_value=outcome_payload["lesson"]) as lesson_mock:
            response = client.post("/api/v1/incidents/INC-001/outcome", json=outcome_payload)
    assert response.status_code == 200
    data = response.json()
    assert data["incident_id"] == "INC-001"
    assert data["lesson"] == outcome_payload["lesson"]
    retain_mock.assert_awaited_once()
    lesson_mock.assert_awaited_once()


def test_evaluation_compare_memory_modes() -> None:
    with patch("backend.api.agent.agent.analyze", new_callable=AsyncMock, return_value={
        "incident_id": "INC-001",
        "risk": "HIGH",
        "attack_type": "PowerShell",
        "entities": ["WS-104", "admin-service"],
        "indicators": ["encoded PowerShell"],
        "similar_incidents": [],
        "recommendations": [
            {
                "action": "Isolate endpoint and revoke token",
                "priority": 1,
                "reason": "Memory-backed recommendation.",
                "historical_evidence": ["INC-001 lesson"],
                "confidence": 0.9,
            }
        ],
        "reasoning": "Memory-backed reasoning.",
        "timestamp": "2026-01-01T00:00:00Z",
    }):
        response = client.post("/api/v1/evaluation/compare", json={"incident_id": "INC-001"})
    assert response.status_code == 200
    data = response.json()
    assert "memory_off" in data
    assert "memory_on" in data
    assert "recommendations" in data["memory_off"]
    assert "recommendations" in data["memory_on"]
