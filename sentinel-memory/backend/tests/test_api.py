import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_health() -> None:
    with patch("backend.main.hindsight.health", new_callable=AsyncMock, return_value={"status": "ok"}):
        response = client.get("/health")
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
    with patch("backend.main.agent.analyze", new_callable=AsyncMock, return_value={
        "incident_id": "INC-001",
        "risk": "HIGH",
        "attack_type": "PowerShell",
        "entities": ["WS-104", "admin-service"],
        "indicators": ["encoded PowerShell"],
        "similar_incidents": [],
        "recommendations": [],
        "reasoning": "Scaffold reasoning.",
        "timestamp": "2026-01-01T00:00:00Z",
    }):
        response = client.post("/api/v1/agent/analyze", json={"incident_id": "INC-001"})
    assert response.status_code == 200
    data = response.json()
    assert data["incident_id"] == "INC-001"
    assert "recommendations" in data
