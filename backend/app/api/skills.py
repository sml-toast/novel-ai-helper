"""AI Skills API - 预置技能列表 + 自定义技能管理"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.system_config import SystemConfig

router = APIRouter()

PREBUILT_SKILLS = [
    {"id": "xlsx", "name": "Excel 表格", "description": "创建和编辑 Excel 电子表格", "icon": "FileSpreadsheet"},
    {"id": "docx", "name": "Word 文档", "description": "创建和编辑 Word 文档", "icon": "FileText"},
    {"id": "pptx", "name": "PowerPoint 演示", "description": "创建和编辑 PPT 演示文稿", "icon": "Presentation"},
    {"id": "pdf", "name": "PDF 处理", "description": "生成和处理 PDF 文件", "icon": "File"},
]


@router.get("/skills")
async def list_skills():
    """返回所有可用技能列表 + 用户已启用的自定义技能"""
    return {
        "prebuilt": PREBUILT_SKILLS,
        "enabled_ids": ["xlsx", "docx", "pptx", "pdf"],  # All enabled by default
    }


@router.get("/skills/custom")
async def list_custom_skills(session: AsyncSession = Depends(get_session)):
    """列出用户创建的自定义技能"""
    stmt = select(SystemConfig).where(SystemConfig.category == "skill")
    result = await session.execute(stmt)
    items = result.scalars().all()
    return [
        {
            "id": item.id,
            "key": item.key,
            "name": item.value.split("|")[0] if "|" in item.value else item.key,
            "description": item.description or "",
            "url": item.value.split("|")[1] if "|" in item.value else "",
        }
        for item in items
    ]


@router.post("/skills/custom", status_code=201)
async def create_custom_skill(
    name: str, description: str = "", url: str = "",
    session: AsyncSession = Depends(get_session),
):
    """创建自定义技能（存储为 skill_{name}）"""
    key = f"skill_{name.lower().replace(' ', '_')}"
    value = f"{name}|{url}" if url else name
    existing = await session.execute(
        select(SystemConfig).where(SystemConfig.key == key)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(409, "Skill already exists")

    cfg = SystemConfig(key=key, value=value, category="skill", description=description)
    session.add(cfg)
    await session.commit()
    return {"key": key, "name": name, "description": description, "url": url}


@router.delete("/skills/custom/{skill_key}", status_code=204)
async def delete_custom_skill(skill_key: str, session: AsyncSession = Depends(get_session)):
    stmt = select(SystemConfig).where(SystemConfig.key == f"skill_{skill_key}")
    item = (await session.execute(stmt)).scalar_one_or_none()
    if not item:
        raise HTTPException(404, "Skill not found")
    await session.delete(item)
    await session.commit()
