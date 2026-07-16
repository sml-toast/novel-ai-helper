"""WebSearchResult 搜索缓存模型"""

from datetime import datetime

from sqlalchemy import String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class WebSearchResult(Base):
    __tablename__ = "web_search_results"

    id: Mapped[int] = mapped_column(primary_key=True)
    query: Mapped[str] = mapped_column(String(500))
    results_json: Mapped[str] = mapped_column(Text)  # JSON array of results
    source: Mapped[str] = mapped_column(String(50))  # exa, bing, duckduckgo
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
