"""Character 角色模型"""

from datetime import datetime

from sqlalchemy import String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Character(Base):
    __tablename__ = "characters"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"))
    name: Mapped[str] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(String(50))  # protagonist, antagonist, supporting, minor
    gender: Mapped[str | None] = mapped_column(String(20))
    age: Mapped[str | None] = mapped_column(String(50))
    appearance: Mapped[str | None] = mapped_column(Text)  # 外貌描述
    personality: Mapped[str | None] = mapped_column(Text)  # 性格特征
    background: Mapped[str | None] = mapped_column(Text)  # 背景故事
    relationships: Mapped[str | None] = mapped_column(Text)  # 与其他角色的关系描述
    notes: Mapped[str | None] = mapped_column(Text)  # 备注
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    project: Mapped["Project"] = relationship(back_populates="characters")


try:
    from app.models.project import Project  # noqa: F401
except ImportError:
    pass
