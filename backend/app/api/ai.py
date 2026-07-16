"""AI功能路由 - 对话、构思、冲突检查、版权审查等"""

import json
from typing import Optional, List
from pydantic import BaseModel, Field

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.chapter import Chapter
from app.schemas import (
    AIChatRequest,
    AIChatResponse,
    AIIdeationRequest,
    AIConflictCheckRequest,
    AICopyrightCheckRequest,
    AIPersonifyRequest,
    AIFrameworkExtractRequest,
    AIStoryboardRequest,
)
from app.services.ai_service import ai_chat, ai_stream_chat, SYSTEM_PROMPTS

router = APIRouter()


@router.post("/chat", response_model=AIChatResponse)
async def chat(data: AIChatRequest, session: AsyncSession = Depends(get_session)):
    """AI对话"""
    content, provider = await ai_chat(
        data.project_id, data.message, data.chapter_id, data.context, data.provider, session,
    )
    return AIChatResponse(content=content, provider=provider)


@router.post("/chat/stream")
async def chat_stream(data: AIChatRequest, session: AsyncSession = Depends(get_session)):
    """AI对话 - SSE流式响应"""
    gen = ai_stream_chat(
        data.project_id, data.message, data.chapter_id, data.provider,
    )
    return StreamingResponse(gen, media_type="text/event-stream")


@router.post("/ideate", response_model=AIChatResponse)
async def ideate(data: AIIdeationRequest, session: AsyncSession = Depends(get_session)):
    """AI构思 - 章节创意、情节建议"""
    from app.db.session import AsyncSessionLocal
    from app.models.system_config import SystemConfig
    from app.services.ai_service import get_provider

    # Read provider config from DB
    async with AsyncSessionLocal() as cfg_session:
        keys = ["ai_provider", "custom_base_url", "custom_api_key", "custom_model"]
        result = await cfg_session.execute(
            select(SystemConfig).where(SystemConfig.key.in_(keys))
        )
        cfg = {}
        for item in result.scalars().all():
            cfg[item.key] = item.value

    provider_name = data.provider or cfg.get("ai_provider", "openai")
    api_key = base_url = model = None
    if provider_name == "openai_compatible":
        api_key = cfg.get("custom_api_key", "")
        base_url = cfg.get("custom_base_url", "")
        model = cfg.get("custom_model", "")

    p = get_provider(provider_name, api_key=api_key, base_url=base_url, model=model)
    system = {"role": "system", "content": SYSTEM_PROMPTS["ideation"]}

    # Build context from project
    project = await session.get(__import__('app.models.project', fromlist=['Project']).Project, data.project_id)
    context_parts = []
    if project:
        if project.outline:
            context_parts.append(f"大纲: {project.outline}")
        if project.world_building:
            context_parts.append(f"世界观: {project.world_building}")

    # Get chapter content if specified
    chapter_content = ""
    if data.chapter_id:
        ch = await session.get(Chapter, data.chapter_id)
        if ch:
            chapter_content = ch.content[:2000]  # Limit context size

    user_prompt = f"模式: {data.mode}\n\n"
    if context_parts:
        user_prompt += f"项目背景:\n{' '.join(context_parts)}\n\n"
    if chapter_content:
        user_prompt += f"当前章节内容:\n{chapter_content}\n\n"
    user_prompt += f"提示: {data.prompt}"

    messages = [system, {"role": "user", "content": user_prompt}]
    content = await p.chat(messages)
    return AIChatResponse(content=content, provider=p.get_name())


@router.post("/check-conflicts", response_model=AIChatResponse)
async def check_conflicts(data: AIConflictCheckRequest, session: AsyncSession = Depends(get_session)):
    """情节冲突检查"""
    from app.services.ai_service import get_provider

    p = get_provider()
    system = {"role": "system", "content": SYSTEM_PROMPTS["conflict_check"]}

    # Collect chapter contents
    contents = []
    for cid in data.chapter_ids:
        ch = await session.get(Chapter, cid)
        if ch:
            contents.append(f"第{ch.order_num}章《{ch.title}》:\n{ch.content[:1500]}")

    user_prompt = "请检查以下章节内容中的逻辑冲突：\n\n" + "\n---\n".join(contents)
    if data.context:
        user_prompt += f"\n\n额外上下文: {data.context}"

    messages = [system, {"role": "user", "content": user_prompt}]
    content = await p.chat(messages)
    return AIChatResponse(content=content, provider=p.get_name())


