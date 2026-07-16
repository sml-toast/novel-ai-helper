"""AI Service - 统一AI调用入口，自动选择provider"""

from typing import Any, AsyncGenerator

from app.core.config import settings
from app.services.ai.base import BaseAIProvider


def get_provider(name: str | None = None,
                 api_key: str | None = None,
                 base_url: str | None = None,
                 model: str | None = None) -> BaseAIProvider:
    """获取AI provider实例"""
    provider_name = name or settings.primary_provider
    if provider_name == "ollama":
        from app.services.ai.ollama_provider import OllamaProvider
        return OllamaProvider()
    elif provider_name == "openai_compatible":
        from app.services.ai.openai_compatible_provider import OpenAICompatibleProvider
        return OpenAICompatibleProvider(
            api_key=api_key or settings.openai_api_key or "",
            base_url=base_url or settings.ollama_base_url,
            model=model or settings.ollama_model,
        )
    # Default to OpenAI
    from app.services.ai.openai_provider import OpenAIProvider
    return OpenAIProvider()


# Pre-built prompts for different AI tasks

SYSTEM_PROMPTS = {
    "chat": """你是一个专业的小说创作助手。你了解网络文学的各种类型（玄幻、都市、科幻、历史等），
    能够帮助作者构思情节、润色文字、检查逻辑冲突、设计角色关系。
    回答要简洁实用，不要说废话。""",

    "ideation": """你是一个创意写作顾问，擅长为网络小说提供情节创意、场景设计和角色发展建议。
    请根据用户提供的信息给出具体、有创意的建议。""",

    "conflict_check": """你是一个严谨的情节审查员。请检查以下章节内容是否存在：
    1. 时间线矛盾
    2. 角色行为不一致
    3. 世界观设定冲突
    4. 情节逻辑问题
    请逐条列出发现的问题。""",

    "personify": """你是一个文笔润色专家。请将以下文字处理得更自然、更有代入感：
    - 对话更口语化、符合角色性格
    - 叙述更生动、避免生硬
    - 保持原文意思不变""",

    "extract_framework": """你是一个故事结构分析专家。请从以下章节中提取：
    1. 故事主线
    2. 主要冲突
    3. 角色成长弧线
    4. 伏笔和悬念
    5. 高潮和转折点""",

    "copyright_check": """你是一个版权审查助手。请检查以下内容是否存在：
    1. 可能涉及现实人物的影射
    2. 与已有知名作品的相似情节
    3. 可能涉及版权问题的引用
    4. 敏感内容提示
    只报告需要关注的问题，不要过度警告。""",

    "storyboard": """你是一个剧本改编专家。请将小说章节转换为分镜脚本格式：
    每个分镜包含：场景描述、角色动作、对话、镜头角度、氛围。""",
}


