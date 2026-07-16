"""数据库初始化 - 创建所有表"""

from app.db.session import Base, engine


def _load_models() -> None:
    """Import all models so they register on Base.metadata."""
    import app.models  # noqa: F401


async def init_db() -> None:
    """创建所有表（首次运行或开发环境）"""
    _load_models()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
