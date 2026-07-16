"""Project 小说项目模型"""

from datetime import datetime

from sqlalchemy import String, Text, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    genre: Mapped[str | None] = mapped_column(String(100))  # 玄幻、都市、科幻...
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft, writing, completed
    outline: Mapped[str | None] = mapped_column(Text)  # 故事大纲
    world_building: Mapped[str | None] = mapped_column(Text)  # 世界观设定
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    chapters: Mapped[list["Chapter"]] = relationship(back_populates="project", cascade="all, delete-orphan")
    characters: Mapped[list["Character"]] = relationship(back_populates="project", cascade="all, delete-orphan")
    knowledge_items: Mapped[list["KnowledgeItem"]] = relationship(back_populates="project", cascade="all, delete-orphan")
    graph_nodes: Mapped[list["GraphNode"]] = relationship(back_populates="project", cascade="all, delete-orphan")
    ai_sessions: Mapped[list["AISession"]] = relationship(back_populates="project", cascade="all, delete-orphan")


# Avoid circular import - these are imported in their own files
try:
    from app.models.chapter import Chapter  # noqa: F401
    from app.models.character import Character  # noqa: F401
    from app.models.knowledge import KnowledgeItem  # noqa: F401
    from app.models.graph import GraphNode, GraphEdge  # noqa: F401
    from app.models.ai_session import AISession  # noqa: F401
except ImportError:
    pass