@router.post("/personify", response_model=AIChatResponse)
async def personify(data: AIPersonifyRequest, session: AsyncSession = Depends(get_session)):
    """拟人化处理 - 使对话和叙述更自然"""
    from app.services.ai_service import get_provider

    p = get_provider()
    system = {"role": "system", "content": SYSTEM_PROMPTS["personify"]}
    messages = [
        system,
        {"role": "user", "content": f"风格: {data.style}\n\n待处理内容:\n{data.content}"},
    ]
    content = await p.chat(messages)
    return AIChatResponse(content=content, provider=p.get_name())


@router.post("/extract-framework", response_model=AIChatResponse)
async def extract_framework(data: AIFrameworkExtractRequest, session: AsyncSession = Depends(get_session)):
    """故事框架提炼"""
    from app.services.ai_service import get_provider

    p = get_provider()
    system = {"role": "system", "content": SYSTEM_PROMPTS["extract_framework"]}

    contents = []
    for cid in data.chapter_ids:
        ch = await session.get(Chapter, cid)
        if ch:
            contents.append(f"第{ch.order_num}章《{ch.title}》:\n{ch.content[:1500]}")

    user_prompt = "请分析以下章节的故事框架：\n\n" + "\n---\n".join(contents)
    messages = [system, {"role": "user", "content": user_prompt}]
    content = await p.chat(messages)
    return AIChatResponse(content=content, provider=p.get_name())


@router.post("/copyright-check", response_model=AIChatResponse)
async def copyright_check(data: AICopyrightCheckRequest, session: AsyncSession = Depends(get_session)):
    """版权警示辅助"""
    from app.services.ai_service import get_provider

    p = get_provider()
    system = {"role": "system", "content": SYSTEM_PROMPTS["copyright_check"]}
    messages = [system, {"role": "user", "content": data.content}]
    content = await p.chat(messages)
    return AIChatResponse(content=content, provider=p.get_name())


@router.post("/storyboard", response_model=AIChatResponse)
async def storyboard(data: AIStoryboardRequest, session: AsyncSession = Depends(get_session)):
    """分镜式同步AI生成剧本"""
    from app.services.ai_service import get_provider

    p = get_provider()
    system = {"role": "system", "content": SYSTEM_PROMPTS["storyboard"]}

    ch = await session.get(Chapter, data.chapter_id)
    if not ch:
        raise HTTPException(404, "Chapter not found")

    user_prompt = f"章节: 《{ch.title}》\n\n内容:\n{ch.content[:3000]}\n\n请生成{data.scene_count}个分镜。"
    messages = [system, {"role": "user", "content": user_prompt}]
    content = await p.chat(messages)
    return AIChatResponse(content=content, provider=p.get_name())


# ==================== Connection Test ====================

class ProviderTestRequest(BaseModel):
    provider_type: str = Field(default="openai_compatible")
    base_url: Optional[str] = None
    api_key: Optional[str] = None
    model: Optional[str] = None


class ProviderTestResponse(BaseModel):
    success: bool
    error: Optional[str] = None
    models: Optional[List[str]] = None


@router.post("/test-connection", response_model=ProviderTestResponse)
async def test_connection(data: ProviderTestRequest):
    """测试 AI 连接并获取可用模型列表"""
    try:
        from openai import AsyncOpenAI

        # OpenAI-compatible providers (openai, openai_compatible)
        if data.provider_type in ("openai", "openai_compatible"):
            client = AsyncOpenAI(
                api_key=data.api_key or "",
                base_url=data.base_url or None,
            )
            # List models only (don't test chat to avoid consuming balance)
            models_resp = await client.models.list()
            model_names = [m.id for m in models_resp.data] if hasattr(models_resp, 'data') else []
            return ProviderTestResponse(success=True, models=model_names)

        # Ollama
        elif data.provider_type == "ollama":
            import httpx
            base = (data.base_url or "http://localhost:11434").rstrip("/")
            async with httpx.AsyncClient(timeout=10) as http:
                tags_resp = await http.get(f"{base}/api/tags")
                tags_resp.raise_for_status()
                model_names = [m["name"] for m in tags_resp.json().get("models", [])]
            return ProviderTestResponse(success=True, models=model_names)

        else:
            return ProviderTestResponse(success=False, error=f"Unsupported provider type: {data.provider_type}")

    except Exception as e:
        return ProviderTestResponse(success=False, error=str(e))
