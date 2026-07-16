"""PublishSchedule 定时发布模型"""

from datetime import datetime

from sqlalchemy import String, Text, DateTime, ForeignKey, Integer, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class PublishSchedule(Base):
    __tablename__ = "publish_schedules"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"))
    chapter_id: Mapped[int] = mapped_column(ForeignKey("chapters.id"))
    platform: Mapped[str] = mapped_column(String(50))  # qidian, jjwxc, etc.
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending, sent, failed
    last_error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    project: Mapped["Project"] = relationship()
    chapter: Mapped["Chapter"] = relationship()


try:
    from app.models.chapter import Chapter  # noqa: F401
except ImportError:
    pass
