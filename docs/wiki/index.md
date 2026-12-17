# 墨笺 · Wiki（接手者必读）

> 「代码注释里写不下、踩过坑才知道」的隐性知识。与代码冲突时以代码为准。
> 基线：`8fe921b`（2026-10-26）。

---

## 1. 术语表

| 术语 | 含义 |
|---|---|
| **墨笺** | 产品名；也是搭档面板里那位"写作伙伴"的名字 |
| **稿纸** | 中央衬线写作区，产品主角 |
| **情绪氛围光** | 背景色温随正文情绪渐变的记忆点（`--mood-h` / `--mood-intensity`） |
| **BYOK** | Bring Your Own Key——用户自带 OpenAI 兼容密钥，浏览器直连 |
| **FEATURES 注册表** | `lib/settings-config.ts` 里的功能配置数组，系统设置的单一真源 |
| **三关** | 本地验证三件事：eslint / tsc --noEmit / next build |
| **pre-rebuild** | 2026-09-19 前的旧零依赖版（现居 `legacy/` 与 `docs/archive/`） |
| **假阳性部署** | "部署成功"但线上跑旧版的事故类别（见复盘 D1） |

## 2. 十分钟上手

1. 读[架构文档](../architecture/architecture.md) §一、§二（10 分钟了解全部模块）。
2. `npm install && npm run dev`，打开页面写两句，看自动保存与刷新恢复。
3. 左下角齿轮把玩一遍设置（重点体会 `showIf` 条件表单）。
4. 读[开发文档](../development/development.md) §三（常见改动指南），试着加一个设置项。
5. 改完跑三关，读[测试文档](../testing/testing.md) §四手工清单。

## 3. FAQ

**Q: 为什么不用 `next/font/google`？**
build 阶段要联网拉字体，CI 与部署机会因网络（被墙/超时）挂。字体在 `layout.tsx` 内联声明。

**Q: 为什么 SQLite 用 sql.js（WASM）而不用 better-sqlite3？**
部署机避免原生编译（node-gyp 工具链）。sql.js 纯 WASM，`npm install` 即用；代价是每次写要整库 export 落盘——单篇稿子场景完全够。

**Q: 为什么 `/api/storage` 的 config 由前端传给后端？**
个人自部署工具的取舍：设置（含凭据）在用户浏览器，随请求发到**自己的**服务端执行，服务端无需持久化任何用户配置。若多用户/强隔离需求出现，应改为服务端环境变量 + 鉴权（见架构 §六）。

**Q: AI 输出为什么不直接写进稿纸？**
产品底线："稿纸永远干净"。墨笺的一切只在面板里说；本地演示模式的续写回写是唯一例外。

**Q: 切换保存方式后旧数据去哪了？**
还在原处（md 文件/.db/MySQL 表），但不会自动迁移——切换即从新后端重新开始。手工迁移：把内容复制过去即可（单篇模型）。

## 4. 避坑清单（都真踩过）

| 坑 | 对策 |
|---|---|
| Turbopack 把服务端 `require.resolve("pkg")` 静态编译成模块 ID | 别用 require.resolve 定位资源；依赖包默认定位 + `serverExternalPackages` |
| Next 16 没有 `next lint` | 直接 `eslint app components lib`；`.npmrc` 加 `legacy-peer-deps` |
| `tsconfig.tsbuildinfo` 被误提交 | 已加入 `.gitignore`；勿再 `git add -f` |
| 部署机 npm 极慢 | `env -u HTTPS_PROXY ... npm install --registry=https://registry.npmmirror.com` |
| 部署机 curl 被本机代理干扰出假 502 | `curl --noproxy '*'` 或 `env -u HTTPS_PROXY ... curl` |
| 解包后 `git checkout` 回退新文件 | **绝对禁止**（假阳性根源）；验证顺序：先验证后提交 |
| 本机 curl localhost 也被代理劫持 | `curl --noproxy '*'` |
| 同文件并行多 Edit 丢失改动 | 每处改动单独一轮，或用脚本原子替换 |

## 5. 设计决策速查

全部 ADR 见[架构演进](../architecture/evolution.md)。一句话版：

| ADR | 一句话 |
|---|---|
| 001 | 推倒重来，旧代码进 `legacy/` 保留历史 |
| 002 | Next.js App Router 栈；字体内联不联网 |
| 003 | 稿纸主角 + 情绪光记忆点 |
| 004 | 旧后端桥接后彻底移除 |
| 005 | AI = BYOK 浏览器直连 |
| 006 | 存储下沉 Route Handlers（sql.js/mysql2 免编译） |
| 007 | WebDAV = 压缩导出单向推送 |
| 008 | 系统设置 = 注册表驱动 |
| 009 | nginx `/api/` 指向 3001 |
| 010 | 部署 = archive 解包 + 三处独立核实 |

## 6. 变更记录

| 日期 | 变更 |
|---|---|
| 2026-10-26 | 按 v2 重写；旧 wiki（零依赖版术语/FAQ）归档 |
