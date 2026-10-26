# 墨笺 · 功能清单（v2 现行）

| 项目 | 内容 |
|---|---|
| 文档日期 | 2026-10-26 |
| 代码基线 | `8fe921b` |
| 编号说明 | v2 起不再沿用旧版 F001–F099 体系（随旧版归档）；新编号 `V-xx` 按功能域分组 |
| 配置真源 | `lib/settings-config.ts`（代码为准） |

---

## 一、功能总表

| 编号 | 功能 | 入口 | 配置项 | 状态 |
|---|---|---|---|---|
| V-01 | 稿纸写作 | 首页主区 | 无（标题可编辑） | ✅ |
| V-02 | 自动保存 + 恢复 | 自动（防抖 1.2s）/ 刷新恢复 | 由 V-05 决定存到哪 | ✅ |
| V-03 | 保存轻提示 | SaveToast | 无 | ✅ |
| V-04 | 情绪氛围光 | 背景常驻 | 强度滑块 0–0.8（默认 0.4） | ✅ |
| V-05 | 数据保存（md / SQLite / MySQL） | 设置 → 数据保存 | 见 §二 | ✅ |
| V-06 | WebDAV 云端备份 | 设置 → 数据保存 → 云端 | 见 §三 | ✅ |
| V-07 | 墨笺续写 | 搭档面板 | AI 设置 | ✅ |
| V-08 | 墨笺润色 | 搭档面板 | AI 设置 | ✅ |
| V-09 | 墨笺找伏笔 | 搭档面板 | AI 设置 | ✅ |
| V-10 | AI 设置（BYOK 直连） | 设置 → AI 设置 | 见 §四 | ✅ |
| V-11 | 系统设置中枢 | 左下角齿轮 | —（本表其余功能挂载点） | ✅ |

## 二、数据保存（V-05）配置项

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `saveMode` | select | `md` | md / sqlite / mysql；选中才展开对应字段（showIf） |
| `mdPath` | text | `/opt/novel-ai-next/data/novel.md` | Markdown 路径 |
| `sqlitePath` | text | `/opt/novel-ai-next/data/novel.db` | SQLite 文件路径 |
| `mysqlHost/Port/User/Password/Database` | text/number/password | 127.0.0.1 / 3306 / root / — / `novel` | 连接成功自动建库+建表 |

行为要点：md=首行 `# 标题`；sqlite=表 `manuscripts` 主键 `id='main'`；mysql=库名白名单清洗防注入、upsert。

## 三、WebDAV 云端（V-06）配置项

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `cloudEnabled` | toggle | 关 | 开启后展开以下字段 |
| `webdavUrl` | url | 空 | 末尾带 `/` 的目录地址 |
| `webdavUser/Password` | text/password | 空 | Basic 认证（可空） |
| `webdavFormat` | select | `md` | md 压缩 / SQLite 数据文本压缩 / MySQL 导出 SQL 压缩 |
| `webdavRemoteDir` | text | `/novel-ai` | 自动 MKCOL 建目录 |

产物：`novel.md.gz` / `novel.sqlite.sql.gz` / `novel.mysql.sql.gz`（gzip）。失败仅记 `cloud.error`，本地保存不受影响。**恢复（拉回）未实现**。

## 四、AI 设置（V-10）配置项

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `baseUrl` | url | `https://api.openai.com/v1` | 任何 OpenAI 兼容端点 |
| `apiKey` | password | 空 | 仅存浏览器、仅浏览器直连 |
| `model` | text | `gpt-4o-mini` | |
| `temperature` | slider | 0.8 | 0–1 |
| `maxTokens` | number | 800 | 100–4000 |

三动作 → kind 映射：续写=`continue`、润色=`polish`、找伏笔=`foreshadow`。无 Key → 演示文案；请求失败 → 面板错误提示并回退演示，不清空用户输入。

## 五、新增功能接入指引

在 `lib/settings-config.ts` 的 `FEATURES` 追加一个对象即可（详见[开发文档 §3.1](../development/development.md)）。设置页条目、启用开关、子表单、持久化全自动。

## 六、变更记录

| 日期 | 变更 |
|---|---|
| 2026-10-26 | 初版（V-01~V-11），替代旧 F 编号体系 |
