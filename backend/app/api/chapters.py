"""章节 CRUD 路由"""

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.chapter import Chapter
from app.schemas import (
    ChapterCreate,
    ChapterUpdate,
    ChapterResponse,
)

router = APIRouter()

logger = logging.getLogger(__name__)



@router.get("", response_model=List[ChapterResponse])
async def list_chapters(
    project_id: int = Query(..., description="Project ID"),
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(
        select(Chapter)
        .where(Chapter.project_id == project_id)
        .order_by(Chapter.order_num)
    )
    return result.scalars().all()


@router.post("", response_model=ChapterResponse, status_code=201)
async def create_chapter(data: ChapterCreate, project_id: int = Query(...), session: AsyncSession = Depends(get_session)):
    chapter = Chapter(project_id=project_id, **data.model_dump())
    session.add(chapter)
    await session.commit()
    await session.refresh(chapter)
    return chapter


@router.get("/{chapter_id}", response_model=ChapterResponse)
async def get_chapter(chapter_id: int, session: AsyncSession = Depends(get_session)):
    chapter = await session.get(Chapter, chapter_id)
    if not chapter:
        raise HTTPException(404, "Chapter not found")
    return chapter


@router.put("/{chapter_id}", response_model=ChapterResponse)
async def update_chapter(chapter_id: int, data: ChapterUpdate, session: AsyncSession = Depends(get_session)):
    chapter = await session.get(Chapter, chapter_id)
    if not chapter:
        raise HTTPException(404, "Chapter not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(chapter, key, val)
    # Update word count if content changed
    if data.content is not None:
        chapter.word_count = len(data.content.replace(" ", ""))
    await session.commit()
    await session.refresh(chapter)
    return chapter


@router.delete("/{chapter_id}", status_code=204)
async def delete_chapter(chapter_id: int, session: AsyncSession = Depends(get_session)):
    chapter = await session.get(Chapter, chapter_id)
    if not chapter:
        raise HTTPException(404, "Chapter not found")
    await session.delete(chapter)
    await session.commit()


@router.put("/{chapter_id}/reorder", response_model=ChapterResponse)
async def reorder_chapter(chapter_id: int, new_order: int = Query(...), session: AsyncSession = Depends(get_session)):
    chapter = await session.get(Chapter, chapter_id)
    if not chapter:
        raise HTTPException(404, "Chapter not found")
    chapter.order_num = new_order
    await session.commit()
    await session.refresh(chapter)
    return chapter
