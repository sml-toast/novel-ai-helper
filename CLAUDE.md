# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Backend
cd backend && uvicorn app.main:app --reload --port 8001

# Frontend
cd frontend && npm run dev

# Docker
docker compose up --build
```

## Architecture

### Backend (FastAPI)

`backend/app/main.py` — entry point, registers 14 routers + CORS + lifespan DB init.

```
app/api/           # Route files — one per resource
  projects.py       /api/projects
  chapters.py       /api/chapters
  characters.py     /api/characters
  knowledge.py      /api/knowledge
  graph.py          /api/graph           (nodes + edges)
  foreshadowings.py /api/foreshadowings
  ai.py             /api/ai              (chat, ideate, personify, test-connection, stream)
  publish.py        /api/publish
  search.py         /api/search
  settings.py       /api/settings
  skills.py         /api/skills
  mcp.py            /api/mcp
  ai_providers.py   /api/ai/providers
  models.py         /api/models

app/models/         # SQLAlchemy models (10 files, one per table)
app/services/ai/    # AI provider implementations
  base.py                    BaseProvider abstract class
  openai_provider.py         OpenAI SDK
  openai_compatible_provider.py  Any OpenAI-compatible endpoint
  ollama_provider.py         Local Ollama
app/db/             # session.py (async SQLAlchemy) + init_db.py (auto-create tables)
app/core/config.py  # Pydantic settings
app/utils/logger.py  # Module-based logging with log rotation
```

**Key patterns:**
- All routes use `async session: AsyncSession = Depends(get_session)`
- `/api/*` routes mount at both `/api/xxx` (by router) and directly at root (settings, skills, mcp use `/api` prefix without repeating)
- AI provider resolution: `get_provider(name, api_key, base_url, model)` — returns a provider instance with `.chat(messages)` and `.get_name()`
- SSE streaming for `/api/ai/chat/stream` —  returns `StreamingResponse`

### Frontend (Next.js 14 App Router)

```
src/app/
  page.tsx                    # Home — project list + stats panel
  layout.tsx                  # Root layout
  project/[id]/
    page.tsx                  # Project overview
    layout.tsx                # Sidebar nav layout
    writing/page.tsx          # TipTap editor + AI sidebar
    characters/page.tsx       # Character CRUD
    kb/page.tsx               # Knowledge base CRUD + search
    graph/page.tsx            # React Flow visual graph
    foreshadowing/page.tsx    # Foreshadowing management
    publish/page.tsx          # Publish schedule
    search/page.tsx           # Web search + history search
  settings/
    page.tsx                  # 8-tab settings (general/theme/AI/prompts/skills/mcp/modules/logs)
    layout.tsx

src/components/
  ui/        # shadcn/ui primitives (button, card, input, label, switch, textarea)
  editor/    # NovelEditor — TipTap-based rich text editor
  graph/     # Knowledge graph React Flow components
  kb/        # Knowledge base components
  ai/        # AI chat panel

src/lib/
  api-client.ts   # All API fetch wrappers + TypeScript types
```

**Key patterns:**
- API calls proxied via Next.js rewrites (`next.config.js`: `/api/*` → `http://localhost:8001/api/*`)
- Zustand stores in `src/stores/` (ai-store, app-store, kb-store)
- `/settings` wraps all 8 tabs in a single `page.tsx` via `activeTab` state

### Data Model

```
Project ──→ Chapter       (one-to-many)
Project ──→ Character     (one-to-many)
Project ──→ Knowledge     (one-to-many)
Project ──→ GraphNode     (one-to-many)
GraphNode ─→ GraphEdge    (source_id → target_id)
Project ──→ Foreshadowing (one-to-many)
Project ──→ PublishSchedule (one-to-many)
```

SQLite via SQLAlchemy async. Tables auto-created on startup.

## Important Notes

- **Never hardcode API keys.** AI provider config stored in DB `system_config` table, configured via Settings UI.
- `novel-editor.tsx` TipTap SSR warning — `immediatelyRender: false` is needed but missing. Fix when upgrading Next.js.
- AI provider `test-connection` endpoint calls upstream `/v1/models` — if upstream returns empty `data: []`, the UI falls back to a text input.
- AI stream endpoint returns SSE format: `data: {"type":"chunk","content":"..."}\n\n`.
