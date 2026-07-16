"""Pydantic schemas - API请求/响应模型"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


# ==================== Project ====================

class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    genre: Optional[str] = Field(None, max_length=100)
    outline: Optional[str] = None
    world_building: Optional[str] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    genre: Optional[str] = None
    status: Optional[str] = None
    outline: Optional[str] = None
    world_building: Optional[str] = None


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    genre: Optional[str]
    status: str
    outline: Optional[str]
    world_building: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ==================== Chapter ====================

class ChapterCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    content: str = ""
    order_num: int = 0
    notes: Optional[str] = None


class ChapterUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    order_num: Optional[int] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class ChapterResponse(BaseModel):
    id: int
    project_id: int
    title: str
    content: str
    order_num: int
    word_count: int
    status: str
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ==================== Character ====================

class CharacterCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    role: str = Field(..., max_length=50)
    gender: Optional[str] = None
    age: Optional[str] = None
    appearance: Optional[str] = None
    personality: Optional[str] = None
    background: Optional[str] = None
    relationships: Optional[str] = None
    notes: Optional[str] = None


class CharacterUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[str] = None
    appearance: Optional[str] = None
    personality: Optional[str] = None
    background: Optional[str] = None
    relationships: Optional[str] = None
    notes: Optional[str] = None


class CharacterResponse(BaseModel):
    id: int
    project_id: int
    name: str
    role: str
    gender: Optional[str]
    age: Optional[str]
    appearance: Optional[str]
    personality: Optional[str]
    background: Optional[str]
    relationships: Optional[str]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ==================== Knowledge ====================

class KnowledgeCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    content: str = Field(..., min_length=1)
    category: str = Field(..., max_length=100)
    tags: Optional[str] = None
    project_id: Optional[int] = None  # None = global


class KnowledgeUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None


class KnowledgeResponse(BaseModel):
    id: int
    project_id: Optional[int]
    title: str
    content: str
    category: str
    tags: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ==================== Graph ====================

class GraphNodeCreate(BaseModel):
    label: str = Field(..., max_length=200)
    entity_type: str = Field(..., max_length=50)
    data: Optional[str] = None
    x: Optional[float] = None
    y: Optional[float] = None
    color: Optional[str] = None


class GraphEdgeCreate(BaseModel):
    source_id: int
    target_id: int
    label: str = Field(..., max_length=100)
    strength: float = Field(default=1.0, ge=0.0, le=1.0)


class GraphNodeResponse(BaseModel):
    id: int
    project_id: int
    label: str
    entity_type: str
    data: Optional[str]
    x: Optional[float]
    y: Optional[float]
    color: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class GraphEdgeResponse(BaseModel):
    id: int
    source_id: int
    target_id: int
    label: str
    strength: float

    model_config = {"from_attributes": True}


# ==================== AI Chat ====================

class AIChatRequest(BaseModel):
    project_id: int
    chapter_id: Optional[int] = None
    message: str = Field(..., min_length=1)
    context: Optional[str] = None  # 附加上下文（如前后文片段）
    provider: Optional[str] = None  # None = use default


class AIChatResponse(BaseModel):
    content: str
    provider: str
    tokens_used: Optional[int] = None


class AIIdeationRequest(BaseModel):
    project_id: int
    chapter_id: Optional[int] = None
    prompt: str = Field(..., min_length=1)
    mode: str = "idea"  # idea, outline, dialogue, description, conflict_check, foreshadowing, personify, extract_framework, extract_plot, copyright_check, storyboard
    provider: Optional[str] = None  # None = use default


class AIConflictCheckRequest(BaseModel):
    project_id: int
    chapter_ids: list[int]
    context: Optional[str] = None


class AICopyrightCheckRequest(BaseModel):
    project_id: int
    content: str = Field(..., min_length=1)


class AIPersonifyRequest(BaseModel):
    content: str = Field(..., min_length=1)
    style: str = "natural"  # natural, literary, casual


class AIFrameworkExtractRequest(BaseModel):
    project_id: int
    chapter_ids: list[int]


class AIStoryboardRequest(BaseModel):
    chapter_id: int
    scene_count: int = 4


# ==================== Publish ====================

class PublishScheduleCreate(BaseModel):
    chapter_id: int
    platform: str = Field(..., max_length=50)
    scheduled_at: datetime


class PublishScheduleResponse(BaseModel):
    id: int
    project_id: int
    chapter_id: int
    platform: str
    scheduled_at: datetime
    status: str
    last_error: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


# ==================== Search ====================

class WebSearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    max_results: int = Field(default=10, ge=1, le=50)


class WebSearchResponse(BaseModel):
    query: str
    results: list[dict]
    source: str
    cached: bool = False
