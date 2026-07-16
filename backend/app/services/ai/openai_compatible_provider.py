"""OpenAI 兼容 Provider - 支持自定义 API 端点"""

from typing import AsyncGenerator
from openai import AsyncOpenAI
from app.services.ai.base import BaseAIProvider


class OpenAICompatibleProvider(BaseAIProvider):
    def __init__(self, api_key: str, base_url: str, model: str = "gpt-4o"):
        self.client = AsyncOpenAI(
            api_key=api_key or "dummy",
            base_url=base_url,
        )
        self.model = model
        self._name = f"openai_compatible:{base_url}"

    async def chat(self, messages: list[dict], **kwargs) -> str:
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            **{k: v for k, v in kwargs.items() if k != 'stream'},
        )
        return response.choices[0].message.content or ''

    async def stream(self, messages: list[dict], **kwargs) -> AsyncGenerator[str, None]:
        stream = await self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            stream=True,
            **{k: v for k, v in kwargs.items() if k != 'stream'},
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta
            if delta and delta.content:
                yield delta.content

    def get_name(self) -> str:
        return self._name
