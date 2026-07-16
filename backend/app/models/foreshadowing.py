"""伏笔跟踪模型"""

from datetime import datetime

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func

from app.db.session import Base


class Foreshadowing(Base):
    """伏笔 - 埋设与回收跟踪"""

    __tablename__ = "foreshadowings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(200), nullable=False)  # 伏笔标题/名称
    description = Column(Text, default="")  # 伏笔描述
    hint_detail = Column(Text, default="")  # 埋设的具体细节
    target_detail = Column(String(500), default="")  # 预期回收方向
    category = Column(String(50), default="plot")  # plot, character, object, setting, dialogue
    severity = Column(String(20), default="normal")  # subtle, normal, obvious
    status = Column(String(20), default="pending")  # pending, resolved, abandoned
    resolved_chapter_id = Column(Integer, ForeignKey("chapters.id", ondelete="SET NULL"), nullable=True)
    resolved_note = Column(Text, default="")  # 回收说明
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
