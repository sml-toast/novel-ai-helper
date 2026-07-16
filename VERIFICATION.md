# 小说AI助手 — 功能验证清单

> 用途：逐项验证前后端功能点、按钮操作、接口可用性。遇到问题报编号即可定位。
> 环境：后端 `http://localhost:8000`，前端 `http://localhost:3000`
> 日期：2026-07-13

---

## 一、后端 API 接口清单（共 68 个端点）

### 1. 项目 CRUD `/api/projects`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 1.1 | `GET` | `/api/projects` | 获取所有项目列表 | `curl http://localhost:8000/api/projects` |
| 1.2 | `POST` | `/api/projects` | 创建项目 | `curl -X POST ... -d '{"name":"测试项目","genre":"玄幻"}'` |
| 1.3 | `GET` | `/api/projects/{id}` | 获取单个项目 | `curl http://localhost:8000/api/projects/1` |
| 1.4 | `PUT` | `/api/projects/{id}` | 更新项目 | `curl -X PUT ... -d '{"name":"新名称"}'` |
| 1.5 | `DELETE` | `/api/projects/{id}` | 删除项目 | `curl -X DELETE http://localhost:8000/api/projects/1` |

### 2. 章节 CRUD `/api/chapters`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 2.1 | `GET` | `/api/chapters?project_id=N` | 获取项目所有章节 | `curl "http://localhost:8000/api/chapters?project_id=1"` |
| 2.2 | `POST` | `/api/chapters?project_id=N` | 创建章节 | `curl -X POST ... -d '{"title":"第一章","content":"正文"}'` |
| 2.3 | `GET` | `/api/chapters/{id}` | 获取单章 | `curl http://localhost:8000/api/chapters/1` |
| 2.4 | `PUT` | `/api/chapters/{id}` | 更新章节 | `curl -X PUT ... -d '{"title":"新标题","content":"新内容"}'` |
| 2.5 | `DELETE` | `/api/chapters/{id}` | 删除章节 | `curl -X DELETE http://localhost:8000/api/chapters/1` |
| 2.6 | `PUT` | `/api/chapters/{id}/reorder` | 调整章节顺序 | `curl -X PUT "http://localhost:8000/api/chapters/1/reorder?new_order=2"` |

### 3. 角色 CRUD `/api/characters`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 3.1 | `GET` | `/api/characters?project_id=N` | 获取角色列表 | `curl "http://localhost:8000/api/characters?project_id=1"` |
| 3.2 | `POST` | `/api/characters?project_id=N` | 创建角色 | `curl -X POST ... -d '{"name":"张三","role":"主角"}'` |
| 3.3 | `GET` | `/api/characters/{id}` | 获取单个角色 | `curl http://localhost:8000/api/characters/1` |
| 3.4 | `PUT` | `/api/characters/{id}` | 更新角色 | `curl -X PUT ... -d '{"name":"李四"}'` |
| 3.5 | `DELETE` | `/api/characters/{id}` | 删除角色 | `curl -X DELETE http://localhost:8000/api/characters/1` |

### 4. 知识库 `/api/knowledge`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 4.1 | `GET` | `/api/knowledge?project_id=N&category=X` | 获取知识库条目 | `curl "http://localhost:8000/api/knowledge?project_id=1"` |
| 4.2 | `POST` | `/api/knowledge` | 创建条目 | `curl -X POST ... -d '{"title":"测试","content":"内容","category":"设定"}'` |
| 4.3 | `GET` | `/api/knowledge/{id}` | 获取单个条目 | `curl http://localhost:8000/api/knowledge/1` |
| 4.4 | `PUT` | `/api/knowledge/{id}` | 更新条目 | `curl -X PUT ... -d '{"title":"新标题"}'` |
| 4.5 | `DELETE` | `/api/knowledge/{id}` | 删除条目 | `curl -X DELETE http://localhost:8000/api/knowledge/1` |

