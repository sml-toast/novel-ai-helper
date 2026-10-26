# 墨笺 · 系统架构（As-Built）

| 项目 | 内容 |
|---|---|
| 文档日期 | 2026-10-26 |
| 文档性质 | **现状架构**——描述代码实际形态，结论均经源码核实 |
| 代码基线 | `8fe921b`（多后端存储 + WebDAV），Next 16.1.3 / React 19.3.0 / TypeScript / Tailwind 3.4 |
| 演进史 | 见 [evolution.md](evolution.md)（含全部 ADR） |
| 读者 | 接手本项目的开发者 |

---

## 一、总览

```
                    ┌────────────────────────────────────────────┐
 浏览器             │  Next.js 16 (App Router, Turbopack)        │
 (novel-ai.         │  systemd: novel-ai-frontend.service        │
  xixikeke.cn)      │  /opt/novel-ai-next · next start -p 3001   │
      │             │                                            │
      │  HTTPS      │  app/page.tsx ("use client" 单页)           │
      └────────────►│   ├─ ManuscriptEditor  稿纸（主角）          │
                    │   ├─ CompanionPanel    墨笺（搭档）          │
        nginx :8888 │   ├─ SettingsPanel     系统设置             │
        ┌──────────►│   └─ SaveToast         保存轻提示           │
        │ location /│                                            │
        │ location  │  lib/（浏览器侧）                            │
        │   /api/   │   ├─ settings.tsx      Context/Provider     │
        └──────────►│   ├─ settings-config   FEATURES 注册表      │
                    │   ├─ ai-client.ts      BYOK 直连模型服务 ───┼──► OpenAI 兼容 /v1
                    │   └─ storage.ts        ApiStore            │
                    │                                            │
                    │  app/api/storage (runtime=nodejs)           │
                    │   └─ lib/server/storage-backends.ts         │
                    │       ├─ md  → 本地 Markdown 文件            │
                    │       ├─ sqlite → sql.js WASM .db           │
                    │       ├─ mysql → mysql2 自动建库建表          │
                    │       └─ WebDAV → gzip PUT（三种格式）        │
                    └────────────────────────────────────────────┘
```

**关键分层**：浏览器只跟两个东西说话——① 用户自配的 AI 端点（BYOK 直连，凭据不出浏览器→模型服务）；② 自家 `/api/storage`（存储凭据随请求传给自家服务端执行）。**没有任何其他后端**。

## 二、目录地图

| 路径 | 职责 |
|---|---|
| `app/layout.tsx` | 根布局：文学衬线字体栈（内联，不用 next/font/google）、SettingsProvider 包裹 |
| `app/page.tsx` | 唯一页面（`"use client"`）：状态编排——文稿状态、自动保存、AI 调用、情绪光 |
| `app/globals.css` | 暖纸渐变 + SVG 噪点 + 顶部情绪光晕；`@property --mood-h`、`--mood-intensity` |
| `app/api/storage/route.ts` | `POST /api/storage`（runtime=nodejs）：`{action: save\|load, config, doc}` |
| `components/ManuscriptEditor.tsx` | 稿纸组件（衬线、行高 2.0、字数统计） |
| `components/CompanionPanel.tsx` | 墨笺搭档（三动作、思考呼吸点、流式回复、移动端抽屉） |
| `components/SettingsPanel.tsx` | 系统设置抽屉（分组渲染、showIf 条件显示、showToggle） |
| `components/SettingsField.tsx` | 字段组件（url/password/text/number/slider/select/toggle） |
| `components/Toggle.tsx` | 无障碍开关（role="switch" + aria-checked） |
| `components/SaveToast.tsx` | 保存轻提示（2s 淡出） |
| `lib/settings-config.ts` | **功能注册表**：FEATURES + 各功能子配置类型（AiConfig/DataConfig/MoodConfig） |
| `lib/settings.tsx` | Settings Context/Provider + 齿轮按钮 + `getConfig<T>` 泛型读取，localStorage 持久化 |
| `lib/ai-client.ts` | OpenAI 兼容流式客户端：`streamAi(config, kind, text, onDelta, signal)` |
| `lib/storage.ts` | 浏览器侧 Store：`ApiStore` → POST `/api/storage`；`ManuscriptDoc` 类型 |
| `lib/server/storage-backends.ts` | **仅服务端**：md/sqlite/mysql 三后端 + WebDAV 压缩推送 |
| `lib/mood.ts` | 情绪词典 + `detectMood()` + `moodHue()` |
| `lib/cn.ts` | className 合并 |
| `legacy/` | 旧零依赖全栈（已废弃，仅历史保留，CI 不覆盖） |

## 三、核心契约

### 3.1 文稿数据模型（`ManuscriptDoc`）

```ts
{ id: "main", title: string, content: string, createdAt: number, updatedAt: number }
```

单篇稿子模型（`id` 固定 `"main"`）。多章节/多稿件是 Roadmap 项。

### 3.2 `/api/storage`（唯一自有 API）

- `POST /api/storage`，body：`{ action: "save" | "load", config: DataConfig, doc?: ManuscriptDoc }`
- 响应 save：`{ ok, backend, cloud?: { ok, error? }, error? }`；load：`{ doc: ManuscriptDoc | null }` 或 `{ ok:false, error }`
- **安全模型**：`config` 由前端设置页生成并随请求传输；凭据只到达用户自己的服务器。`mysqlDatabase` 经白名单清洗（`[^A-Za-z0-9_]` 剔除）防注入。

