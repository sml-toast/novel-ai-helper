"""AI 提供商管理 API"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.ai_api_provider import AIApiProvider

router = APIRouter()


class ProviderCreate(BaseModel):
    name: str
    display_name: str
    provider_type: str = "openai_compatible"
    base_url: str
    api_key: Optional[str] = None
    model: str = "gpt-4o"
    is_active: int = 1


class ProviderUpdate(BaseModel):
    display_name: Optional[str] = None
    base_url: Optional[str] = None
    api_key: Optional[str] = None
    model: Optional[str] = None
    is_active: Optional[int] = None


@router.get("/providers")
async def list_providers(session: AsyncSession = Depends(get_session)):
    stmt = select(AIApiProvider).order_by(AIApiProvider.id)
    result = await session.execute(stmt)
    items = result.scalars().all()
    return [
        {
            "id": i.id,
            "name": i.name,
            "display_name": i.display_name,
            "provider_type": i.provider_type,
            "base_url": i.base_url,
            "model": i.model,
            "is_active": i.is_active,
            "has_key": bool(i.api_key),
            "created_at": i.created_at.isoformat() if i.created_at else None,
        }
        for i in items
    ]


@router.post("/providers", status_code=201)
async def create_provider(data: ProviderCreate, session: AsyncSession = Depends(get_session)):
    existing = await session.execute(select(AIApiProvider).where(AIApiProvider.name == data.name))
    if existing.scalar_one_or_none():
        raise HTTPException(409, "Provider already exists")
    p = AIApiProvider(**data.model_dump())
    session.add(p)
    await session.commit()
    await session.refresh(p)
    return {"id": p.id, **data.model_dump()}


@router.get("/providers/{provider_id}")
async def get_provider(provider_id: int, session: AsyncSession = Depends(get_session)):
    p = await session.get(AIApiProvider, provider_id)
    if not p:
        raise HTTPException(404, "Provider not found")
    return {
        "id": p.id, "name": p.name, "display_name": p.display_name,
        "provider_type": p.provider_type, "base_url": p.base_url,
        "model": p.model, "is_active": p.is_active, "has_key": bool(p.api_key),
    }


@router.put("/providers/{provider_id}")
async def update_provider(provider_id: int, data: ProviderUpdate, session: AsyncSession = Depends(get_session)):
    p = await session.get(AIApiProvider, provider_id)
    if not p:
        raise HTTPException(404, "Provider not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    await session.commit()
    return {"message": "updated"}


@router.delete("/providers/{provider_id}", status_code=204)
async def delete_provider(provider_id: int, session: AsyncSession = Depends(get_session)):
    p = await session.get(AIApiProvider, provider_id)
    if not p:
        raise HTTPException(404, "Provider not found")
    await session.delete(p)
    await session.commit()