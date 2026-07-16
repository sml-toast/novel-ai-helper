"""FastAPI应用入口 - 注册路由、中间件、生命周期钩子"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings as app_settings
from app.db.init_db import init_db
from app.utils.logger import setup_module_logger
from app.api import projects, chapters, characters, knowledge, ai, graph, search, publish, settings as settings_api, skills, mcp, ai_providers, models, foreshadowings


def _init_logging():
    """Initialize logging for all API modules."""
    api_modules = [
        "app.api.projects", "app.api.chapters", "app.api.characters",
        "app.api.knowledge", "app.api.ai", "app.api.graph", "app.api.search",
        "app.api.publish", "app.api.settings", "app.api.skills", "app.api.mcp",
        "app.api.ai_providers", "app.api.models", "app.api.foreshadowings",
    ]
    for mod in api_modules:
        setup_module_logger(mod, level="INFO")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期：启动时建表，关闭时清理资源"""
    print("[DEBUG] lifespan startup", flush=True)
    _init_logging()
    await init_db()
    print("[DEBUG] init_db done", flush=True)
    yield


app = FastAPI(
    title="Novel AI Writing Assistant",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[str(app_settings.frontend_url)],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(projects.router, prefix="/api/projects", tags=["projects"])
app.include_router(chapters.router, prefix="/api/chapters", tags=["chapters"])
app.include_router(characters.router, prefix="/api/characters", tags=["characters"])
app.include_router(knowledge.router, prefix="/api/knowledge", tags=["knowledge"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])
app.include_router(graph.router, prefix="/api/graph", tags=["graph"])
app.include_router(search.router, prefix="/api/search", tags=["search"])
app.include_router(publish.router, prefix="/api/publish", tags=["publish"])
app.include_router(settings_api.router, prefix="/api", tags=["settings"])
app.include_router(skills.router, prefix="/api", tags=["skills"])
app.include_router(mcp.router, prefix="/api", tags=["mcp"])
app.include_router(ai_providers.router, prefix="/api", tags=["ai_providers"])
app.include_router(models.router, prefix="/api", tags=["models"])
app.include_router(foreshadowings.router, prefix="/api", tags=["foreshadowings"])


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "version": "0.1.0"}
