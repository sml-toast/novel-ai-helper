"""伏笔跟踪 API - CRUD + AI检测"""

import json
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.foreshadowing import Foreshadowing
from app.models.chapter import Chapter

router = APIRouter()

logger = logging.getLogger(__name__)


def log_request(logger_obj, operation, data, level="INFO"):
    log_func = getattr(logger_obj, level.lower(), logger_obj.info)
    log_func(f"[{operation}] Request: {json.dumps(data, ensure_ascii=False)}")

def log_response(logger_obj, operation, data, level="INFO"):
    log_func = getattr(logger_obj, level.lower(), logger_obj.info)
    log_func(f"[{operation}] Response: {json.dumps(data, ensure_ascii=False)}")



class ForeshadowingCreate(BaseModel):
    title: str
    description: str = ""
    hint_detail: str = ""
    target_detail: str = ""
    category: str = "plot"
    severity: str = "normal"
    chapter_id: Optional[int] = None


class ForeshadowingUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    hint_detail: Optional[str] = None
    target_detail: Optional[str] = None
    category: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = None
    resolved_chapter_id: Optional[int] = None
    resolved_note: Optional[str] = None


@router.get("/foreshadowings")
async def list_foreshadowings(
    project_id: int = Query(...),
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    session: AsyncSession = Depends(get_session),
):
    stmt = select(Foreshadowing).where(Foreshadowing.project_id == project_id)
    if status:
        stmt = stmt.where(Foreshadowing.status == status)
    if category:
        stmt = stmt.where(Foreshadowing.category == category)
    stmt = stmt.order_by(Foreshadowing.created_at.desc())
    result = await session.execute(stmt)
    return result.scalars().all()


@router.post("/foreshadowings", status_code=201)
async def create_foreshadowing(
    project_id: int = Query(...),
    data: ForeshadowingCreate = ...,
    session: AsyncSession = Depends(get_session),
):
    """创建伏笔"""
    # Log operation
    operation_data = {
        "action": "create",
        "project_id": project_id,
        "data": data.model_dump(),
    }
    log_request(logger, "create_foreshadowing", operation_data, "INFO")

    if data.chapter_id:
        ch = await session.get(Chapter, data.chapter_id)
        if not ch or ch.project_id != project_id:
            raise HTTPException(400, "Chapter not found or not in this project")

    f = Foreshadowing(project_id=project_id, **data.model_dump())
    session.add(f)
    await session.commit()
    await session.refresh(f)

    # Log completion
    log_response(logger, "create_foreshadowing", {
        "id": f.id,
        "status": "created",
        "chapter_id": f.chapter_id,
    })

    return f


@router.put("/foreshadowings/{f_id}")
async def update_foreshadowing(
    f_id: int,
    data: ForeshadowingUpdate,
    session: AsyncSession = Depends(get_session),
):
    f = await session.get(Foreshadowing, f_id)
    if not f:
        raise HTTPException(404, "Foreshadowing not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(f, k, v)
    await session.commit()
    await session.refresh(f)
    return f


@router.get("/foreshadowings/{f_id}")
async def get_foreshadowing(f_id: int, session: AsyncSession = Depends(get_session)):
    f = await session.get(Foreshadowing, f_id)
    if not f:
        raise HTTPException(404, "Foreshadowing not found")
    return f


@router.delete("/foreshadowings/{f_id}", status_code=204)
async def delete_foreshadowing(f_id: int, session: AsyncSession = Depends(get_session)):
    f = await session.get(Foreshadowing, f_id)
    if not f:
        raise HTTPException(404, "Foreshadowing not found")
    await session.delete(f)
    await session.commit()