### 3.3 存储后端（`lib/server/storage-backends.ts`）

| 后端 | 写 | 读 | 要点 |
|---|---|---|---|
| `md` | `# 标题\n\n正文` 覆写文件 | 解析首行 `# ` 为标题 | `ensureDir` 自动建目录 |
| `sqlite` | sql.js `INSERT OR REPLACE` + `export()` 落盘 | `SELECT ... WHERE id='main'` | 表 `manuscripts(id,title,content,created_at,updated_at)`；WASM 免原生编译 |
| `mysql` | `CREATE DATABASE IF NOT EXISTS` → 建表 → upsert | 同上 SELECT | 库名白名单；每次短连接（`conn.end()`） |
| `webdav` | MKCOL 建目录 → PUT gzip | （未实现，见 Roadmap） | md→`novel.md.gz`；sqlite→`novel.sqlite.sql.gz`；mysql→`novel.mysql.sql.gz`；失败仅记 `cloud.error`，不影响主保存 |

### 3.4 设置注册表（扩展中枢）

```ts
// lib/settings-config.ts
FEATURES: FeatureDef[]  // { id, title, desc, group, defaultEnabled, showToggle?, fields? }
FieldDef                // { key, label, type, default, showIf?, options?, min/max/step?, hint? }
```

**新增功能 = 追加一项 FeatureDef**，自动获得：设置页条目、启用开关（除非 `showToggle:false`）、子配置表单（含条件显示）、localStorage 持久化、`getConfig<T>()` 类型安全读取。当前注册：`ai`、`data`（`showToggle:false` 常开）、`mood`。

## 四、关键数据流

### 4.1 写→存→恢复（闭环）

```
编辑 → 防抖 1.2s → getStore(config).save(doc) → POST /api/storage → 后端落盘
挂载 → hydration 完成 → getStore(config).load() → 恢复标题/正文 → loaded=true
```

- 存储配置变更即时生效（`getConfig("data")` 在每次 effect 执行时读取）。
- 云端 WebDAV 是 save 的旁路（fire-and-forget 语义，失败降级）。

### 4.2 AI 三动作

```
点按钮 → handleAction(kind) → 分支：
  ├─ ai 未启用 → 禁用态（面板提示）
  ├─ ai 启用 + 无 Key → 本地演示文案（打字机）
  └─ ai 启用 + 有 Key → streamAi(cfg, kind, text, onDelta)
        → fetch(baseUrl + /chat/completions, stream:true)
        → SSE 解析 delta → setResponse 累加
        → 失败：面板内错误提示，回退本地演示
```

kind → 提示词映射：`continue`（续写）/ `polish`（润色）/ `foreshadow`（找伏笔）。

### 4.3 情绪光

```
正文变化 → detectMood(最近文本) → moodHue(情绪) → 设 CSS 变量 --mood-h
         → @property 动画平滑过渡 1.2s
设置强度 → --mood-intensity（0~0.8）
```

## 五、构建与运行

| 项 | 值 |
|---|---|
| 框架 | Next 16.1.3（App Router，Turbopack build） |
| 运行 | `next start -p 3001`，systemd `novel-ai-frontend.service` |
| 验证三关 | `npx eslint app components lib` / `npm run typecheck` / `npm run build` |
| CI | GitHub Actions：lint · typecheck · build（`.github/workflows/ci.yml`） |
| 依赖注意 | `sql.js`、`mysql2` 均纯 JS/WASM，**无原生编译**；`.npmrc` 含 `legacy-peer-deps` |

**Turbopack 红线**：服务端代码里 `require.resolve("包名")` 会被静态编译成模块 ID 数字，后续路径操作报错。对策：依赖包自身默认定位（sql.js 的 wasm 即如此）+ `next.config.mjs` 的 `serverExternalPackages: ["sql.js"]`。

## 六、安全模型

1. **密钥分层**：AI Key 只存浏览器 localStorage、只从浏览器直连模型服务；存储凭据（MySQL/WebDAV 密码）只随请求到达自家 Route Handler。
2. **无账号体系**：公网可直接访问页面；存储 API 不做鉴权——威胁模型是"个人自部署工具"，若需公网强隔离应在 nginx 层加 Basic Auth（见部署文档 TODO）。
3. **注入防护**：MySQL 库名白名单清洗；SQL 一律参数化（除库名/表名拼接，且均经白名单）。
4. **文档红线**：任何密钥不写入文档/源码/提交。

## 七、已知边界（如实记录）

- 单篇稿子模型；WebDAV 只有推送没有恢复；MySQL 真实实例连通尚未实测（错误路径已测）；`/api/storage` 无鉴权与速率限制；md/sqlite/mysql 之间的**迁移**未做（切后端=新起一份，旧数据需手工搬）。

## 八、变更记录

| 日期 | 变更 |
|---|---|
| 2026-10-26 | 按墨笺 v2（8fe921b）重写；旧版 as-built 架构移入 `archive/2026-09-19-pre-rebuild/architecture/` |
