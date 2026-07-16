"""系统配置模型 - 存储语言、主题、AI提供商、角色提示词等设置"""

from datetime import datetime

from sqlalchemy import Column, Integer, String, Text, DateTime, func

from app.db.session import Base


class SystemConfig(Base):
    """系统配置键值存储"""

    __tablename__ = "system_configs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    key = Column(String(100), unique=True, nullable=False, index=True)
    value = Column(Text, nullable=False, default="")
    category = Column(String(50), nullable=False, default="general")  # general, ai, theme, prompt, module
    description = Column(String(500), default="")
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())