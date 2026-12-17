# 墨笺 · 开发文档

| 项目 | 内容 |
|---|---|
| 文档日期 | 2026-10-26 |
| 代码基线 | `8fe921b`，Next 16.1.3 / React 19.3.0 |
| 前置阅读 | [架构文档](../architecture/architecture.md)（模块地图与契约） |
| 读者 | 要改代码的开发者 |

---

## 一、环境搭建

```bash
# 要求：Node ≥ 20（本机用 managed 22.22.2 / 24.9.0 均可）
git clone https://github.com/sml-toast/novel-ai-helper.git
cd novel-ai-helper
npm install          # .npmrc 已含 legacy-peer-deps（规避 eslint 工具链 peer 冲突）
npm run dev          # http://localhost:3000
```

| 脚本 | 作用 |
|---|---|
| `npm run dev` | Turbopack 开发服务器 |
| `npm run build` | 生产构建（Turbopack，产物 `.next/`） |
| `npm run start` | 生产模式启动（默认 3000） |
| `npm run lint` | `eslint app components lib`（Next 16 已移除 `next lint`） |
| `npm run typecheck` | `tsc --noEmit` |

**本地验证三关（每次改动后必跑，全绿才算完成）**：

```bash
npx eslint app components lib && npm run typecheck && npm run build
```

## 二、目录导览

见[架构文档 §二](../architecture/architecture.md#二目录地图)。速记版：

- `app/` 页面与 API 路由；`components/` UI 组件；`lib/` 浏览器侧逻辑
- `lib/server/` **仅服务端**代码（绝不 import 进浏览器组件——会连带打进 bundle）
- `legacy/` 旧版全栈，只读历史，别改也别引用
- `docs/` 本文档体系；`doc/archive/` 已废弃文档

## 三、常见改动指南

### 3.1 新增一个"系统设置"功能（最常见）

在 `lib/settings-config.ts` 的 `FEATURES` 追加：

```ts
{
  id: "export",                    // 加进 FeatureId 联合类型
  title: "导出设置",
  desc: "…",
  group: "数据与同步",              // 分组决定设置页里的区块
  defaultEnabled: false,           // 是否默认启用
  fields: [
    { key: "format", label: "格式", type: "select", default: "txt",
      options: [{ value: "txt", label: "纯文本" }, { value: "html", label: "HTML" }] },
    { key: "dir", label: "输出目录", type: "text", default: "/tmp",
      showIf: { key: "format", value: "txt" } },   // 条件显示
  ],
}
```

然后在 `page.tsx` / 相应组件里 `const cfg = getConfig<ExportConfig>("export")` 使用。设置页条目、开关、表单、持久化**全部自动获得**。

### 3.2 新增一种存储后端

1. `lib/settings-config.ts`：`SaveMode` 联合类型加值 + `DataConfig` 加字段 + `data.fields` 加对应 FieldDef（带 `showIf: { key: "saveMode", value: 新值 }`）。
2. `lib/server/storage-backends.ts`：实现 `write<New>` / `read<New>`，挂进 `saveDoc`/`loadDoc` 的分支。
3. `lib/storage.ts` 无需动（契约不变）。

### 3.3 调整墨笺 AI 行为

提示词与请求构造都在 `lib/ai-client.ts`（`continue`/`polish`/`foreshadow` 三 kind）；流式解析与 UI 状态在 `app/page.tsx` 的 `callAi`。**注意**：AI 输出只进搭档面板，不要往稿纸写。

### 3.4 调情绪词典 / 光效

- 词典：`lib/mood.ts` 的 `LEXICON`（可考虑后续做成设置项，见 Roadmap）。
- 光效形态：`app/globals.css` 的 `.mood-glow` 与 `--mood-intensity`。

## 四、编码约定

| 主题 | 约定 |
|---|---|
| 语言 | TypeScript strict（`tsc --noEmit` 零错误）；禁 `any`（必要时 `unknown` + 收窄） |
| 样式 | Tailwind 工具类；语义化主题色（`text-ink` / `border-ochre`…）；**禁止纯白/纯灰背景** |
| 引号 | 代码/配置一律 ASCII 直引号；文案内可用中文标点 |
| 组件 | 函数组件 + hooks；服务端代码（`lib/server/`）不得有 React 依赖 |
| 无障碍 | 交互元素焦点环可见；开关用 `Toggle`（role="switch"）；触摸目标 ≥44px；动效尊重 `prefers-reduced-motion` |
| 注释语言 | 中文（与文案一致） |
| 凭据 | **只进运行环境**；严禁写入源码/文档/提交（历史事故见 wiki） |

## 五、调试速查

| 症状 | 排查 |
|---|---|
| 保存失败（面板/网络 4xx） | `POST /api/storage` 响应体带 `error`；服务端日志 `[storage:save]` 有完整堆栈 |
| SQLite 报 wasm/路径错误 | Turbopack `require.resolve` 坑——确认 `lib/server/storage-backends.ts` 没有 require.resolve，且 next.config 含 `serverExternalPackages:["sql.js"]` |
| AI 请求失败 | 检查 baseUrl 是否含 `/v1`、Key 是否有效、浏览器控制台是否 CORS；失败自动回退本地演示 |
| localStorage 设置错乱 | DevTools 删 `mojian.settings.v2` 刷新（会回到默认值） |
| build 报字体网络错误 | 确认没用 `next/font/google`（本项目字体内联） |

## 六、Git 与 CI

- 分支：直接 `main`（单人项目）；提交信息中文，讲清"为什么"。
- CI（`.github/workflows/ci.yml`）：push 到 main 触发 **lint · typecheck · build**，全绿才可信。
- 经验：**本地三关 + 远端 CI 双绿**才叫验证完成（防假阳性教训，见复盘 D1/E6）。

## 七、变更记录

| 日期 | 变更 |
|---|---|
| 2026-10-26 | 按 v2 重写；旧版开发文档（零依赖版）移入 `archive/2026-09-19-pre-rebuild/development-docs/` |
