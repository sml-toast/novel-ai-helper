"""AI Provider 抽象基类 - 所有AI服务必须实现此接口"""

from abc import ABC, abstractmethod
from typing import AsyncGenerator


class BaseAIProvider(ABC):
    """AI Provider 抽象基类。所有实现必须提供 chat 和 stream 两种模式。"""

    @abstractmethod
    async def chat(self, messages: list[dict], **kwargs) -> str:
        """同步聊天，返回完整响应文本"""
        ...

    @abstractmethod
    async def stream(self, messages: list[dict], **kwargs) -> AsyncGenerator[str, None]:
        """流式聊天，yield 每个token片段"""
        ...

    @abstractmethod
    def get_name(self) -> str:
        """Provider名称标识"""
        ...
