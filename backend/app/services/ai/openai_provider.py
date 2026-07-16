"""OpenAI Provider - 使用OpenAI API"""

from typing import AsyncGenerator

from openai import AsyncOpenAI

from app.services.ai.base import BaseAIProvider
from app.core.config import settings


class OpenAIProvider(BaseAIProvider):
    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)
        self.model = settings.openai_model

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
        return "openai"