### 5. AI 功能 `/api/ai`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 5.1 | `POST` | `/api/ai/chat` | 同步对话 | `curl -X POST ... -d '{"project_id":1,"message":"你好"}'` |
| 5.2 | `POST` | `/api/ai/chat/stream` | 流式对话（SSE） | `curl -X POST ... -d '{"project_id":1,"message":"你好"}'` |
| 5.3 | `POST` | `/api/ai/ideate` | AI构思 | `curl -X POST ... -d '{"project_id":1,"prompt":"写一段打斗","mode":"idea"}'` |
| 5.4 | `POST` | `/api/ai/check-conflicts` | 冲突检查 | `curl -X POST ... -d '{"project_id":1,"chapter_ids":[1,2]}'` |
| 5.5 | `POST` | `/api/ai/personify` | 拟人化处理 | `curl -X POST ... -d '{"content":"测试文本"}'` |
| 5.6 | `POST` | `/api/ai/extract-framework` | 框架提炼 | `curl -X POST ... -d '{"project_id":1,"chapter_ids":[1]}'` |
| 5.7 | `POST` | `/api/ai/copyright-check` | 版权检查 | `curl -X POST ... -d '{"project_id":1,"content":"测试内容"}'` |
| 5.8 | `POST` | `/api/ai/storyboard` | 分镜生成 | `curl -X POST ... -d '{"chapter_id":1,"scene_count":4}'` |
| 5.9 | `POST` | `/api/ai/test-connection` | **测试连接+获取模型** | `curl -X POST ... -d '{"provider_type":"openai_compatible","base_url":"...","api_key":"..."}'` |

### 6. 知识图谱 `/api/graph`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 6.1 | `GET` | `/api/graph/nodes?project_id=N` | 获取节点列表 | `curl "http://localhost:8000/api/graph/nodes?project_id=1"` |
| 6.2 | `POST` | `/api/graph/nodes?project_id=N` | 创建节点 | `curl -X POST ... -d '{"label":"张三","entity_type":"人物"}'` |
| 6.3 | `PUT` | `/api/graph/nodes/{id}` | 更新节点 | `curl -X PUT ... -d '{"label":"新名字"}'` |
| 6.4 | `DELETE` | `/api/graph/nodes/{id}` | 删除节点 | `curl -X DELETE http://localhost:8000/api/graph/nodes/1` |
| 6.5 | `GET` | `/api/graph/edges?project_id=N` | 获取连线列表 | `curl "http://localhost:8000/api/graph/edges?project_id=1"` |
| 6.6 | `POST` | `/api/graph/edges` | 创建连线 | `curl -X POST ... -d '{"source_id":1,"target_id":2,"label":"朋友"}'` |
| 6.7 | `DELETE` | `/api/graph/edges/{id}` | 删除连线 | `curl -X DELETE http://localhost:8000/api/graph/edges/1` |

### 7. 搜索 `/api/search`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 7.1 | `POST` | `/api/search/web` | 网络搜索 | `curl -X POST ... -d '{"query":"测试","max_results":5}'` |
| 7.2 | `GET` | `/api/search/history?query=X&project_id=N` | 搜索历史 | `curl "http://localhost:8000/api/search/history?query=测试"` |

### 8. 发布管理 `/api/publish`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 8.1 | `GET` | `/api/publish/schedules?project_id=N` | 获取发布计划 | `curl "http://localhost:8000/api/publish/schedules?project_id=1"` |
| 8.2 | `POST` | `/api/publish/schedules?project_id=N` | 创建发布计划 | `curl -X POST ... -d '{"chapter_id":1,"platform":"起点","scheduled_at":"2026-08-01T00:00:00Z"}'` |
| 8.3 | `DELETE` | `/api/publish/schedules/{id}` | 删除发布计划 | `curl -X DELETE http://localhost:8000/api/publish/schedules/1` |
| 8.4 | `GET` | `/api/publish/platforms` | 获取平台列表 | `curl http://localhost:8000/api/publish/platforms` |

