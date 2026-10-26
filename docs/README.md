# 墨笺 · 文档总索引

| 项目 | 内容 |
|---|---|
| 文档日期 | 2026-10-26 |
| 产品版本 | 墨笺 v2（2026-09-19 推倒重来后的 Next.js 版本） |
| 代码基线 | `8fe921b`（Next 16.1.3 / React 19.3.0） |
| 产品一句话 | 一张安静的稿纸 + 一位坐在身旁的搭档（墨笺），情绪氛围光是记忆点 |

> 旧版（pre-rebuild 零依赖全栈）全套文档在 [`archive/2026-09-19-pre-rebuild/`](archive/2026-09-19-pre-rebuild/)，仅作追溯，不再维护。
> 推倒重来的原因与教训见 [retrospective](retrospective/2026-09-19-rebuild-retrospective.md)。

---

## 一、文档地图

| 目录 | 文档 | 定位 | 读者 |
|---|---|---|---|
| `docs/` | `README.md`（本文） | 总索引：地图、阅读顺序、维护约定 | 所有 |
| `docs/prd/` | [prd.md](prd/prd.md) | **需求文档**：定位、用户画像、R1xx/R2xx/R3xx/R4xx 需求表、非功能需求、里程碑 | 产品/规划 |
| `docs/design/` | [design.md](design/design.md) | **产品设计**：稿纸主角/墨笺搭档/情绪光、排版色彩、交互细则、七铁律自查 | 产品/前端 |
| | [redesign-concept.md](design/redesign-concept.md) | 重来之初的设计方向书（历史源流，仍准确） | 产品/前端 |
| `docs/architecture/` | [architecture.md](architecture/architecture.md) | **系统架构（as-built）**：拓扑、目录地图、API 契约、数据流、安全模型、已知边界 | 开发者 |
| | [evolution.md](architecture/evolution.md) | **架构演进史 + ADR-001~010**：为什么长成现在这样 | 所有 |
| `docs/development/` | [development.md](development/development.md) | **开发文档**：环境、脚本、常见改动指南、编码约定、调试速查 | 开发者 |
| `docs/testing/` | [testing.md](testing/testing.md) | **测试文档**：策略、三关、14 条存储实测记录、手工验收清单、历史教训 | 开发者/QA |
| `docs/deployment/` | [deployment.md](deployment/deployment.md) | **部署文档**：拓扑、发布流程红线、systemd/nginx、数据目录、回滚、排查 | 部署/运维 |
| `docs/function-docs/` | [functions.md](function-docs/functions.md) | **功能清单**：V-01~V-11 + 全部设置配置项 + 接入指引 | 所有 |
| `docs/wiki/` | [index.md](wiki/index.md) | **Wiki**：术语表、十分钟上手、FAQ、避坑清单、ADR 速查 | 接手者 |
| `docs/roadmap/` | [roadmap.md](roadmap/roadmap.md) | **路线图**：Backlog、想法池、明确不做 | 所有 |
| `docs/retrospective/` | [2026-09-19-rebuild-retrospective.md](retrospective/2026-09-19-rebuild-retrospective.md) | **复盘**：四层错误（产品/部署/测试/工程）+ 硬规矩 | 所有（必读） |
| `docs/archive/` | `2026-09-19-pre-rebuild/`、`2026-09-05-superseded/` | 历史归档（旧版全套文档 + 更早版本），不再维护 | 追溯历史者 |
| `concept/`（仓库根） | `index.html` | 可交互设计原型（情绪光/搭档动效，浏览器打开即用） | 产品/前端 |

> 根目录另有 `overview.md`（一页纸产品概览，可按需更新）。

## 二、推荐阅读顺序

1. **想用起来** → [功能清单](function-docs/functions.md) → 部署文档 §一（拓扑）。
2. **想改代码** → [架构](architecture/architecture.md) → [开发](development/development.md) → [测试](testing/testing.md)。
3. **想理解"为什么"** → [复盘](retrospective/2026-09-19-rebuild-retrospective.md) → [架构演进/ADR](architecture/evolution.md) → [设计](design/design.md)。
4. **想知道接下来做什么** → [Roadmap](roadmap/roadmap.md)。
5. **刚接手，想少踩坑** → [Wiki](wiki/index.md)。

## 三、编号约定（v2）

- **R1xx/R2xx/R3xx/R4xx**：PRD 需求编号（按功能域分段）
- **V-01~V-11**：功能清单编号（`function-docs/functions.md`）
- **ADR-001~010**：架构决策记录（`architecture/evolution.md`）
- **T1~T14**：存储后端实测用例（`testing/testing.md`）
- 旧版 F001–F099 / B001–B099 / T001–T026 体系随旧版**归档停用**

## 四、维护约定

- **代码为准**：代码行为与文档冲突时，以代码为准并当场修文档。
- **基线标注**：每份文档头部标注文档日期与代码基线；行为变更需同步对应文档。
- **密钥红线**：任何密钥、内网凭据严禁写入文档（历史事故见 wiki）。
- **归档纪律**：被取代的文档移入 `archive/<日期>-<原因>/`，不再维护。
- **归档现存待办**：旧文档内部分交叉链接仍指向旧相对路径（`doc/…`），追溯阅读时按目录名对应即可，不逐一修复。
