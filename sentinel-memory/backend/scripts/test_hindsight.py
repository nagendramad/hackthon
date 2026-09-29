import asyncio
import os
import sys

from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from dotenv import load_dotenv
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)
print("Loaded .env from:", env_path)
print("API_KEY:", os.getenv("HINDSIGHT_API_KEY"))
print("ORG_ID:", os.getenv("HINDSIGHT_ORG_ID"))
print("BANK_ID:", os.getenv("HINDSIGHT_BANK_ID"))
print("BASE_URL:", os.getenv("HINDSIGHT_BASE_URL"))

from backend.services.hindsight_service import HindsightService


async def main() -> None:
    service = HindsightService()

    print("\n--- HEALTH ---")
    health = await service.health()
    print(health)

    print("\n--- RETAIN ---")
    retain_result = await service.retain(
        "Incident INC-001: An encoded PowerShell command was detected on workstation WS-104. "
        "The affected account was a service account. Endpoint isolation was attempted but failed "
        "because an active service token remained valid. Revoking the service token resolved the incident. "
        "Lesson: for similar incidents, endpoint isolation alone may be insufficient.",
        metadata={
            "incident_id": "INC-001",
            "attack_type": "PowerShell",
            "asset": "WS-104",
            "user": "admin-service",
        },
    )
    print(retain_result)

    print("\n--- RECALL ---")
    recall_results = await service.recall(
        "Previous incidents involving PowerShell and compromised service accounts",
        top_k=5,
    )
    print(recall_results)

    print("\n--- REFLECT ---")
    reflect_result = await service.reflect(
        "What should we learn from previous PowerShell incidents involving compromised service accounts?"
    )
    print(reflect_result)


if __name__ == "__main__":
    asyncio.run(main())