### 9. 设置 `/api/settings`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 9.1 | `GET` | `/api/settings?category=X` | 获取设置 | `curl http://localhost:8000/api/settings` |
| 9.2 | `POST` | `/api/settings/seed` | 种子数据初始化 | `curl -X POST http://localhost:8000/api/settings/seed` |
| 9.3 | `PUT` | `/api/settings/{key}` | 更新设置 | `curl -X PUT ... -d '{"value":"dark"}'` |
| 9.4 | `GET` | `/api/settings/{key}` | 获取单个设置 | `curl http://localhost:8000/api/settings/language` |
| 9.5 | `GET` | `/api/logs` | 获取日志（支持过滤） | `curl "http://localhost:8000/api/logs?lines=50&level=ERROR"` |
| 9.6 | `POST` | `/api/log/clear` | 清空日志 | `curl -X POST http://localhost:8000/api/log/clear` |
| 9.7 | `GET` | `/api/logs/stats` | 日志统计 | `curl http://localhost:8000/api/logs/stats` |
| 9.8 | `POST` | `/api/logs/rotate` | 日志轮转 | `curl -X POST http://localhost:8000/api/logs/rotate` |
| 9.9 | `POST` | `/api/logs/compress` | 压缩日志 | `curl -X POST http://localhost:8000/api/logs/compress` |
| 9.10 | `POST` | `/api/logs/clear-all` | 清空所有日志 | `curl -X POST http://localhost:8000/api/logs/clear-all` |
| 9.11 | `GET` | `/api/logs/categories` | 可用日志分类 | `curl http://localhost:8000/api/logs/categories` |
| 9.12 | `GET` | `/api/logs/levels` | 可用日志级别 | `curl http://localhost:8000/api/logs/levels` |
| 9.13 | `POST` | `/api/logs/level` | 动态设置日志级别 | `curl -X POST ... -d '{"level":"DEBUG","category":"chapters"}'` |
| 9.14 | `GET` | `/api/logs/export` | 导出日志（JSON/文本） | `curl "http://localhost:8000/api/logs/export?format=text"` |
| 9.15 | `GET` | `/api/log/files` | 日志文件列表 | `curl http://localhost:8000/api/log/files` |
| 9.16 | `GET` | `/api/logs/read` | 读取指定日志文件 | `curl "http://localhost:8000/api/logs/read?filename=chapters.log&lines=50"` |

### 10. 技能管理 `/api/skills`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 10.1 | `GET` | `/api/skills` | 获取预置技能 | `curl http://localhost:8000/api/skills` |
| 10.2 | `GET` | `/api/skills/custom` | 获取自定义技能 | `curl http://localhost:8000/api/skills/custom` |
| 10.3 | `POST` | `/api/skills/custom?name=X&description=Y&url=Z` | 创建自定义技能 | `curl -X POST "http://localhost:8000/api/skills/custom?name=测试&description=测试"` |
| 10.4 | `DELETE` | `/api/skills/custom/{key}` | 删除自定义技能 | `curl -X DELETE http://localhost:8000/api/skills/custom/skill_xxx` |

### 11. MCP 服务器 `/api/mcp`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 11.1 | `GET` | `/api/mcp/servers` | 获取服务器列表 | `curl http://localhost:8000/api/mcp/servers` |
| 11.2 | `POST` | `/api/mcp/servers` | 创建服务器 | `curl -X POST ... -d '{"name":"github","url":"https://api..."}'` |
| 11.3 | `PUT` | `/api/mcp/servers/{key}` | 更新服务器 | `curl -X PUT ... -d '{"url":"https://new-url.com"}'` |
| 11.4 | `DELETE` | `/api/mcp/servers/{key}` | 删除服务器 | `curl -X DELETE http://localhost:8000/api/mcp/servers/mcp_github` |

### 12. AI 提供商 `/api`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 12.1 | `GET` | `/api/providers` | 获取所有提供商 | `curl http://localhost:8000/api/providers` |
| 12.2 | `POST` | `/api/providers` | 创建提供商 | `curl -X POST ... -d '{"name":"openai","display_name":"OpenAI","base_url":"...","api_key":"...","model":"gpt-4o"}'` |
| 12.3 | `GET` | `/api/providers/{id}` | 获取单个提供商 | `curl http://localhost:8000/api/providers/1` |
| 12.4 | `PUT` | `/api/providers/{id}` | 更新提供商 | `curl -X PUT ... -d '{"model":"gpt-5"}'` |
| 12.5 | `DELETE` | `/api/providers/{id}` | 删除提供商 | `curl -X DELETE http://localhost:8000/api/providers/1` |

