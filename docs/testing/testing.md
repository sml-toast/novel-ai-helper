# 墨笺 · 测试文档

| 项目 | 内容 |
|---|---|
| 文档日期 | 2026-10-26 |
| 代码基线 | `8fe921b` |
| 测试现状 | 三关（lint/typecheck/build）+ CI + 存储后端实测；**无自动化 E2E**（见 §五） |
| 读者 | 开发者 / 验收者 |

---

## 一、测试策略总览

墨笺是单页 + 单 API 的轻产品，测试投入按风险分配：

| 层 | 手段 | 覆盖 |
|---|---|---|
| 静态 | `eslint app components lib` | 代码规范、低级错误 |
| 类型 | `tsc --noEmit` | 契约类型（DataConfig/AiConfig/ManuscriptDoc）全线贯通 |
| 构建 | `next build`（Turbopack） | 打包/路由/服务端模块可用性 |
| 集成 | 手工 cURL 实测 `/api/storage` | md/SQLite 往返、MySQL 错误路径、WebDAV 三格式、降级路径 |
| 端到端 | 公网独立核实 | 公网页面标记 + CI 远端绿灯 |
| CI | GitHub Actions（lint · typecheck · build） | 每次 push 全量跑 |

> 旧版的 75 条 Playwright 体系随零依赖架构一并废弃（见 `archive/2026-09-19-pre-rebuild/testing-docs/`）。是否重建 E2E 见 §五。

## 二、本地验证三关（提交前必过）

```bash
npx eslint app components lib   # 1
npm run typecheck               # 2
npm run build                   # 3
```

三关全绿 → 才允许 commit；push 后还需确认 GitHub Actions 绿（本地+远端双验证）。

## 三、存储后端实测记录（2026-09-21，基线 8fe921b）

对 `POST /api/storage` 的实测用例与结果（本地 `next start` + 部署机各跑一轮）：

| # | 用例 | 期望 | 结果 |
|---|---|---|---|
| T1 | md load（文件不存在） | `{doc:null}` | ✅ |
| T2 | md save → 检查文件内容 | `# 标题`+正文落盘 | ✅ |
| T3 | md load（存在） | 还原标题/正文 | ✅ |
| T4 | sqlite save → `.db` 存在 | 自动建表落盘 | ✅ |
| T5 | sqlite load | 还原文档 | ✅ |
| T6 | sqlite 二次 save（覆盖写）+ load | 内容更新 | ✅ |
| T7 | mysql save（无实例，连接失败） | `ok:false` + 友好 error，**不崩** | ✅ |
| T8 | 未知 action | HTTP 400 | ✅ |
| T9 | WebDAV md 格式推送 | `novel.md.gz`，gunzip 后是 `# 标题`+正文 | ✅ |
| T10 | WebDAV sqlite 格式 | `novel.sqlite.sql.gz`，含 CREATE TABLE + INSERT | ✅ |
| T11 | WebDAV mysql 格式 | `novel.mysql.sql.gz`，含 CREATE DATABASE | ✅ |
| T12 | WebDAV 指向不通地址 | 本地保存仍 `ok:true`，`cloud.error` 有信息（降级） | ✅ |
| T13 | 部署机真实落盘（md+sqlite 默认路径） | `data/novel.md`、`data/novel.db` 往返 | ✅ |
| T14 | 公网经 nginx 调 `/api/storage` | 正确返回（曾因 nginx `/api/`→8787 失败，已切 3001） | ✅ |

复测方法（本地起生产服务后逐条 cURL，body 见架构文档 §3.2）：

```bash
npx next start -p 3105 &
curl -s -X POST http://localhost:3105/api/storage -H 'content-type: application/json' \
  -d '{"action":"save","config":{"saveMode":"md","mdPath":"/tmp/t.md"},"doc":{"id":"main","title":"t","content":"c","createdAt":1,"updatedAt":2}}'
```

## 四、手工验收清单（每次发版过一遍）

- [ ] 打开首页：稿纸出现、情绪光存在、无控制台报错
- [ ] 写两句话 → 1~2s 后 SaveToast 出现 → 刷新页面内容恢复
- [ ] 左下角齿轮 → 三个功能组可见；数据保存无"启用"开关（常开），AI 有
- [ ] 保存方式切 sqlite/mysql → 对应字段按 `showIf` 展开/收起
- [ ] AI 关 → 墨笺三按钮禁用 + 提示；开 + 填 Key → 续写流式输出；开 + 空 Key → 演示文案
- [ ] AI 请求填错地址 → 面板内错误提示，**输入与上次回复未被清空**
- [ ] 移动端宽度（≤390px）：搭档面板为底部抽屉、按钮 ≥44px
- [ ] 公网 `novel-ai.xixikeke.cn` 与本地行为一致

## 五、已知缺口与建议

| 缺口 | 风险 | 建议 |
|---|---|---|
| 无自动化 E2E | 回归靠手工清单，改坏 UI 不一定发现 | 引入 Playwright 最小集（稿纸渲染/保存恢复/设置开合三条冒烟） |
| `/api/storage` 无单测 | 后端分支靠手工 cURL | 后端纯函数（mdText/parseMd/generateSqlDump/safeDbName）适合 vitest 单测 |
| MySQL 真实实例未测 | T7 只测了错误路径 | 部署机起 MySQL 后补连通用例 |
| 情绪词典无测试 | 误改词典无感知 | `detectMood` 加 snapshot 断言 |

## 六、历史教训（必须知道的测试事故）

详见[复盘](../retrospective/2026-09-19-rebuild-retrospective.md)：

- **F091 图谱竞态**：断言依赖 `window.__graphPerf.done` 初始已为 true → 永真断言。教训：断言必须先重置被测状态。
- **E6 结论未核实固化**：把"CI 绿了"当"功能对了"。教训：CI 只证明构建，不证明行为。
- **D1 假阳性部署**：验证过的是旧版。教训：验证必须含独立公网核实。

## 七、变更记录

| 日期 | 变更 |
|---|---|
| 2026-10-26 | 按 v2 重写；旧 75 用例 Playwright 体系随旧版归档 |
