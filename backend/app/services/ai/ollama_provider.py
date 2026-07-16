"""Ollama Provider - 本地模型回退"""

import httpx
from typing import AsyncGenerator

from app.services.ai.base import BaseAIProvider
from app.core.config import settings


class OllamaProvider(BaseAIProvider):
    def __init__(self):
        self.base_url = settings.ollama_base_url.rstrip('/')
        self.model = settings.ollama_model

    async def chat(self, messages: list[dict], **kwargs) -> str:
        async with httpx.AsyncClient(timeout=120) as client:
            resp = await client.post(
                f"{self.base_url}/api/chat",
                json={"model": self.model, "messages": messages, "stream": False},
            )
            data = resp.json()
            return data.get("message", {}).get("content", "")

    async def stream(self, messages: list[dict], **kwargs) -> AsyncGenerator[str, None]:
        async with httpx.AsyncClient(timeout=120) as client:
            async with client.stream(
                "POST",
                f"{self.base_url}/api/chat",
                json={"model": self.model, "messages": messages, "stream": True},
            ) as resp:
                async for line in resp.aiter_lines():
                    import json
                    try:
                        chunk = json.loads(line)
                        if chunk.get("message", {}).get("content"):
                            yield chunk["message"]["content"]
                    except (json.JSONDecodeError, KeyError):
                        continue

    def get_name(self) -> str:
        return "ollama"