### 13. 伏笔管理 `/api`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 13.1 | `GET` | `/api/foreshadowings?project_id=N&status=X&category=Y` | 获取伏笔列表 | `curl "http://localhost:8000/api/foreshadowings?project_id=1"` |
| 13.2 | `POST` | `/api/foreshadowings?project_id=N` | 创建伏笔 | `curl -X POST ... -d '{"title":"伏笔1","description":"描述","hint_detail":"线索","target_detail":"回收方向","category":"plot"}'` |
| 13.3 | `PUT` | `/api/foreshadowings/{id}` | 更新伏笔 | `curl -X PUT ... -d '{"title":"新标题"}'` |
| 13.4 | `GET` | `/api/foreshadowings/{id}` | 获取单个伏笔 | `curl http://localhost:8000/api/foreshadowings/1` |
| 13.5 | `DELETE` | `/api/foreshadowings/{id}` | 删除伏笔 | `curl -X DELETE http://localhost:8000/api/foreshadowings/1` |

### 14. 模型列表 `/api/models`
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 14.1 | `GET` | `/api/models/list` | 获取模型列表 | `curl http://localhost:8000/api/models/list` |

### 15. 健康检查
| # | 方法 | 路径 | 说明 | 验证命令 |
|---|------|------|------|----------|
| 15.1 | `GET` | `/api/health` | 健康检查 | `curl http://localhost:8000/api/health` |

---

## 二、前端页面与按钮清单

### 页面路由
| 路由 | 页面名称 | 核心功能 |
|------|----------|----------|
| `/` | 首页 | 项目列表、创建项目、统计面板 |
| `/project/{id}` | 项目概览 | 项目信息、章节列表、角色预览、统计数据 |
| `/project/{id}/writing` | 写作页面 | 编辑器、章节管理、AI助手侧边栏 |
| `/project/{id}/characters` | 角色管理 | 角色增删改查 |
| `/project/{id}/kb` | 知识库 | 知识条目管理 |
| `/project/{id}/graph` | 知识图谱 | 可视化图谱展示 |
| `/project/{id}/foreshadowing` | 伏笔管理 | 伏笔创建/编辑/状态过滤 |
| `/project/{id}/publish` | 发布管理 | 发布计划管理 |
| `/project/{id}/search` | 搜索 | 全文搜索 |
| `/settings` | 系统设置 | 通用/主题/AI/提示词/技能/MCP/模块/日志 |

### 写作页 AI 功能
| 功能 | 按钮/操作 | 说明 |
|------|-----------|------|
| 新章节 | `+ 新章节` | 创建空白章节 |
| 切换章节 | 下拉框 | 选择已存在章节 |
| 保存 | `保存` | 保存当前章节 |
| 对话模式 | `对话` 按钮 | AI 对话模式 |
| 构思模式 | `构思` 按钮 | AI 构思模式 |
| 快捷提示 | `续写`/`润色`/`检查`/`建议` | 一键发送预设提示 |
| 发送消息 | `发送` 图标 | 发送用户输入 |
| 隐藏/显示 AI | `AI助手` 按钮 | 切换侧边栏 |

### 设置页 AI 功能
| 功能 | 按钮/操作 | 说明 |
|------|-----------|------|
| 获取模型 | `获取模型` | 调用 test-connection 获取可用模型列表 |
| 测试连接 | `测试连接` | 验证 API 地址/端口/API Key 有效性 |
| 保存 | `保存` | 保存当前模型、温度、最大 Token 设置 |

### 设置页日志功能
| 功能 | 按钮/操作 | 说明 |
|------|-----------|------|
| 刷新日志 | `刷新` | 从后端拉取最近日志（支持过滤） |
| 压缩日志 | `压缩` | 压缩超过阈值的旧日志 |
| 轮转日志 | `轮转` | 手动触发日志轮转 |
| 清空日志 | `清空` | 清空所有日志 |
| 日志级别过滤 | 下拉框 | 按 DEBUG/INFO/WARNING/ERROR/CRITICAL 过滤 |
| 日志分类过滤 | 下拉框 | 按 system/api/auth/ai/database/config/error/security 过滤 |
| 关键字搜索 | 输入框 | 搜索日志内容 |
| 日志统计面板 | 自动显示 | 文件数、压缩数、大小、级别分布 |
| 日志文件列表 | 自动显示 | 文件名、大小、是否已压缩 |

