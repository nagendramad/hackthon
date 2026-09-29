from __future__ import annotations

from typing import Any
import os

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential

from backend.config import settings


class HindsightServiceError(Exception):
    pass


class HindsightService:
    def __init__(self) -> None:
        self.base_url = settings.HINDSIGHT_BASE_URL.rstrip("/")
        self.api_key = settings.HINDSIGHT_API_KEY
        self.org_id = settings.HINDSIGHT_ORG_ID
        self.bank_id = settings.HINDSIGHT_BANK_ID
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    def _url(self, path: str) -> str:
        return f"{self.base_url}/{path.lstrip('/')}"

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=4))
    async def recall(
        self, query: str, *, top_k: int = 10, context: dict[str, Any] | None = None
    ) -> list[dict[str, Any]]:
        async with httpx.AsyncClient(timeout=15) as client:
            payload = {
                "query": query,
                "top_k": top_k,
                "context": context or {},
            }
            resp = await client.post(
                self._url("/v1/memory/recall"),
                json=payload,
                headers=self.headers,
            )
        if resp.status_code != 200:
            raise HindsightServiceError(f"Recall failed: {resp.status_code} {resp.text}")
        return resp.json().get("results", [])

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=4))
    async def retain(self, memory: dict[str, Any]) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=15) as client:
            payload = {
                "org_id": self.org_id,
                "bank_id": self.bank_id,
                "memory": memory,
            }
            resp = await client.post(
                self._url("/v1/memory/retain"),
                json=payload,
                headers=self.headers,
            )
        if resp.status_code not in (200, 201):
            raise HindsightServiceError(f"Retain failed: {resp.status_code} {resp.text}")
        return resp.json()

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=4))
    async def reflect(self, memory_ids: list[str]) -> list[dict[str, Any]]:
        async with httpx.AsyncClient(timeout=15) as client:
            payload = {
                "org_id": self.org_id,
                "bank_id": self.bank_id,
                "memory_ids": memory_ids,
            }
            resp = await client.post(
                self._url("/v1/memory/reflect"),
                json=payload,
                headers=self.headers,
            )
        if resp.status_code != 200:
            raise HindsightServiceError(f"Reflect failed: {resp.status_code} {resp.text}")
        return resp.json().get("insights", [])

    async def health(self) -> dict[str, Any]:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(self._url("/health"), headers=self.headers)
        if resp.status_code == 200:
            return {"status": "ok", "hindsight": resp.json()}
        return {"status": "degraded", "hindsight": {"status_code": resp.status_code}}
