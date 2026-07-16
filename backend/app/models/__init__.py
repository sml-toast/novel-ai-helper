"""Models package - ensure all models are importable"""

# Direct imports to avoid circular dependencies
from .project import Project
from .chapter import Chapter
from .character import Character
from .knowledge import KnowledgeItem
from .graph import GraphNode, GraphEdge
from .ai_session import AISession
from .publish_schedule import PublishSchedule
from .system_config import SystemConfig
from .ai_api_provider import AIApiProvider
from .foreshadowing import Foreshadowing
__all__ = [
    "Project",
    "Chapter",
    "Character",
    "KnowledgeItem",
    "GraphNode",
    "GraphEdge",
    "AISession",
    "PublishSchedule",
    "SystemConfig",
    "WebSearchResult",
    "AIApiProvider",
    "Foreshadowing",
]
