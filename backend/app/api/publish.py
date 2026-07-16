"""发布路由 - 平台推送和定时发布"""

from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.publish_schedule import PublishSchedule
from app.models.chapter import Chapter
from app.schemas import (
    PublishScheduleCreate,
    PublishScheduleResponse,
)

router = APIRouter()


@router.get("/schedules", response_model=List[PublishScheduleResponse])
async def list_schedules(
    project_id: int = Query(...),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(
        select(PublishSchedule)
        .where(PublishSchedule.project_id == project_id)
        .order_by(PublishSchedule.scheduled_at)
    )
    return result.scalars().all()


@router.post("/schedules", response_model=PublishScheduleResponse, status_code=201)
async def create_schedule(
    project_id: int = Query(...),
    data: PublishScheduleCreate = ...,
    session: AsyncSession = Depends(get_session),
):
    # Verify chapter belongs to project
    chapter = await session.get(Chapter, data.chapter_id)
    if not chapter or chapter.project_id != project_id:
        raise HTTPException(404, "Chapter not found or not in this project")

    schedule = PublishSchedule(project_id=project_id, **data.model_dump())
    session.add(schedule)
    await session.commit()
    await session.refresh(schedule)
    return schedule


@router.delete("/schedules/{schedule_id}", status_code=204)
async def delete_schedule(schedule_id: int, session: AsyncSession = Depends(get_session)):
    schedule = await session.get(PublishSchedule, schedule_id)
    if not schedule:
        raise HTTPException(404, "Schedule not found")
    await session.delete(schedule)
    await session.commit()


@router.get("/platforms")
async def list_platforms():
    """支持的发布平台列表"""
    return {
        "platforms": [
            {"id": "qidian", "name": "起点中文网"},
            {"id": "jjwxc", "name": "晋江文学城"},
            {"id": "zongheng", "name": "纵横中文网"},
            {"id": "zhihu", "name": "知乎专栏"},
            {"id": "weixin", "name": "微信公众号"},
        ]
    }
