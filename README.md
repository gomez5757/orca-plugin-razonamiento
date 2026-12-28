# Reasoning Live (`razonamiento`)

[English](README.md) · [简体中文](README.zh-CN.md)

A read-only Orca plugin that displays live agent reasoning, user prompts, tool actions, session context usage, and weekly usage pace in Orca's right sidebar and status bar.

![Watch what your agent is thinking and doing, right in the sidebar.](assets/cover.png)

**Watch what your agent is thinking and doing, right in the sidebar.**

## Preview

![Reasoning Live preview](assets/preview.png)

## Features

- **Read-only by design (v1.1.0):** Never modifies, clears, or compacts agent chats, and never writes or deletes files on disk.
- **Works out of the box with native Orca sessions:** Reads live session data from Orca's local runtime RPC (read-only) — no external mod or extra setup required.
- **Follows the active tab automatically:** Tracks the focused workspace and tab across Claude, Antigravity, Codex, Gemini, OpenCode, Cursor, Copilot, and more, with a quick dropdown to peek at other chats in the same workspace.
- **Context & weekly usage pace:** Shows live token usage (highlighted in red at 200k+ tokens as a reminder to compact manually) and projects weekly rate-limit pacing directly in the panel footer and Orca status bar.
- **Private by default:** Displays reasoning blocks directly in their original text without sending anything to external translation services.
- **Cross-platform:** Works on Windows, macOS, and Linux.
- **9 languages:** Auto-detects locale (or pick manually in `language`): `en`, `zh-CN`, `es`, `ja`, `ko`, `pt-BR`, `de`, `fr`, `ru`.

## Changes in 1.1.0

- Removed mutating chat actions (`/clear` and `/compact`), footer buttons, status bar compact button, and the compact command so the plugin is strictly read-only.
- Disabled external terminal mod integration by default (`externalModDir` empty means disabled; no default directory under `~/.claude` is accessed).
- Removed all filesystem writes and deletions (no `.compact` signal files and no startup file pruning).

## How it works

This plugin runs with the `trusted-worker` profile and uses Orca's local runtime RPC interface strictly for **read-only** queries (because Orca's public plugin Host API does not currently expose live reasoning blocks, active tab state, or weekly rate-limit pacing):

- Window/tab state (`window.list`, `session.tabs.listAll`)
- Native session histories (`agentSession.history`), automatically skipping subagent items and displaying context-cleared and compaction history markers
- Current context readings (`agentSession.options`). Estimates include cached input. After compaction, the meter waits for a new reading.
- Account rate limits (`agentSession.accountUsage`)

No mutating RPCs are called. Paths are resolved per operating system:

| Platform | Orca data directory |
| :--- | :--- |
| Windows | `%APPDATA%\orca` (or `ORCA_USER_DATA_PATH`) |
| macOS | `~/Library/Application Support/orca` (or `ORCA_USER_DATA_PATH`) |
| Linux | `$XDG_CONFIG_HOME/orca` (fallback: `~/.config/orca`, or `ORCA_USER_DATA_PATH`) |

## Requirements

- Orca `>= 1.4.300`

## Installation

From GitHub:

```bash
orca plugin install https://github.com/gomez5757/orca-plugin-razonamiento --approve
```

From a local clone:

```bash
orca plugin validate ./razonamiento
orca plugin install ./razonamiento --approve
```

## Settings

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `language` | `string` | `"auto"` | Display language: `auto` (system locale, fallback `en`), `en`, `zh-CN`, `es`, `ja`, `ko`, `pt-BR`, `de`, `fr`, or `ru`. |
| `externalModDir` | `string` | `""` | Optional read-only directory containing JSON session files from an external Claude Code terminal mod. Leave empty to disable external mod integration completely (default). No files are ever written or deleted. |

## Optional external terminal mod format

External mod integration is **opt-in and disabled by default**. You do **not** need any external mod for native Orca chats. If you run Claude Code in standalone terminal tabs and want this panel to display them, explicitly set `externalModDir` to a folder containing one `<uuid>.json` file per session:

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

When configured, the plugin only reads `.json` files from that folder. It never creates, modifies, or deletes any files.

## Permissions & Capabilities

- `workspace:read` — read focused workspace metadata and subscribe to workspace changes.
- `settings:own` — read plugin settings (`language`, `externalModDir`).
- Execution profile: `trusted-worker` — required for read-only access to Orca's local runtime RPC interface and optional read-only loading from an explicitly configured `externalModDir`.

---

## Resumen en español

Plugin de solo lectura para Orca que muestra en directo el razonamiento del agente, los mensajes, las acciones, el contexto usado y el ritmo semanal de uso en la barra lateral derecha y en la barra de estado.

- En 1.1.0 es estrictamente de solo lectura: no modifica, limpia ni compacta chats, ni escribe o borra archivos en disco.
- Funciona directamente con las sesiones nativas de Orca sin necesidad de instalar ningún mod externo.
- Multiplataforma (Windows, macOS y Linux), 9 idiomas y sin traducción automática externa.
- La opción `externalModDir` es opcional y está **desactivada por defecto**: si está vacía no lee nada fuera de Orca ni accede a `~/.claude`.

## License

MIT — © 2026 gomez5757