async def ai_chat(project_id: int, message: str, chapter_id: int | None = None,
                  context: str | None = None, provider: str | None = None,
                  session: Any = None) -> tuple[str, str]:
    """AI对话 - 返回(content, provider_name)"""
    # Read dynamic config for openai_compatible provider
    api_key = base_url = model = None
    effective_provider = provider or "openai_compatible"
    if effective_provider == "openai_compatible":
        from app.models.system_config import SystemConfig
        from sqlalchemy import select
        from app.db.session import AsyncSessionLocal
        async with AsyncSessionLocal() as cfg_session:
            keys = ["custom_base_url", "custom_api_key", "custom_model"]
            result = await cfg_session.execute(
                select(SystemConfig).where(SystemConfig.key.in_(keys))
            )
            for item in result.scalars().all():
                if item.key == "custom_base_url": base_url = item.value
                elif item.key == "custom_api_key": api_key = item.value
                elif item.key == "custom_model": model = item.value

    p = get_provider(effective_provider, api_key=api_key, base_url=base_url, model=model)

    system_msg = {"role": "system", "content": SYSTEM_PROMPTS["chat"]}
    user_msg = {"role": "user", "content": message}

    # Auto-read chapter content for context
    chapter_context = ""
    if chapter_id:
        from app.models.chapter import Chapter
        from sqlalchemy import select as sa_select
        _sess = session
        if not _sess:
            from app.db.session import AsyncSessionLocal
            _sess = AsyncSessionLocal()
        try:
            result = await _sess.execute(
                sa_select(Chapter).where(Chapter.project_id == project_id).order_by(Chapter.order_num)
            )
            chapters = result.scalars().all()
            if chapters:
                for ch in chapters:
                    prefix = ">>> " if ch.id == chapter_id else "    "
                    chapter_context += f"{prefix}[{ch.title}] {ch.content[:1500]}\n\n"
        finally:
            if not session and _sess:
                await _sess.close()

    if context or chapter_context:
        ctx_parts = []
        if chapter_context:
            ctx_parts.append(f"项目章节内容:\n{chapter_context}")
        if context:
            ctx_parts.append(f"额外上下文:\n{context}")
        user_msg["content"] = "\n\n".join(ctx_parts) + f"\n\n用户消息:\n{message}"

    messages = [system_msg, user_msg]

    # Load history for context
    from app.models.ai_session import AISession
    from sqlalchemy import select

    _session = session  # use passed-in session if available
    if _session:
        if chapter_id:
            hist = await _session.execute(
                select(AISession.content)
                .where(AISession.project_id == project_id, AISession.chapter_id == chapter_id)
                .order_by(AISession.created_at.desc())
                .limit(20)
            )
        else:
            hist = await _session.execute(
                select(AISession.content)
                .where(AISession.project_id == project_id)
                .order_by(AISession.created_at.desc())
                .limit(10)
            )
        history = [r[0] for r in hist.scalars().all()]
        for h in reversed(history[-6:]):
            messages.insert(-1, {"role": "assistant", "content": h})

    content = await p.chat(messages)

    # Save to history
    if session:
        session.add(AISession(
            project_id=project_id,
            chapter_id=chapter_id,
            role="user",
            content=message,
            provider=p.get_name(),
        ))
        session.add(AISession(
            project_id=project_id,
            chapter_id=chapter_id,
            role="assistant",
            content=content,
            provider=p.get_name(),
        ))
    else:
        from app.db.session import AsyncSessionLocal
        async with AsyncSessionLocal() as session_obj:
            session_obj.add(AISession(
                project_id=project_id,
                chapter_id=chapter_id,
                role="user",
                content=message,
                provider=p.get_name(),
            ))
            session_obj.add(AISession(
                project_id=project_id,
                chapter_id=chapter_id,
                role="assistant",
                content=content,
                provider=p.get_name(),
            ))
            await session_obj.commit()

    return content, p.get_name()


async def ai_stream_chat(project_id: int, message: str, chapter_id: int | None = None,
                         provider: str | None = None,
                         session: Any = None):
    """AI流式对话 - 返回SSE生成器"""
    # Read dynamic config for openai_compatible provider
    api_key = base_url = model = None
    effective_provider = provider or "openai_compatible"
    if effective_provider == "openai_compatible":
        from app.models.system_config import SystemConfig
        from sqlalchemy import select
        from app.db.session import AsyncSessionLocal
        async with AsyncSessionLocal() as cfg_session:
            keys = ["custom_base_url", "custom_api_key", "custom_model"]
            result = await cfg_session.execute(
                select(SystemConfig).where(SystemConfig.key.in_(keys))
            )
            for item in result.scalars().all():
                if item.key == "custom_base_url": base_url = item.value
                elif item.key == "custom_api_key": api_key = item.value
                elif item.key == "custom_model": model = item.value

    p = get_provider(effective_provider, api_key=api_key, base_url=base_url, model=model)

    system_msg = {"role": "system", "content": SYSTEM_PROMPTS["chat"]}
    user_msg = {"role": "user", "content": message}
    messages = [system_msg, user_msg]

    async def generate():
        full_text = ""
        async for token in p.stream(messages):
            full_text += token
            yield f"data: {{\"type\": \"chunk\", \"content\": {json.dumps(token, ensure_ascii=False)}}}\n\n"
        yield f"data: {{\"type\": \"done\", \"content\": {json.dumps(full_text, ensure_ascii=False)}}}\n\n"

        # Save to history
        from app.db.session import AsyncSessionLocal
        from app.models.ai_session import AISession
        session_obj = AsyncSessionLocal()
        await session_obj.add(AISession(
            project_id=project_id, chapter_id=chapter_id,
            role="user", content=message, provider=p.get_name(),
        ))
        await session_obj.add(AISession(
            project_id=project_id, chapter_id=chapter_id,
            role="assistant", content=full_text, provider=p.get_name(),
        ))
        await session_obj.commit()
        await session_obj.close()

    return generate()


import json
