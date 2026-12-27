# Reasoning Live (`razonamiento`)

An Orca plugin that displays live agent reasoning, user prompts, tool actions, session context usage, weekly usage pace, and quick **Clear** / **Compact** actions in Orca's right sidebar and status bar.

## Preview

![Reasoning Live preview](assets/preview.png)

## Features

- **Works out of the box with native Orca sessions:** Reads directly from Orca's local runtime RPC (`RuntimeClient`) — no external mod or extra setup required.
- **Follows the active tab automatically:** Tracks the focused workspace and tab across Claude, Antigravity, Codex, Gemini, OpenCode, Cursor, Copilot, and more, with a quick dropdown to peek at other chats in the same workspace.
- **Context & weekly usage pace:** Shows live token usage (highlighted in red at 200k+ tokens as a compaction reminder) and projects weekly rate-limit pacing directly in the panel footer and Orca status bar.
- **Quick actions:** Run `/clear` or `/compact` on supported native chats right from the panel footer, or trigger compaction from the command palette (`Reasoning: Compact active chat`) and status bar.
- **Private by default:** Displays reasoning blocks directly in their original text without sending anything to external translation services.
- **Cross-platform:** Works on Windows, macOS, and Linux.

## How it works

This plugin runs with the `trusted-worker` profile and connects to Orca's local `RuntimeClient` RPC interface to read:

- Window/tab state (`window.list`, `session.tabs.listAll`)
- Native session histories (`agentSession.history`), automatically skipping subagent items and tracking context clears and compactions
- Supported conversation commands (`agentSession.options`) and account rate limits (`agentSession.accountUsage`)
- Conversation command execution (`agentSession.conversationCommand`) for `/clear` and `/compact`

Paths are resolved per operating system:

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
| `externalModDir` | `string` | `""` | Optional directory containing JSON session files from an external Claude Code terminal mod. Leave empty to silently check `~/.claude/razonamiento-orca` if it exists. If the directory does not exist, it is ignored with no errors or log noise. |

## Optional external terminal mod format

You do **not** need any external mod for native Orca chats. If you also run Claude Code in standalone terminal tabs and want this panel to display them, point `externalModDir` (or `~/.claude/razonamiento-orca`) to a folder containing one `<uuid>.json` file per session:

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

To trigger compaction from the panel on an external terminal session, the plugin creates an empty `<uuid>.json.compact` signal file in that directory. Stale `.json` and `.compact` files older than 3 days are pruned on plugin startup.

## Permissions & Capabilities

- `workspace:read` — read focused workspace metadata and subscribe to workspace changes.
- `settings:own` — read plugin settings (`externalModDir`).
- Execution profile: `trusted-worker` — required to connect to Orca's local `RuntimeClient` RPC interface and optionally read session files from `externalModDir`.

---

## Resumen en español

Plugin para Orca que muestra en directo el razonamiento del agente, los mensajes, las acciones, el contexto usado, el ritmo semanal de uso y botones rápidos de **Clear** y **Compact** en la barra lateral derecha y en la barra de estado.

- Funciona directamente con las sesiones nativas de Orca sin necesidad de instalar ningún mod externo.
- Multiplataforma (Windows, macOS y Linux) y sin traducción automática externa.
- La opción `externalModDir` es totalmente opcional: si está vacía comprueba en silencio `~/.claude/razonamiento-orca`, y si la carpeta no existe no genera errores ni ruido en logs.

## License

MIT — © 2026 gomez5757
