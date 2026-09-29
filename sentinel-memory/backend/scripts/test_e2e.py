import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

from backend.main import app
from backend.services.hindsight_service import HindsightService
from backend.services.incident_service import IncidentService
from backend.agents.incident_agent import IncidentAgent
from backend.models.incident import IncidentCreate

client = TestClient(app)


def test_frontend_pages() -> None:
    pages = ["/", "/index.html"]
    for page in pages:
        response = client.get(page)
        assert response.status_code == 200, f"Page {page} failed: {response.status_code}"
        print(f"Page {page}: OK")


def test_create_and_analyze_incident() -> None:
    with patch("backend.api.agent.agent.analyze", new_callable=AsyncMock, return_value={
        "incident_id": "INC-E2E",
        "risk": "HIGH",
        "attack_type": "PowerShell",
        "entities": ["WS-E2E", "e2e-user"],
        "indicators": ["encoded PowerShell"],
        "similar_incidents": [],
        "recommendations": [
            {
                "action": "Isolate endpoint",
                "priority": 1,
                "reason": "E2E recommendation",
                "historical_evidence": [],
                "confidence": 0.9,
            }
        ],
        "reasoning": "E2E reasoning",
        "timestamp": "2026-01-01T00:00:00Z",
    }):
        payload = {
            "title": "E2E test incident",
            "description": "End-to-end test incident description",
            "severity": "HIGH",
            "attack_type": "PowerShell",
            "asset": "WS-E2E",
            "user": "e2e-user",
            "indicators": ["encoded PowerShell"],
        }
        response = client.post("/api/v1/incidents", json=payload)
        assert response.status_code == 200
        incident = response.json()
        assert incident["title"] == payload["title"]

        analysis_response = client.post("/api/v1/agent/analyze", json={"incident_id": incident["id"]})
        assert analysis_response.status_code == 200
        analysis = analysis_response.json()
        assert "recommendations" in analysis
        print("Create and analyze incident: OK")


def test_memory_visualization() -> None:
    response = client.get("/api/v1/memory/visualization")
    assert response.status_code == 200
    data = response.json()
    assert "stats" in data
    assert "timeline" in data
    assert "lessons" in data
    print("Memory visualization: OK")


def test_learning_loop() -> None:
    with patch("backend.api.incidents.incident_service.record_outcome_and_retain", new_callable=AsyncMock, return_value={"success": True}) as retain_mock:
        with patch("backend.api.incidents.learning_agent.extract_lesson", new_callable=AsyncMock, return_value="E2E lesson") as lesson_mock:
            outcome = {
                "action": "endpoint isolation",
                "result": "failed",
                "success": False,
                "notes": "Attacker continued via valid service token.",
                "lesson": "Combine isolation with token revocation for service account compromises.",
            }
            response = client.post("/api/v1/incidents/INC-001/outcome", json=outcome)
    assert response.status_code == 200
    data = response.json()
    assert data["incident_id"] == "INC-001"
    assert "lesson" in data
    retain_mock.assert_awaited_once()
    lesson_mock.assert_awaited_once()
    print("Learning loop: OK")


def test_health() -> None:
    response = client.get("/api/v1/health")
    print(f"Health status: {response.status_code}, body: {response.text}")
    assert response.status_code == 200, f"Health failed: {response.status_code} {response.text}"


def run_tests() -> None:
    print("Running end-to-end tests...")
    test_health()
    test_frontend_pages()
    test_create_and_analyze_incident()
    test_memory_visualization()
    test_learning_loop()
    print("\nAll end-to-end tests passed!")


if __name__ == "__main__":
    run_tests()
