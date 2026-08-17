# dsh-skill-manager-huahai

管理 **git 源** 的 DeepSeek Harness (DSH) 技能（skill）：把来自 git 仓库的 skill 安装 / 更新 / 卸载到本机，支持手动更新与 **启动 DSH 时自动检查新版并自动更新**。

复用 [dsh-skills-manage](https://github.com/zhouran-hhh/dsh-skills-manage)（MIT 许可）的 host/client 骨架，新增 git 源管理与自动更新能力。

## 功能

- **列表 / 状态**：展示每个受管 git 源技能的名称、分支、本地/远端 commit、是否有新版（`✓最新 / ⬤有新版 / ⚠本地有改动 / ✖拉取失败 / ⌛未同步`）。
- **安装**：用真实 `git ls-remote` 预检仓库可达性，再 `git clone` 到 `~/.dsh/skills/<name>`。
- **更新**：`git fetch → 判版 → fast-forward pull`（`--ff-only`，不覆盖本地未提交改动）。
- **全部更新**：批量更新所有启用了自动的源。
- **强制重置**：丢弃本地改动并 `git reset --hard` 到远端（危险，需确认）。
- **卸载**：校验路径后删除受管目录与条目（需确认）。
- **自动更新**：启动 DSH 时对启用项执行「检查 + 快进更新」，失败静默记录、不阻断启动。
- **插件管理**：**只列出你自己安装的** DSH 插件（以 profile `dependencies` 为权威；DSH 系统自带插件如 `@deepseek-ai/dsh-base` 自动隐藏、不纳入管理），可**添加插件**（pnpm add + 自动接入 bundle 层）与**移除插件**（pnpm remove）。
- **按类区分**：界面分「技能管理（仅你安装的 git 源）」与「插件管理（仅你安装的）」两个独立分区，只操作自己安装部署的内容。

写入 `~/.dsh/skills` 后，DSH 的 filesystem 提供方（Chokidar）自动重发现，**无需重启**即可让新技能生效。插件安装/移除需重启 DSH 后生效。

## 安装

在 profile 目录（本机 GUI 用 `profiles/web`）安装：

```bash
dsh plugin --profile web add dsh-skill-manager-huahai
```

或手动方式：

```jsonc
// $DSH_HOME/profiles/web/package.json
{ "dependencies": { "dsh-skill-manager-huahai": "file:./vendor/dsh-skill-manager-huahai" } }
```

```yaml
# $DSH_HOME/profiles/web/cordis.patch.yml
- insert:
    - id: skill-manager-huahai
      name: 'dsh-skill-manager-huahai'
```

重启 DSH 后，在 **设置 → 技能管理（Git 源）** 使用。

> 采用 bundle 模型（`dsh.bundle.patch`），`dsh plugin add` 会自动把插件行插入 profile 组合清单。

## 配置

配置存于 `~/.dsh/skill-manager-huahai.json`（自动生成）：

```json
{
  "autoStartup": true,
  "sources": [
    {
      "name": "app-product-delivery-lite",
      "url": "https://github.com/xy2446522127-code/app-product-delivery-lite.git",
      "ref": "main",
      "auto": true
    }
  ],
  "log": []
}
```

| 字段 | 含义 |
|---|---|
| `autoStartup` | 启动 DSH 时是否自动检查+更新启用项 |
| `profile` | 插件管理操作的 profile 名（默认 `web`） |
| `sources[].auto` | 该源是否参与自动更新 / 全部更新 |
| `sources[].ref` | 分支或标签 |

## JSON API

| 接口 | 方法 | 说明 |
|---|---|---|
| `/api/skill-manager-huahai/list` | GET | 受管源列表 + 状态 + autoStartup |
| `/api/skill-manager-huahai/status?name=` | GET | 单个源实时状态 |
| `/api/skill-manager-huahai/log` | GET | 更新记录 |
| `/api/skill-manager-huahai/update` | POST | 更新单个（fetch + ff pull） |
| `/api/skill-manager-huahai/update-all` | POST | 更新全部启用项 |
| `/api/skill-manager-huahai/reset` | POST | 强制重置到远端（危险） |
| `/api/skill-manager-huahai/install` | POST | 校验 + clone 安装新源 |
| `/api/skill-manager-huahai/uninstall` | POST | 卸载（校验路径 + 删除） |
| `/api/skill-manager-huahai/auto` | POST | 设置 autoStartup |
| `/api/skill-manager-huahai/plugins/list` | GET | 插件清单：实时 loader 条目 + 声明依赖 + bundle 层 |
| `/api/skill-manager-huahai/plugins/install` | POST | pnpm add 安装插件到 profile + 自动 bundle 接入 |
| `/api/skill-manager-huahai/plugins/remove` | POST | pnpm remove 移除插件 + 自动 bundle 调整 |

插件管理操作的 profile 由配置项 `profile` 决定（默认 `web`，即 `$DSH_HOME/profiles/web`）。

接口仅允许 loopback（`localhost/127.0.0.1/[::1]`）访问。

## 边界（明确不做）

- 不编辑/新建本地 skill 内容（那是 dsh-skills-manage 的职责范围）。
- 不 push / 不发布 / 不删数据；只把 git 源 skill 拉成最新。
- 自动更新用 `--ff-only`，存在本地未提交改动时跳过，绝不覆盖。
- 卸载路径校验必须位于 `~/.dsh/skills` 内。

## 许可

MIT。保留 dsh-skills-manage 原作者版权声明。
