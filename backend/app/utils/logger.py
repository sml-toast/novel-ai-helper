"""Centralized logging utilities for all API modules."""

import json
import logging
from typing import Optional, Dict, Any
from pathlib import Path
from datetime import datetime


# ==================== Log Configuration ====================

LOG_DIR = Path(__file__).parent.parent.parent.parent / "logs"
LOG_DIR.mkdir(exist_ok=True)

MAX_LOG_SIZE = 10 * 1024 * 1024  # 10MB
MAX_LOG_FILES = 10

LOG_LEVELS = {
    "DEBUG": logging.DEBUG,
    "INFO": logging.INFO,
    "WARNING": logging.WARNING,
    "ERROR": logging.ERROR,
    "CRITICAL": logging.CRITICAL,
}

LOG_CATEGORIES = {
    "system": "System operations",
    "api": "API calls and responses",
    "auth": "Authentication and authorization",
    "ai": "AI service operations",
    "database": "Database operations",
    "config": "Configuration changes",
    "error": "Error handling",
    "security": "Security events",
}


def setup_module_logger(name: str, level: str = "INFO") -> logging.Logger:
    """Setup a logger with file handler for a specific module."""
    logger_instance = logging.getLogger(name)

    # Avoid duplicate handlers
    if logger_instance.handlers:
        return logger_instance

    logger_instance.setLevel(LOG_LEVELS.get(level.upper(), logging.INFO))

    from logging.handlers import RotatingFileHandler

    # File handler with rotation
    file_handler = RotatingFileHandler(
        LOG_DIR / f"{name}.log",
        maxBytes=MAX_LOG_SIZE,
        backupCount=MAX_LOG_FILES,
        encoding="utf-8",
    )
    file_handler.setLevel(LOG_LEVELS.get(level.upper(), logging.INFO))

    # Console handler
    console_handler = logging.StreamHandler()
    console_handler.setLevel(LOG_LEVELS.get(level.upper(), logging.INFO))

    # Formatter
    formatter = logging.Formatter(
        "%(asctime)s - %(name)s - %(levelname)s - %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    file_handler.setFormatter(formatter)
    console_handler.setFormatter(formatter)

    logger_instance.addHandler(file_handler)
    logger_instance.addHandler(console_handler)

    return logger_instance


def log_request(logger: logging.Logger, operation: str, data: Dict[str, Any], level: str = "INFO"):
    """Log API request with standardized format."""
    log_func = getattr(logger, level.lower(), logger.info)
    log_func(f"[{operation}] Request: {json.dumps(data, ensure_ascii=False)}")


def log_response(logger: logging.Logger, operation: str, data: Dict[str, Any], level: str = "INFO"):
    """Log API response with standardized format."""
    log_func = getattr(logger, level.lower(), logger.info)
    log_func(f"[{operation}] Response: {json.dumps(data, ensure_ascii=False)}")


def log_error(logger: logging.Logger, operation: str, error_msg: str):
    """Log error with stack trace."""
    logger.error(f"[{operation}] Error: {error_msg}", exc_info=True)


def rotate_log_files():
    """Rotate log files based on size."""
    for log_file in LOG_DIR.glob("*.log"):
        if log_file.stat().st_size > MAX_LOG_SIZE:
            # Rotate existing files
            for i in range(MAX_LOG_FILES - 1, 0, -1):
                src = log_file.parent / f"{log_file.stem}.{i}.log"
                dst = log_file.parent / f"{log_file.stem}.{i + 1}.log"
                if src.exists():
                    src.rename(dst)
            log_file.rename(log_file.parent / f"{log_file.stem}.1.log")
            log_file.write_text("")


def compress_old_logs():
    """Compress old log files to save space."""
    import gzip
    import shutil

    for log_file in LOG_DIR.glob("*.log"):
        if log_file.stat().st_size > MAX_LOG_SIZE * 2:
            compressed_file = log_file.parent / f"{log_file.stem}.gz"
            with open(log_file, "rb") as f_in:
                with gzip.open(compressed_file, "wb") as f_out:
                    shutil.copyfileobj(f_in, f_out)
            log_file.unlink()


def clear_all_logs():
    """Clear all log files."""
    for log_file in LOG_DIR.glob("*.log"):
        log_file.write_text("")
    for gz_file in LOG_DIR.glob("*.gz"):
        gz_file.unlink()


def get_log_stats() -> Dict[str, Any]:
    """Get statistics about log files."""
    log_files = list(LOG_DIR.glob("*.log"))
    gz_files = list(LOG_DIR.glob("*.gz"))

    total_size = sum(f.stat().st_size for f in log_files)
    total_size += sum(f.stat().st_size for f in gz_files)

    # Count lines per level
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
        "categories_distribution": categories_count,
    }


def read_logs(
    lines: int = 100,
    level: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
) -> list[str]:
    """Read and filter log files."""
    all_logs = []

    # Check main app.log
    log_path = Path(__file__).parent.parent.parent.parent / "app.log"
    try:
        with open(log_path) as f:
            all_logs.extend(f.readlines())
    except FileNotFoundError:
        pass

    # Also check module-specific log files
    for log_file in LOG_DIR.glob("*.log"):
        try:
            with open(log_file) as f:
                for line in f.readlines():
                    all_logs.append(line)
        except Exception:
            pass

    # Parse and filter logs
    filtered_logs = []
    for line in all_logs:
        line = line.rstrip("\n")
        if not line:
            continue

        # Filter by search term
        if search and search.lower() not in line.lower():
            continue

        # Filter by level
        if level:
            level_upper = level.upper()
            if f" - {level_upper} - " not in line:
                continue

        # Filter by category
        if category:
            if f" - {category} - " not in line:
                continue

        filtered_logs.append(line)

    return filtered_logs[-lines:]
