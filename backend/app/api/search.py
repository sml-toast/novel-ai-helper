"""搜索路由 - 网络搜索和历史文档搜索"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.knowledge import KnowledgeItem
from app.models.search_result import WebSearchResult
from app.schemas import WebSearchRequest, WebSearchResponse

router = APIRouter()


@router.post("/web", response_model=WebSearchResponse)
async def web_search(
    data: WebSearchRequest,
    session: AsyncSession = Depends(get_session),
):
    """网络搜索（返回模拟结果 + 本地缓存）"""
    # TODO: Integrate with web search API (Exa, DuckDuckGo, etc.)
    # 当前返回模拟数据 占位
    mock_results = [
        {
            "title": f"搜索结果: {data.query}",
            "url": "https://example.com/result",
            "snippet": f"这是关于'{data.query}'的搜索结果摘要...",
        }
    ]
    return WebSearchResponse(
        query=data.query,
        results=mock_results,
        source="mock",
        cached=False,
    )


@router.get("/history")
async def history_search(
    project_id: int | None = Query(None),
    query: str = Query(..., min_length=1),
    session: AsyncSession = Depends(get_session),
):
    """在项目知识库和历史文档中搜索"""
    search_term = f"%{query}%"
    conditions = [
        KnowledgeItem.title.ilike(search_term),
        KnowledgeItem.content.ilike(search_term),
    ]
    db_query = select(KnowledgeItem).where(or_(*conditions))
    if project_id is not None:
        db_query = db_query.where(
            or_(KnowledgeItem.project_id == project_id, KnowledgeItem.project_id.is_(None))
        )
    db_query = db_query.limit(20)
    result = await session.execute(db_query)
    items = result.scalars().all()
    return [
        {
            "id": item.id,
            "title": item.title,
            "content": item.content[:200],
            "category": item.category,
            "project_id": item.project_id,
            "updated_at": item.updated_at.isoformat(),
        }
        for item in items
    ]