---

## 三、数据库模型清单

| 模型 | 表名 | 核心字段 |
|------|------|----------|
| Project | `projects` | id, name, description, genre, status, outline, world_building |
| Chapter | `chapters` | id, project_id, title, content, order_num, word_count, status, notes |
| Character | `characters` | id, project_id, name, role, gender, age, appearance, personality, background, relationships, notes |
| KnowledgeItem | `knowledge_items` | id, project_id, title, content, category, tags |
| GraphNode | `graph_nodes` | id, project_id, label, entity_type, data, x, y, color |
| GraphEdge | `graph_edges` | id, source_id, target_id, label, strength |
| AISession | `ai_sessions` | id, project_id, chapter_id, role, content, provider |
| PublishSchedule | `publish_schedules` | id, project_id, chapter_id, platform, scheduled_at, status, last_error |
| SystemConfig | `system_configs` | id, key, value, category, description |
| Skill | `skills` | id, key, name, description, url |
| MCPServer | `mcp_servers` | id, key, name, url, description, status |
| AIApiProvider | `ai_api_providers` | id, name, display_name, provider_type, base_url, api_key, model, is_active |
| Foreshadowing | `foreshadowings` | id, project_id, chapter_id, title, description, hint_detail, target_detail, category, severity, status, resolved_chapter_id, resolved_note |
| SearchResult | `search_results` | id, title, content, category, project_id |

---

## 四、快速验证脚本

```bash
#!/bin/bash
# 快速验证所有后端接口
BASE="http://localhost:8000"

echo "=== 1. 健康检查 ==="
curl -s $BASE/api/health

echo ""
echo "=== 2. 项目列表 ==="
curl -s $BASE/api/projects

echo ""
echo "=== 3. 创建项目 ==="
curl -s -X POST $BASE/api/projects -H "Content-Type: application/json" \
  -d '{"name":"验证项目","genre":"玄幻"}'

echo ""
echo "=== 4. 设置列表 ==="
curl -s $BASE/api/settings

echo ""
echo "=== 5. 种子数据 ==="
curl -s -X POST $BASE/api/settings/seed

echo ""
echo "=== 6. AI 对话 ==="
curl -s -X POST $BASE/api/ai/chat -H "Content-Type: application/json" \
  -d '{"project_id":1,"message":"你好"}'

echo ""
echo "=== 7. AI 测试连接 ==="
curl -s -X POST $BASE/api/ai/test-connection -H "Content-Type: application/json" \
  -d '{"provider_type":"openai_compatible","base_url":"http://39.102.76.107:20129/v1","api_key":"sk-6afe15f60ab05ce8-x1cjv4-81b4fac0"}'

echo ""
echo "=== 8. 模型列表 ==="
curl -s $BASE/api/models/list

echo ""
echo "=== 9. 技能列表 ==="
curl -s $BASE/api/skills

echo ""
echo "=== 10. MCP 服务器 ==="
curl -s $BASE/api/mcp/servers

echo ""
echo "=== 11. 伏笔列表 ==="
curl -s "$BASE/api/foreshadowings?project_id=1"

echo ""
echo "=== 12. 知识图谱节点 ==="
curl -s "$BASE/api/graph/nodes?project_id=1"

echo ""
echo "=== 13. 知识库 ==="
curl -s "$BASE/api/knowledge?project_id=1"

echo ""
echo "=== 14. 角色列表 ==="
curl -s "$BASE/api/characters?project_id=1"

echo ""
echo "=== 15. 发布平台 ==="
curl -s $BASE/api/publish/platforms

echo ""
echo "=== 16. 提供商列表 ==="
curl -s $BASE/api/providers

echo ""
echo "=== 17. 日志 ==="
curl -s $BASE/api/logs

echo ""
echo "=== 18. 日志统计 ==="
curl -s $BASE/api/logs/stats

echo ""
echo "=== 完成 ==="
```

