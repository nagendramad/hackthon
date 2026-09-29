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

from backend.services.hindsight_service import HindsightService


async def main() -> None:
    service = HindsightService()
    print("HINDSIGHT_BASE_URL:", service.base_url)
    print("ORG:", service.org_id)
    print("BANK:", service.bank_id)

    health = await service.health()
    print("HEALTH:", health)

    retain_result = await service.retain(
        {
            "incident_id": "INC-001",
            "type": "lesson",
            "content": "Endpoint isolation alone was insufficient for a compromised service account; token revocation was also required.",
            "metadata": {
                "action": "endpoint isolation",
                "result": "failed",
                "success": False,
            },
        }
    )
    print("RETAIN:", retain_result)

    recall_results = await service.recall(
        "PowerShell compromised service account",
        top_k=5,
        context={"incident_id": "INC-001"},
    )
    print("RECALL:", recall_results)

    reflect_insights = await service.reflect(["INC-001"])
    print("REFLECT:", reflect_insights)


if __name__ == "__main__":
    asyncio.run(main())
