"""AI 模型查询 API - 从供应商 API 获取可用模型列表"""

import logging
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
import httpx
from typing import Optional

from app.db.session import AsyncSessionLocal
from app.models.system_config import SystemConfig
from sqlalchemy import select

router = APIRouter()

logger = logging.getLogger(__name__)


@router.get("/models/list")
async def list_models(provider: str = Query("openai")):
    """从指定供应商查询可用模型列表"""
    cfg = {}
    async with AsyncSessionLocal() as session:
        keys = ["custom_base_url", "custom_api_key", "custom_model",
                "ai_model", "ollama_base_url"]
        result = await session.execute(
            select(SystemConfig).where(SystemConfig.key.in_(keys))
        )
        for item in result.scalars().all():
            cfg[item.key] = item.value

    if provider == "openai":
        api_key = cfg.get("custom_api_key") or ""
        base_url = "https://api.openai.com/v1"
        return await _fetch_models(base_url, api_key)

    elif provider == "openai_compatible":
        api_key = cfg.get("custom_api_key") or ""
        base_url = cfg.get("custom_base_url", "http://localhost:11434/v1").rstrip("/")
        return await _fetch_models(base_url, api_key)

    elif provider == "ollama":
        base_url = cfg.get("ollama_base_url", "http://localhost:11434").rstrip("/")
        return await _fetch_ollama_tags(base_url)

    raise HTTPException(400, f"unsupported provider: {provider}")


async def _fetch_models(base_url: str, api_key: str) -> dict:
    """GET /models 获取模型列表 (OpenAI 兼容)"""
    headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
    try:
        async with httpx.AsyncClient(timeout=10) as c:
            r = await c.get(f"{base_url}/models", headers=headers)
            r.raise_for_status()
            data = r.json()
            models = [m["id"] for m in data.get("data", [])]
            return {"models": sorted(set(models)), "provider": base_url}
    except httpx.HTTPError as e:
        return {"models": [], "provider": base_url, "error": str(e)}


async def _fetch_ollama_tags(base_url: str) -> dict:
    """GET /api/tags 获取 Ollama 模型列表"""
    try:
        async with httpx.AsyncClient(timeout=10) as c:
            r = await c.get(f"{base_url}/api/tags")
            r.raise_for_status()
            data = r.json()
            models = [m["name"] for m in data.get("models", [])]
            return {"models": sorted(set(models)), "provider": "ollama"}
    except httpx.HTTPError as e:
        return {"models": [], "provider": "ollama", "error": str(e)}