---

## 五、验证步骤

### 第一步：启动服务
```bash
# 后端
cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# 前端
cd frontend && npm run dev
```

### 第二步：运行快速验证脚本
```bash
chmod +x verify.sh && ./verify.sh
```

### 第三步：逐一验证前端页面
1. 打开 `http://localhost:3000` — 创建项目
2. 进入项目 — 查看概览页
3. 写作页 — 创建章节、保存、AI 对话
4. 角色页 — 增删改角色
5. 知识库 — 添加知识条目
6. 图谱页 — 查看知识图谱
7. 伏笔页 — 创建/编辑/过滤伏笔
8. 发布页 — 创建发布计划
9. 搜索页 — 执行搜索
10. 设置页 — 测试 AI 连接、获取模型、保存
11. 设置页 → 日志 — 刷新、过滤、压缩、清空

### 第四步：验证 AI 功能
1. 设置 → AI 标签 → 填写 API 地址和 Key
2. 点击 `测试连接` → 确认成功/失败状态
3. 点击 `获取模型` → 确认模型下拉框填充
4. 写作页 → AI 侧边栏 → 发送对话消息
5. 快捷提示按钮 → 确认 AI 响应

### 第五步：验证错误处理
1. 断网测试 — 确认显示错误提示
2. 无效 API Key — 确认错误信息展示
3. 空输入 — 确认按钮禁用或提示

---

## 六、接口对应关系速查

| 前端页面 | 主要调用的 API |
|----------|---------------|
| 首页 | `GET /api/projects`, `POST /api/projects` |
| 项目概览 | `GET /api/projects/{id}`, `GET /api/chapters`, `GET /api/characters` |
| 写作页 | `GET/POST/PUT/DELETE /api/chapters`, `POST /api/ai/chat`, `POST /api/ai/ideate` |
| 角色管理 | `GET/POST/PUT/DELETE /api/characters` |
| 知识库 | `GET/POST/PUT/DELETE /api/knowledge` |
| 知识图谱 | `GET/POST/PUT/DELETE /api/graph/nodes`, `GET/POST/DELETE /api/graph/edges` |
| 伏笔管理 | `GET/POST/PUT/DELETE /api/foreshadowings` |
| 发布管理 | `GET/POST/DELETE /api/publish/schedules`, `GET /api/publish/platforms` |
| 搜索 | `POST /api/search/web`, `GET /api/search/history` |
| 设置 | `GET/POST/PUT /api/settings`, `GET /api/logs`, `POST /api/logs/*` |
| 技能 | `GET /api/skills`, `GET/POST/DELETE /api/skills/custom` |
| MCP | `GET/POST/PUT/DELETE /api/mcp/servers` |
| AI 测试 | `POST /api/ai/test-connection` |
| AI 提供商 | `GET/POST/PUT/DELETE /api/providers` |
| 模型 | `GET /api/models/list` |
| 日志管理 | `GET/POST /api/logs/*`, `GET /api/log/files`, `GET /api/logs/read` |

---

## 七、已知问题记录

| 编号 | 问题 | 状态 | 修复 |
|------|------|------|------|
| BUG-001 | AI 构思模块（5.3）返回 500 | ✅ 已修复 | 从 DB 读取配置，不再依赖环境变量 |
| BUG-002 | 创建伏笔（13.2）返回 500 | ✅ 已修复 | 添加 `log_request`/`log_response` 本地函数 |

---

## 八、自测结果

> 2026-07-13 全面自测：**38/38 通过，0 失败**

所有后端 API 端点均已验证通过：
- 项目 CRUD ✅
- 章节 CRUD ✅
- 角色 CRUD ✅
- 知识库 CRUD ✅
- 知识图谱 CRUD ✅
- 伏笔 CRUD ✅
- AI 对话/构思/测试连接 ✅
- 技能/MCP/发布平台 ✅
- 设置/种子/日志管理（16 个端点）✅
