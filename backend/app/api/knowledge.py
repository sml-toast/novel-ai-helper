"""知识库 CRUD 路由（全局+项目级）"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.knowledge import KnowledgeItem
from app.schemas import (
    KnowledgeCreate,
    KnowledgeUpdate,
    KnowledgeResponse,
)

router = APIRouter()

logger = logging.getLogger(__name__)



@router.get("", response_model=List[KnowledgeResponse])
async def list_knowledge(
    project_id: int | None = Query(None),
    category: str | None = Query(None),
    session: AsyncSession = Depends(get_session),
):
    query = select(KnowledgeItem)
    if project_id is not None:
        query = query.where(
            or_(KnowledgeItem.project_id == project_id, KnowledgeItem.project_id.is_(None))
        )
    if category:
        query = query.where(KnowledgeItem.category == category)
    query = query.order_by(KnowledgeItem.updated_at.desc())
    result = await session.execute(query)
    return result.scalars().all()


@router.post("", response_model=KnowledgeResponse, status_code=201)
async def create_knowledge(data: KnowledgeCreate, session: AsyncSession = Depends(get_session)):
    logger.info(f"[knowledge.create] project_id={data.project_id}, title={data.title[:50]}")
    item = KnowledgeItem(**data.model_dump())
    session.add(item)
    await session.commit()
    await session.refresh(item)
    logger.info(f"[knowledge.create] id={item.id}")
    return item


@router.get("/{item_id}", response_model=KnowledgeResponse)
async def get_knowledge(item_id: int, session: AsyncSession = Depends(get_session)):
    item = await session.get(KnowledgeItem, item_id)
    if not item:
        raise HTTPException(404, "Knowledge item not found")
    return item


@router.put("/{item_id}", response_model=KnowledgeResponse)
async def update_knowledge(item_id: int, data: KnowledgeUpdate, session: AsyncSession = Depends(get_session)):
    item = await session.get(KnowledgeItem, item_id)
    if not item:
        raise HTTPException(404, "Knowledge item not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(item, key, val)
    await session.commit()
    await session.refresh(item)
    return item


@router.delete("/{item_id}", status_code=204)
async def delete_knowledge(item_id: int, session: AsyncSession = Depends(get_session)):
    logger.info(f"[knowledge.delete] item_id={item_id}")
    item = await session.get(KnowledgeItem, item_id)
    if not item:
        logger.warning(f"[knowledge.delete] not found: {item_id}")
        raise HTTPException(404, "Knowledge item not found")
    await session.delete(item)
    await session.commit()
    logger.info(f"[knowledge.delete] deleted")
