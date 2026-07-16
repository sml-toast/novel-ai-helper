"""自定义AI提供商模型"""

from datetime import datetime

from sqlalchemy import Column, Integer, String, Text, DateTime, func

from app.db.session import Base


class AIApiProvider(Base):
    """自定义AI API提供商配置"""

    __tablename__ = "ai_api_providers"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(50), unique=True, nullable=False, index=True)  # 唯一标识如 "openai", "ollama", "custom_gpt"
    display_name = Column(String(100), nullable=False)  # 显示名称如 "OpenAI", "本地Ollama"
    provider_type = Column(String(20), default="openai_compatible")  # openai_compatible | ollama
    base_url = Column(String(500), nullable=False)
    api_key = Column(String(500), nullable=True)  # 加密存储
    model = Column(String(100), default="gpt-4o")
    is_active = Column(Integer, default=1)  # 是否启用
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
