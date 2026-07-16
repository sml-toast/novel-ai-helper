"""MCP 服务器配置 API - 连接外部 MCP 服务"""

import json
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.system_config import SystemConfig

router = APIRouter()


class MCPServerCreate(BaseModel):
    name: str
    url: str
    description: str = ""
    headers: dict = {}
    auth_type: str = "none"  # none, bearer, api_key


class MCPServerUpdate(BaseModel):
    url: str | None = None
    description: str | None = None
    headers: dict | None = None
    auth_type: str | None = None


def _serialize_server(url: str, description: str = "", headers: dict = None, auth_type: str = "none") -> str:
    """序列化为 JSON 字符串"""
    return json.dumps({
        "url": url,
        "description": description,
        "headers": headers or {},
        "auth_type": auth_type,
    })


def _deserialize_server(value: str) -> dict:
    """反序列化 JSON 字符串"""
    try:
        data = json.loads(value)
        return {
            "url": data.get("url", ""),
            "description": data.get("description", ""),
            "headers": data.get("headers", {}),
            "auth_type": data.get("auth_type", "none"),
        }
    except json.JSONDecodeError:
        # 兼容旧格式 (pipe 分隔)
        parts = value.split("|", 1)
        return {
            "url": parts[0] if parts else "",
            "description": parts[1] if len(parts) > 1 else "",
            "headers": {},
            "auth_type": "none",
        }


@router.get("/mcp/servers")
async def list_mcp_servers(session: AsyncSession = Depends(get_session)):
    """列出所有已配置的 MCP 服务器"""
    stmt = select(SystemConfig).where(SystemConfig.category == "mcp").order_by(SystemConfig.key)
    result = await session.execute(stmt)
    items = result.scalars().all()
    return [
        {
            "id": item.id,
            "key": item.key,
            "name": item.key.replace("mcp_server_", ""),
            **_deserialize_server(item.value),
        }
        for item in items
    ]


@router.post("/mcp/servers", status_code=201)
async def create_mcp_server(
    data: MCPServerCreate,
    session: AsyncSession = Depends(get_session),
):
    """添加一个 MCP 服务器连接"""
    key = f"mcp_server_{data.name.lower().replace(' ', '_')}"
    existing = await session.execute(
        select(SystemConfig).where(SystemConfig.key == key)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(409, "MCP server already exists")

    cfg = SystemConfig(
        key=key,
        value=_serialize_server(data.url, data.description, data.headers, data.auth_type),
        category="mcp",
        description=data.description,
    )
    session.add(cfg)
    await session.commit()
    return {"key": key, "name": data.name, **_deserialize_server(cfg.value)}


@router.put("/mcp/servers/{server_key}", status_code=200)
async def update_mcp_server(
    server_key: str,
    data: MCPServerUpdate,
    session: AsyncSession = Depends(get_session),
):
    """更新 MCP 服务器配置"""
    key = f"mcp_server_{server_key}"
    stmt = select(SystemConfig).where(SystemConfig.key == key)
    item = (await session.execute(stmt)).scalar_one_or_none()
    if not item:
        raise HTTPException(404, "MCP server not found")

    current = _deserialize_server(item.value)
    new_url = data.url if data.url is not None else current["url"]
    new_desc = data.description if data.description is not None else current["description"]
    new_headers = data.headers if data.headers is not None else current["headers"]
    new_auth = data.auth_type if data.auth_type is not None else current["auth_type"]

    item.value = _serialize_server(new_url, new_desc, new_headers, new_auth)
    item.description = new_desc
    await session.commit()
    return {"key": key, **_deserialize_server(item.value)}


@router.delete("/mcp/servers/{server_key}", status_code=204)
async def delete_mcp_server(server_key: str, session: AsyncSession = Depends(get_session)):
    """删除一个 MCP 服务器连接"""
    key = f"mcp_server_{server_key}"
    stmt = select(SystemConfig).where(SystemConfig.key == key)
    item = (await session.execute(stmt)).scalar_one_or_none()
    if not item:
        raise HTTPException(404, "MCP server not found")
    await session.delete(item)
    await session.commit()
