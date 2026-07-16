"""系统配置 API - 语言、主题、AI 提供商、提示词、模块开关、日志"""

import logging
import os
import json
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.models.system_config import SystemConfig

router = APIRouter()

logger = logging.getLogger(__name__)

# Log file configuration
LOG_DIR = Path(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))) / "logs"
LOG_DIR.mkdir(exist_ok=True)

# Log rotation configuration
MAX_LOG_SIZE = 10 * 1024 * 1024  # 10MB
MAX_LOG_FILES = 10

# Log levels configuration
LOG_LEVELS = {
    "DEBUG": logging.DEBUG,
    "INFO": logging.INFO,
    "WARNING": logging.WARNING,
    "ERROR": logging.ERROR,
    "CRITICAL": logging.CRITICAL
}

# Log categories
LOG_CATEGORIES = {
    "system": "System operations",
    "api": "API calls and responses",
    "auth": "Authentication and authorization",
    "ai": "AI service operations",
    "database": "Database operations",
    "config": "Configuration changes",
    "error": "Error handling",
    "security": "Security events"
}


class UpdateValue(BaseModel):
    value: str


# ==================== helpers ====================

DEFAULT_CONFIGS = [
    # General
    {"key": "language", "value": "zh-CN", "category": "general", "description": "界面语言"},
    {"key": "theme_mode", "value": "system", "category": "theme", "description": "主题模式: system/dark/light"},
    {"key": "accent_color", "value": "#6366f1", "category": "theme", "description": "强调色 (HEX)"},
    {"key": "font_size", "value": "16", "category": "theme", "description": "编辑器字号 (px)"},
    # AI
    {"key": "ai_provider", "value": "openai", "category": "ai", "description": "主 AI 提供商: openai/anthropic/ollama/openai_compatible"},
    {"key": "ai_fallback", "value": "ollama", "category": "ai", "description": "备用 AI 提供商"},
    {"key": "ai_model", "value": "gpt-4o", "category": "ai", "description": "当前使用的模型名"},
    {"key": "ai_temperature", "value": "0.7", "category": "ai", "description": "AI 温度参数"},
    {"key": "ai_max_tokens", "value": "4096", "category": "ai", "description": "最大输出 token"},
    {"key": "custom_base_url", "value": "http://localhost:11434/v1", "category": "ai", "description": "自定义 API 地址 (OpenAI 兼容)"},
    {"key": "custom_api_key", "value": "", "category": "ai", "description": "自定义 API Key (OpenAI 兼容)"},
    {"key": "custom_model", "value": "gpt-4o-mini", "category": "ai", "description": "自定义模型名"},
    # Prompts
    {"key": "prompt_chat", "value": "你是一个专业的小说创作助手。你了解网络文学的各种类型（玄幻、都市、科幻、历史等），能够帮助作者构思情节、润色文字、检查逻辑冲突、设计角色关系。回答要简洁实用，不要说废话。", "category": "prompt", "description": "对话系统提示词"},
    {"key": "prompt_ideation", "value": "你是一个创意写作顾问，擅长为网络小说提供情节创意、场景设计和角色发展建议。请根据用户提供的信息给出具体、有创意的建议。", "category": "prompt", "description": "构思系统提示词"},
    {"key": "prompt_conflict_check", "value": "你是一个严谨的情节审查员。请检查以下章节内容是否存在：1. 时间线矛盾 2. 角色行为不一致 3. 世界观设定冲突 4. 情节逻辑问题。请逐条列出发现的问题。", "category": "prompt", "description": "冲突检查系统提示词"},
    {"key": "prompt_personify", "value": "你是一个文笔润色专家。请将以下文字处理得更自然、更有代入感：对话更口语化、符合角色性格；叙述更生动、避免生硬；保持原文意思不变。", "category": "prompt", "description": "拟人化处理系统提示词"},
    {"key": "prompt_copyright_check", "value": "你是一个版权审查助手。请检查以下内容是否存在：1. 可能涉及现实人物的影射 2. 与已有知名作品的相似情节 3. 可能涉及版权问题的引用 4. 敏感内容提示。只报告需要关注的问题，不要过度警告。", "category": "prompt", "description": "版权警示系统提示词"},
    {"key": "prompt_storyboard", "value": "你是一个剧本改编专家。请将小说章节转换为分镜脚本格式：每个分镜包含：场景描述、角色动作、对话、镜头角度、氛围。", "category": "prompt", "description": "分镜生成系统提示词"},
    # Modules
    {"key": "module_graph", "value": "true", "category": "module", "description": "知识图谱模块开关"},
    {"key": "module_publish", "value": "true", "category": "module", "description": "发布管理模块开关"},
    {"key": "module_search", "value": "true", "category": "module", "description": "搜索模块开关"},
    {"key": "module_auto_save", "value": "true", "category": "module", "description": "自动保存开关"},
    {"key": "auto_save_interval", "value": "30", "category": "module", "description": "自动保存间隔 (秒)"},
]

