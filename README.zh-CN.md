[English](README.md) · 简体中文

# 实时推理视图（`razonamiento`）

只读 Orca 插件：在右侧边栏与状态栏实时展示智能体的推理过程、用户提示词、工具操作、会话上下文用量与每周额度节奏。

## 预览

![预览](assets/preview.png)

## 主要特性

- **1.1.0 默认只读：** 不会修改、清空或压缩任何智能体对话，也不会在磁盘上写入或删除文件。
- **原生会话开箱即用：** 直接通过 Orca 本地运行时 RPC（只读）读取数据——无需安装任何外部模组或额外配置。
- **自动跟随当前标签页：** 追踪当前聚焦的工作区和标签页，覆盖 Claude、Antigravity、Codex、Gemini、OpenCode、Cursor、Copilot 等，并提供下拉列表快速查看同工作区的其他对话。
- **上下文与每周用量节奏：** 实时显示 token 用量（达到 200k+ 时标红提醒手动压缩），并在面板底部与 Orca 状态栏中推算每周限额消耗节奏。
- **默认注重隐私：** 直接显示推理块原文，不会发送到任何外部翻译服务。
- **跨平台：** 支持 Windows、macOS 与 Linux。
- **支持 9 种语言：** 自动检测系统语言，也可通过 `language` 手动切换（`en`、`zh-CN`、`es`、`ja`、`ko`、`pt-BR`、`de`、`fr`、`ru`）。

## 1.1.0 变更

- 移除了会修改对话的 `/clear` 与 `/compact` 操作、底部按钮、状态栏压缩按钮及命令面板命令，插件现在为纯只读。
- 外部终端模组集成默认关闭（`externalModDir` 留空即禁用，不会默认访问 `~/.claude`）。
- 移除了所有文件系统写入和删除操作（不再创建 `.compact` 信号文件，也不再在启动时清理文件）。

## 工作原理

本插件以 `trusted-worker` 配置运行，仅以**只读**方式调用 Orca 本地运行时 RPC 接口（因为 Orca 公开的插件 Host API 目前不提供实时推理块、当前标签页状态或每周限额节奏）：

- 窗口/标签页状态（`window.list`、`session.tabs.listAll`）
- 原生会话历史（`agentSession.history`），自动跳过子智能体条目，并显示上下文清空与压缩历史标记
- 当前上下文用量（`agentSession.options`）。估算包含缓存输入，压缩后等待新读数再显示。
- 账户限额（`agentSession.accountUsage`）

不调用任何会修改会话状态的 RPC。各操作系统下的数据目录解析路径：

| 平台 | Orca 数据目录 |
| :--- | :--- |
| Windows | `%APPDATA%\orca`（或 `ORCA_USER_DATA_PATH`） |
| macOS | `~/Library/Application Support/orca`（或 `ORCA_USER_DATA_PATH`） |
| Linux | `$XDG_CONFIG_HOME/orca`（回退到 `~/.config/orca`，或 `ORCA_USER_DATA_PATH`） |

## 环境要求

- Orca `>= 1.4.300`

## 安装

从 GitHub 安装：

```bash
orca plugin install https://github.com/gomez5757/orca-plugin-razonamiento --approve
```

从本地克隆安装：

```bash
orca plugin validate ./razonamiento
orca plugin install ./razonamiento --approve
```

## 设置项

| 键名 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `language` | 字符串 | `"auto"` | 显示语言：`auto`（自动检测，回退 `en`）、`en`、`zh-CN`、`es`、`ja`、`ko`、`pt-BR`、`de`、`fr`、`ru`。 |
| `externalModDir` | 字符串 | `""` | 可选的外部 Claude Code 终端模组 JSON 会话文件目录（只读）。留空即完全禁用外部模组集成（默认），不会写入或删除任何文件。 |

## 可选：外部终端模组文件格式

外部模组集成**默认关闭，需手动启用**。原生 Orca 对话**不需要**任何外部模组。如果你同时在独立终端标签页中运行 Claude Code，并希望在此面板显示，可显式将 `externalModDir` 指向包含 `<uuid>.json` 会话文件的目录：

```json
{
  "cwd": "/path/to/workspace",
  "at": 1766820000000,
  "usage": {
    "ctx": 42,
    "tokens": 84000,
    "week": 65,
    "ends": "Limit Thu 30, 14:20"
  },
  "blocks": [
    { "id": "b1", "text": "User prompt", "isPrompt": true, "isDone": true },
    { "id": "b2", "text": "Thinking step...", "isDone": true },
    { "id": "b3", "text": "read_file src/index.ts", "isAction": true, "isDone": true }
  ]
}
```

配置后，插件仅以只读方式读取该目录中的 `.json` 文件，绝不会创建、修改或删除任何文件。

## 权限与运行配置

- `workspace:read` — 读取当前聚焦工作区的元数据并订阅工作区变更。
- `settings:own` — 读取插件设置（`language`、`externalModDir`）。
- 执行配置：`trusted-worker` — 用于只读访问 Orca 本地运行时 RPC 接口，以及可选地从显式配置的 `externalModDir` 只读加载会话文件。

## 许可证

MIT — © 2026 gomez5757
