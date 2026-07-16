# 小说AI助手

一个面向网文作者的 AI 辅助创作平台，集成多模型支持、知识图谱、伏笔追踪、发布管理等功能。

[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green)](https://fastapi.tiangolo.com/)
[![SQLite](https://img.shields.io/badge/DB-SQLite-lightgrey)](https://www.sqlite.org/)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

## 功能概览

| 模块 | 功能 |
|------|------|
| 📝 **写作编辑器** | 基于 TipTap 的富文本编辑器，支持 H1/H2/列表/代码块，自动保存 |
| 🤖 **AI 助手** | 对话、构思、续写、润色、冲突检查、拟人化、版权警示、分镜生成 |
| 👥 **角色管理** | 角色 CRUD，AI 自动生成主角/反派档案 |
| 📚 **知识库** | 世界观设定、设定集管理，全文搜索与分类筛选 |
| 🔗 **知识图谱** | React Flow 可视化画布，节点/连线管理，关系梳理 |
| ⏳ **伏笔追踪** | 伏笔创建、状态管理（待回收/已回收/已放弃）、分类筛选 |
| 📢 **发布管理** | 多平台发布计划，定时发布，进度跟踪 |
| 🔍 **搜索** | 网络搜索（mock）+ 历史文档全文检索 |
| ⚙️ **系统设置** | 多语言、主题、AI 提供商配置、提示词预设、技能管理、MCP 服务器、日志查看 |

## 支持的 AI 提供商

- **OpenAI** — GPT-4 / GPT-3.5 等
- **Anthropic Claude** — Claude 系列模型
- **自定义兼容端点** — 任何 OpenAI API 格式的代理服务（如 vLLM、LiteLLM）
- **Ollama** — 本地运行开源模型

## 技术栈

### 前端

```
Next.js 14 (App Router)
├── React 18 + TypeScript
├── Tailwind CSS + shadcn/ui 组件
├── TipTap 2 — 富文本编辑器
├── @xyflow/react — 知识图谱可视化
├── Zustand — 状态管理
└── @tanstack/react-query — 数据请求
```

### 后端

```
FastAPI
├── SQLAlchemy (async) — ORM
├── Alembic — 数据库迁移
├── SQLite — 数据存储
└── OpenAI Python SDK — AI 调用
```

## 架构图

```
┌─────────────────────────────────────────────────────┐
│                    浏览器                            │
│                                                     │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐ │
│  │   项目首页    │  │  写作编辑器   │  │  系统设置   │ │
│  │ (项目列表)   │  │ (TipTap)     │  │ (8个Tab)   │ │
│  └──────┬──────┘  └──────┬───────┘  └─────┬──────┘ │
│         │                │                 │         │
│  ┌──────┴────────────────┴─────────────────┴──────┐ │
│  │           Next.js Rewrite (/api/*)             │ │
│  └──────────────────┬─────────────────────────────┘ │
└─────────────────────┼───────────────────────────────┘
                      │ HTTP
┌─────────────────────┼───────────────────────────────┐
│                    后端 FastAPI                       │
│                                                     │
│  /api/projects      项目管理                        │
│  /api/chapters      章节管理                        │
│  /api/characters    角色管理                        │
│  /api/knowledge     知识库                          │
│  /api/graph         知识图谱                         │
│  /api/foreshadowings 伏笔追踪                        │
│  /api/publish       发布管理                        │
│  /api/search        搜索                             │
│  /api/settings      系统设置                        │
│  /api/skills        技能管理                        │
│  /api/mcp           MCP 服务器管理                   │
│  /api/ai            AI 对话/流式/测试连接             │
│                                                     │
│  ┌─────────────────────────────┐                    │
│  │     AI Provider 层          │                    │
│  │  OpenAI / Claude / Ollama   │                    │
│  │  / OpenAI-Compatible        │                    │
│  └──────────┬──────────────────┘                    │
└─────────────┼───────────────────────────────────────┘
              │
      ┌───────┴───────┐
      │  OpenAI API   │  ← 第三方 AI 服务
      │  Claude API   │
      │  Ollama Local │
      │  vLLM / ...   │
      └───────────────┘
              │
      ┌───────┴───────┐
      │   SQLite DB   │
      │  (.db file)   │
      └───────────────┘
```

## 快速开始

### 环境要求

- Node.js ≥ 18
- Python ≥ 3.10
- （可选）Docker + Docker Compose

### 方式一：本地开发

#### 1. 启动后端

```bash
cd backend

# 创建虚拟环境
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt

# 设置环境变量
export OPENAI_API_KEY="sk-..."
export ANTHROPIC_API_KEY="sk-..."  # 可选

# 启动服务（默认端口 8001）
uvicorn app.main:app --reload --port 8001
```

后端启动后访问 `http://localhost:8001/docs` 查看 Swagger API 文档。

#### 2. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 修改 next.config.js 中的 API 地址
# destination: 'http://localhost:8001/api/:path*'

# 启动开发服务器
npm run dev
```

前端访问 `http://localhost:3000`。

### 方式二：Docker Compose

```bash
# 构建并启动
docker compose up --build

# 前端 → http://localhost:3000
# 后端 API 文档 → http://localhost:8000/docs
```

## API 端点一览

| 前缀 | 模块 | 端点数 |
|------|------|--------|
| `/api/projects` | 项目 CRUD | 5 |
| `/api/chapters` | 章节 CRUD + 排序 | 6 |
| `/api/characters` | 角色 CRUD | 5 |
| `/api/knowledge` | 知识库 CRUD + 搜索 | 6 |
| `/api/graph` | 图谱节点/边 | 7 |
| `/api/foreshadowings` | 伏笔 CRUD | 5 |
| `/api/publish` | 发布计划 + 平台 | 4 |
| `/api/search` | 网络搜索 + 历史搜索 | 3 |
| `/api/settings` | 系统配置 CRUD | 4 |
| `/api/skills` | 预置/自定义技能 | 4 |
| `/api/mcp` | MCP 服务器管理 | 4 |
| `/api/ai` | AI 对话/流式/测试 | 10 |
| `/api/logs` | 日志查询/压缩/轮转 | 5 |

共 **68+** 个 API 端点。

## 数据库结构

```
Project         Chapter         Character
    │               │                │
    ├───● 一对多 ●──┤                │
    │               │                │
Knowledge        GraphNode          Foreshadowing
    │               │                │
    └───● 一对多 ●──┴────────────────┘
                              │
                       GraphEdge (source_id → target_id)
```

所有数据存储在 SQLite 文件中（`data/xiaoshuoxiezuo.db`）。

## 页面路由

```
/                    项目首页（列表 + 统计）
/project/[id]        项目概览
/project/[id]/writing   写作编辑器
/project/[id]/characters 角色管理
/project/[id]/kb        知识库
/project/[id]/graph     知识图谱
/project/[id]/foreshadowing 伏笔追踪
/project/[id]/publish   发布管理
/project/[id]/search    搜索
/settings             系统设置
```

## 设置页 Tab

| Tab | 内容 |
|-----|------|
| 通用 | 界面语言（中/英/日/韩） |
| 主题 | 明暗模式、强调色、编辑器字号 |
| AI | 提供商选择、API Key/地址、模型、温度、Token 限制、测试连接 |
| 提示词 | 6 种预设提示词编辑（对话/构思/冲突/拟人化/版权/分镜） |
| 技能 | 预置技能开关 + 自定义技能增删 |
| MCP | MCP 服务器配置 |
| 模块 | 知识图谱/发布管理/搜索模块开关 |
| 日志 | 日志文件选择、级别/分类筛选、关键字搜索、压缩/轮转/清空 |

## 项目结构

```
novel-ai-helper/
├── backend/                  # FastAPI 后端
│   ├── app/
│   │   ├── api/             # 15 个路由文件
│   │   ├── core/            # 配置
│   │   ├── db/              # 数据库连接 + 初始化
│   │   ├── models/          # SQLAlchemy 模型（10 个）
│   │   ├── schemas/         # Pydantic 验证
│   │   ├── services/ai/     # AI Provider 实现
│   │   │   ├── base.py
│   │   │   ├── openai_provider.py
│   │   │   ├── openai_compatible_provider.py
│   │   │   └── ollama_provider.py
│   │   ├── utils/           # 工具（日志）
│   │   └── main.py          # FastAPI 入口
│   ├── alembic/             # 数据库迁移
│   └── requirements.txt
├── frontend/                 # Next.js 前端
│   ├── src/
│   │   ├── app/             # App Router 页面
│   │   │   ├── page.tsx     # 首页
│   │   │   ├── project/[id]/ # 项目子页面（9 个路由）
│   │   │   └── settings/    # 系统设置
│   │   ├── components/
│   │   │   ├── ui/          # shadcn/ui 基础组件
│   │   │   ├── editor/      # TipTap 编辑器
│   │   │   ├── graph/       # 知识图谱
│   │   │   ├── kb/          # 知识库组件
│   │   │   └── ai/          # AI 聊天组件
│   │   ├── lib/             # API 客户端
│   │   ├── stores/          # Zustand store
│   │   └── hooks/           # 自定义 Hooks
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## 开发指南

### 添加新的 AI 提供商

1. 在 `backend/app/services/ai/` 下新建 provider 类，继承 `BaseProvider`
2. 实现 `chat(messages)` 和 `get_name()` 方法
3. 在 `ai_providers.py` 的 `get_provider()` 中添加映射

### 添加新的 API 端点

1. 在 `backend/app/api/` 下新建路由文件
2. 在 `backend/app/main.py` 中 `include_router`
3. 在 `frontend/src/lib/api-client.ts` 中添加对应函数

## 许可证

MIT