# ==================== Logging Utilities ====================

def setup_logger(name: str, level: str = "INFO") -> logging.Logger:
    """Setup a logger with file and console handlers"""
    logger_instance = logging.getLogger(name)

    if logger_instance.handlers:
        return logger_instance

    from logging.handlers import RotatingFileHandler

    logger_instance.setLevel(LOG_LEVELS.get(level.upper(), logging.INFO))

    file_handler = RotatingFileHandler(
        LOG_DIR / f"{name}.log",
        maxBytes=MAX_LOG_SIZE,
        backupCount=MAX_LOG_FILES,
        encoding='utf-8'
    )
    file_handler.setLevel(LOG_LEVELS.get(level.upper(), logging.INFO))

    console_handler = logging.StreamHandler()
    console_handler.setLevel(LOG_LEVELS.get(level.upper(), logging.INFO))

    formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    file_handler.setFormatter(formatter)
    console_handler.setFormatter(formatter)

    logger_instance.addHandler(file_handler)
    logger_instance.addHandler(console_handler)

    return logger_instance

def log_request(logger_obj: logging.Logger, request_type: str, data: Dict[str, Any], level: str = "INFO"):
    """Log API request with standardized format"""
    log_func = getattr(logger_obj, level.lower(), logger_obj.info)
    log_func(f"[{request_type}] {json.dumps(data, ensure_ascii=False)}")

def log_response(logger_obj: logging.Logger, request_type: str, data: Dict[str, Any], level: str = "INFO"):
    """Log API response with standardized format"""
    log_func = getattr(logger_obj, level.lower(), logger_obj.info)
    log_func(f"[{request_type}] Response: {json.dumps(data, ensure_ascii=False)}")

def rotate_log_files():
    """Rotate log files based on size"""
    for log_file in LOG_DIR.glob("*.log"):
        if log_file.stat().st_size > MAX_LOG_SIZE:
            for i in range(MAX_LOG_FILES - 1, 0, -1):
                src = log_file.parent / f"{log_file.stem}.{i}.log"
                dst = log_file.parent / f"{log_file.stem}.{i+1}.log"
                if src.exists():
                    src.rename(dst)
            log_file.rename(log_file.parent / f"{log_file.stem}.1.log")
            log_file.write_text("")

def compress_old_logs():
    """Compress old log files to save space"""
    import gzip
    import shutil

    for log_file in LOG_DIR.glob("*.log"):
        if log_file.stat().st_size > MAX_LOG_SIZE * 2:
            compressed_file = log_file.parent / f"{log_file.stem}.gz"
            with open(log_file, 'rb') as f_in:
                with gzip.open(compressed_file, 'wb') as f_out:
                    shutil.copyfileobj(f_in, f_out)
            log_file.unlink()

def clear_all_logs():
    """Clear all log files"""
    for log_file in LOG_DIR.glob("*.log"):
        log_file.write_text("")
    for gz_file in LOG_DIR.glob("*.gz"):
        gz_file.unlink()


@router.get("/settings")
async def list_settings(category: Optional[str] = None, session: AsyncSession = Depends(get_session)):
    """获取所有系统配置（可按类别过滤）"""
    q = select(SystemConfig).where(SystemConfig.key.in_([c["key"] for c in DEFAULT_CONFIGS]))
    if category:
        q = q.where(SystemConfig.category == category)
    result = await session.execute(q.order_by(SystemConfig.category, SystemConfig.key))
    items = result.scalars().all()
    return [{"id": i.id, **{k: getattr(i, k) for k in ("key", "value", "category", "description")}} for i in items]


