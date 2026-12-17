# 墨笺 · 部署文档

| 项目 | 内容 |
|---|---|
| 文档日期 | 2026-10-26 |
| 适用范围 | 部署机拓扑、发布流程、回滚、存储数据目录、故障排查 |
| 安全红线 | **密钥严禁写入本文档**。凭据只存在于用户浏览器设置或运行环境 |
| 读者 | 部署 / 运维（目前即作者本人） |

---

## 一、拓扑

```
浏览器 ──HTTPS──► novel-ai.xixikeke.cn
                      │
                 [公网入口] 39.102.76.107（frps）
                      │ frp 隧道
                      ▼
                 [部署机] 10.144.144.4
                      ├─ nginx :8888  ← 唯一对外 HTTP 入口（经 frp）
                      │    location /    → 127.0.0.1:3001
                      │    location /api/ → 127.0.0.1:3001
                      ├─ novel-ai-frontend.service → next start -p 3001
                      │    目录 /opt/novel-ai-next（非 git 仓库，archive 解包）
                      ├─ /opt/novel-ai-next/data/   ← md / .db 默认存储目录
                      └─ （回滚保留，已无调用方）:5175 旧 web / :8787 旧 api
                          ⚠ :3000 = 他人项目「拾光工作台」，严禁触碰
```

**访问部署机的唯一方式**：直连 10.144.144.4 被 VPN 路由拒绝，必须经跳板：

```bash
ssh -J root@39.102.76.107 root@10.144.144.4     # ssh / scp 同理加 -J
```

## 二、发布流程（标准操作，ADR-010）

```bash
# 0) 本地三关全绿
npx eslint app components lib && npm run typecheck && npm run build

# 1) 提交并推送（先 commit 再打包，保证 archive 与仓库一致）
git add . && git commit -m "..." && git push origin main

# 2) 打包并上传（经跳板）
git archive --format=tar.gz -o /tmp/novel-ai-$(git rev-parse --short HEAD).tar.gz HEAD
scp -J root@39.102.76.107 /tmp/novel-ai-*.tar.gz root@10.144.144.4:/tmp/

# 3) 远端解包 → 安装 → 构建 → 重启
ssh -J root@39.102.76.107 root@10.144.144.4 '
  set -e; cd /opt/novel-ai-next
  tar -xzf /tmp/novel-ai-*.tar.gz --overwrite
  env -u HTTPS_PROXY -u https_proxy -u http_proxy \
    npm install --registry=https://registry.npmmirror.com --no-audit --no-fund
  npm run build
  systemctl restart novel-ai-frontend.service && systemctl is-active novel-ai-frontend.service'

# 4) 三处独立核实（缺一不可，防假阳性）
#   a. 部署机本地:  curl --noproxy '*' http://localhost:3001/
#   b. 公网:        WebFetch/浏览器打开 https://novel-ai.xixikeke.cn/
#   c. CI:          GitHub Actions 本次提交 success
```

### 流程红线（血泪教训）

| 红线 | 原因 |
|---|---|
| 解包后**绝不** `git checkout --` 已解包文件 | 曾把新 UI 回退成旧版并提交，live 跑旧版近一天（复盘 D1） |
| 部署机跑 npm 先 `unset HTTPS_PROXY` / 用 npmmirror | 默认 `HTTPS_PROXY=127.0.0.1:7890` 极慢 |
| 部署机 shell 里 curl 公网先 `--noproxy '*'` 或 `env -u HTTPS_PROXY` | 否则被本机代理干扰出假 502/000 |
| 验证必须含**公网独立核实** | 部署机本地绿 ≠ 公网对（曾因此漏检 nginx 路由错误） |

## 三、systemd 服务

```ini
# /etc/systemd/system/novel-ai-frontend.service（要点）
[Service]
WorkingDirectory=/opt/novel-ai-next
ExecStart=/opt/novel-ai-next/node_modules/.bin/next start -p 3001
Environment=NODE_ENV=production
# PATH 需含 nvm node（v24.15.0）
```

```bash
systemctl status/restart novel-ai-frontend.service
journalctl -u novel-ai-frontend.service -n 100   # 日志
```

## 四、nginx 站点

- 配置：`/etc/nginx/sites-available/novel-ai.xixikeke.cn.conf`（`listen 8888 default_server`）
- `/` 与 `/api/` 均 `proxy_pass http://127.0.0.1:3001`
- **改配置前先备份**：`cp F F.bak.$(date +%Y%m%d-%H%M%S)`；改后 `nginx -t && systemctl reload nginx`
- 历史备份：`.bak.20260921-135316`（/ 指向切换）、`.bak.20260921-23xx`（/api/ 8787→3001）

## 五、数据目录与备份

| 数据 | 位置 | 说明 |
|---|---|---|
| md 稿子 | `/opt/novel-ai-next/data/novel.md` | 设置默认路径，可改 |
| SQLite 稿子 | `/opt/novel-ai-next/data/novel.db` | 设置默认路径，可改 |
| MySQL | 用户指定实例 | 库默认 `novel`，表 `manuscripts` |
| 云端备份 | WebDAV `webdavRemoteDir`（默认 `/novel-ai`） | `novel.md.gz` / `novel.sqlite.sql.gz` / `novel.mysql.sql.gz` |

⚠️ **发布覆盖风险**：`tar -xzf --overwrite` 解包的是 git 追踪文件；`data/` 不在 git 内**不会被覆盖**，但保险起见发布前可 `cp -r data /tmp/data-bak-$(date +%s)`。

## 六、回滚

| 场景 | 操作 |
|---|---|
| 前端新版有问题 | 用上一个可用 tag/commit 重新走 §二 流程（archive 旧提交） |
| nginx 配置问题 | `cp` 回对应 `.bak.*` → `nginx -t && systemctl reload nginx` |
| 整体回到旧版产品 | 旧 `:5175`（web）/`:8787`（api）服务仍在运行：nginx `/` 与 `/api/` 改回旧指向并 reload；源码在 `legacy/` 与 tag `pre-rebuild-20260919` |

## 七、故障排查

| 症状 | 排查顺序 |
|---|---|
| 公网打不开 | frps/隧道 → nginx `systemctl status nginx` → `curl --noproxy '*' 127.0.0.1:3001/` 部署机本地 |
| 页面 502 | `journalctl -u novel-ai-frontend` 看 next 是否崩；`.next/` 是否构建成功 |
| 保存失败 | 看 `/api/storage` 响应 `error`；`journalctl` 搜 `[storage:save]` 堆栈；检查目标路径/凭据 |
| WebDAV 推送失败 | 响应 `cloud.error`（本地保存不受影响）；确认 URL 末尾带 `/`、凭据、目录权限 |
| 部署后行为不对 | 先怀疑假阳性：核对公网 HTML 标记 + git 提交号，勿盲目重试 |
| AI 无响应 | 用户侧问题：baseUrl/Key/CORS；失败会自动回退本地演示 |

## 八、变更记录

| 日期 | 变更 |
|---|---|
| 2026-10-26 | 按 v2 重写；`/api/`→3001、data 目录、ADR-010 流程固化；旧版部署文档归档 |