@router.post("/settings/seed")
async def seed_defaults(session: AsyncSession = Depends(get_session)):
    """初始化默认配置（幂等）"""
    existing = await session.execute(select(SystemConfig.key))
    existing_keys = set(existing.scalars().all())
    count = 0
    for cfg in DEFAULT_CONFIGS:
        if cfg["key"] not in existing_keys:
            session.add(SystemConfig(**cfg))
            count += 1
    await session.commit()
    return {"seeded": count}


@router.put("/settings/{key}")
async def update_setting(key: str, data: UpdateValue, session: AsyncSession = Depends(get_session)):
    """更新单个配置项（从JSON body取value）"""
    stmt = select(SystemConfig).where(SystemConfig.key == key)
    result = await session.execute(stmt)
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(404, f"Setting '{key}' not found")
    item.value = data.value
    await session.commit()
    return {"key": key, "value": data.value}


@router.get("/settings/{key}")
async def get_setting(key: str, session: AsyncSession = Depends(get_session)):
    """获取单个配置项"""
    stmt = select(SystemConfig).where(SystemConfig.key == key)
    result = await session.execute(stmt)
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(404, f"Setting '{key}' not found")
    return {"key": item.key, "value": item.value, "category": item.category, "description": item.description}


@router.get("/logs")
async def get_logs(
    lines: int = 100,
    level: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    filename: Optional[str] = None,
):
    """获取应用日志，支持按文件名/级别/分类/关键字过滤"""
    all_logs: list[str] = []

    # Determine which files to read
    if filename:
        target = LOG_DIR / filename
        if target.exists():
            try:
                with open(target) as f:
                    all_logs = f.readlines()
            except Exception:
                pass
        # Also try reading as category name (legacy)
        if not all_logs:
            legacy = LOG_DIR / f"{filename}.log"
            if legacy.exists():
                try:
                    with open(legacy) as f:
                        all_logs = f.readlines()
                except Exception:
                    pass
    else:
        # Read all log files
        log_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "app.log")
        try:
            with open(log_path) as f:
                all_logs = f.readlines()
        except FileNotFoundError:
            pass
        for log_file in LOG_DIR.glob("*.log"):
            try:
                with open(log_file) as f:
                    all_logs.extend(f.readlines())
            except Exception:
                pass

    # Filter
    filtered: list[str] = []
    for line in all_logs:
        line = line.rstrip("\n")
        if not line:
            continue
        if search and search.lower() not in line.lower():
            continue
        if level:
            lv = level.upper()
            if f" - {lv} - " not in line:
                continue
        if category:
            if f" - {category} - " not in line:
                continue
        filtered.append(line)

    return {"lines": filtered[-lines:], "total": len(filtered)}


@router.get("/logs/stats")
async def get_log_stats():
    """获取日志统计信息"""
    log_files = list(LOG_DIR.glob("*.log"))
    gz_files = list(LOG_DIR.glob("*.gz"))

    total_size = sum(f.stat().st_size for f in log_files)
    total_size += sum(f.stat().st_size for f in gz_files)

    levels_count = {level: 0 for level in LOG_LEVELS.keys()}
    categories_count = {cat: 0 for cat in LOG_CATEGORIES.keys()}

    for log_file in log_files:
        try:
            with open(log_file) as f:
                for line in f:
                    for level in LOG_LEVELS.keys():
                        if f" - {level} - " in line:
                            levels_count[level] += 1
                            break
                    for cat in LOG_CATEGORIES.keys():
                        if f" - {cat} - " in line:
                            categories_count[cat] += 1
                            break
        except Exception:
            pass

    return {
        "log_files_count": len(log_files),
        "compressed_files_count": len(gz_files),
        "total_size_bytes": total_size,
        "total_size_mb": round(total_size / (1024 * 1024), 2),
        "levels_distribution": levels_count,
        "categories_distribution": categories_count
    }


@router.post("/logs/rotate")
async def rotate_logs():
    """手动触发日志轮转"""
    try:
        rotate_log_files()
        compress_old_logs()
        return {"message": "Log rotation completed successfully"}
    except Exception as e:
        logger.error(f"Log rotation failed: {str(e)}")
        raise HTTPException(500, f"Log rotation failed: {str(e)}")


@router.post("/logs/compress")
async def compress_logs():
    """压缩旧日志文件"""
    try:
        compress_old_logs()
        return {"message": "Log compression completed successfully"}
    except Exception as e:
        logger.error(f"Log compression failed: {str(e)}")
        raise HTTPException(500, f"Log compression failed: {str(e)}")


@router.post("/logs/clear-all")
async def clear_all_logs():
    """清空所有日志文件"""
    try:
        clear_all_logs()
        return {"message": "All logs cleared successfully"}
    except Exception as e:
        logger.error(f"Log clearing failed: {str(e)}")
        raise HTTPException(500, f"Log clearing failed: {str(e)}")


@router.get("/logs/categories")
async def get_log_categories():
    """获取可用的日志分类"""
    return {"categories": LOG_CATEGORIES}


@router.get("/logs/levels")
async def get_log_levels():
    """获取可用的日志级别"""
    return {"levels": list(LOG_LEVELS.keys())}


@router.post("/logs/level")
async def set_log_level(config: dict):
    """设置日志级别（运行时动态调整）"""
    level = config.get("level", "").upper()
    category = config.get("category")

    if level not in LOG_LEVELS:
        raise HTTPException(400, f"Invalid log level. Valid: {list(LOG_LEVELS.keys())}")

    target_logger = logging.getLogger(category or __name__)
    target_logger.setLevel(LOG_LEVELS[level])

    for handler in target_logger.handlers:
        handler.setLevel(LOG_LEVELS[level])

    logger.info(f"Log level changed to {level} for {category or 'default'}")
    return {"message": f"Log level set to {level}"}


@router.get("/logs/export")
async def export_logs(lines: int = 1000, level: Optional[str] = None, category: Optional[str] = None, format: str = "json"):
    """导出日志（JSON 或 文本格式）"""
    log_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "app.log")
    all_logs = []

    try:
        with open(log_path) as f:
            all_logs = f.readlines()
    except FileNotFoundError:
        pass

    for log_file in LOG_DIR.glob("*.log"):
        try:
            with open(log_file) as f:
                all_logs.extend(f.readlines())
        except Exception:
            pass

    filtered_logs = []
    for line in all_logs:
        line = line.rstrip("\n")
        if not line:
            continue
        if level and f" - {level.upper()} - " not in line:
            continue
        if category and f" - {category} - " not in line:
            continue
        filtered_logs.append(line)

    result = filtered_logs[-lines:]

    if format == "text":
        from fastapi.responses import PlainTextResponse
        return PlainTextResponse("\n".join(result))
    else:
        return {"logs": result, "count": len(result)}


@router.get("/log/files")
async def get_log_files():
    """获取所有日志文件列表"""
    log_files = []
    for log_file in LOG_DIR.glob("*.log"):
        log_files.append({
            "name": log_file.name,
            "size": log_file.stat().st_size,
            "size_mb": round(log_file.stat().st_size / (1024 * 1024), 2),
            "modified": datetime.fromtimestamp(log_file.stat().st_mtime).isoformat()
        })
    for gz_file in LOG_DIR.glob("*.gz"):
        log_files.append({
            "name": gz_file.name,
            "size": gz_file.stat().st_size,
            "size_mb": round(gz_file.stat().st_size / (1024 * 1024), 2),
            "modified": datetime.fromtimestamp(gz_file.stat().st_mtime).isoformat(),
            "compressed": True
        })
    return {"files": log_files}


@router.get("/logs/read")
async def read_log_file(filename: str, lines: int = 100):
    """读取指定日志文件内容"""
    log_path = LOG_DIR / filename
    if not log_path.exists() or not log_path.is_file():
        raise HTTPException(404, f"Log file {filename} not found")

    try:
        with open(log_path) as f:
            all_lines = f.readlines()
        tail = all_lines[-lines:]
        return {"filename": filename, "lines": [l.rstrip("\n") for l in tail], "total": len(all_lines)}
    except Exception as e:
        raise HTTPException(500, f"Failed to read log file: {str(e)}")
