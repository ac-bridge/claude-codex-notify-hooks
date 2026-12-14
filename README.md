# Claude Code & Codex Notify Hooks

Ready-to-run, zero-dependency notification hooks, custom status line scripts, safer permission presets, and a read-only config doctor for **Claude Code** and **OpenAI Codex CLI** (Windows, macOS, Linux, and phone push).

Everything in this repository is MIT-licensed and runs locally on your machine with standard OS tools -- no paid service, no third-party PowerShell modules, and no telemetry.

## What's Inside

| Folder | What it gives you | Companion guide |
| :--- | :--- | :--- |
| [`notifications/windows/`](notifications/windows/) | Native PowerShell WinRT toast hook (no BurntToast needed) for Claude Code & Codex | [Claude Code Windows notifications](https://www.ac-bridge.com/guides/claude-code-notifications-windows) |
| [`notifications/macos/`](notifications/macos/) | `terminal-notifier` / `osascript` hook with sound and safe argv escaping | [Claude Code notifications](https://www.ac-bridge.com/guides/claude-code-notifications) |
| [`notifications/linux/`](notifications/linux/) | `notify-send` + `paplay` hook with urgency levels for approval vs done | [Claude Code hooks reference](https://www.ac-bridge.com/guides/claude-code-hooks) |
| [`notifications/phone/`](notifications/phone/) | `ntfy.sh` push alerts when you step away from your desk | [Phone & remote alerts guide](https://www.ac-bridge.com/guides/codex-phone-remote-notifications) |
| [`notifications/terminal/`](notifications/terminal/) | `terminal_bell`, Codex `tui.notifications`, OSC 9, and `tmux` passthrough | [Codex notifications guide](https://www.ac-bridge.com/guides/codex-notifications) |
| [`statusline/`](statusline/) | Bash & PowerShell Claude Code `statusLine` scripts (model, folder, branch, context %) | [Claude Code status line guide](https://www.ac-bridge.com/guides/claude-code-statusline) |
| [`permissions/`](permissions/) | Safer `permissions.allow` / `deny` starter & Codex `config.toml` template | [Safer permissions guide](https://www.ac-bridge.com/guides/claude-code-permissions) |
| [`doctor/`](doctor/) | Zero-dependency `hook-doctor.mjs` that checks JSON/TOML, `async: true`, and `chmod +x` | [Codex hooks & config.toml](https://www.ac-bridge.com/guides/codex-hooks) |

---

## Quick Start

### 1. Run the Hook Doctor (read-only)

Check your existing `~/.claude/settings.json`, `~/.codex/config.toml`, and `~/.codex/hooks.json` for common silent failures (missing `[features] hooks = true`, `notify` placed under a `[table]` header, missing `"async": true`, or non-executable hook scripts):

```bash
node doctor/hook-doctor.mjs
```

### 2. Copy the Notification Script for Your OS

**Windows (PowerShell -- zero modules):**
```powershell
New-Item -ItemType Directory -Force "$HOME\.claude\hooks" | Out-Null
Copy-Item notifications\windows\notify.ps1 "$HOME\.claude\hooks\notify.ps1"

# Smoke test
'{"message":"Claude needs your permission"}' | powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$HOME\.claude\hooks\notify.ps1"
```
Then merge [`notifications/windows/claude-settings.json`](notifications/windows/claude-settings.json) into `~/.claude/settings.json` (updating `YOU` to your Windows username).

**macOS:**
```bash
mkdir -p ~/.claude/hooks
cp notifications/macos/notify.sh ~/.claude/hooks/notify.sh
chmod +x ~/.claude/hooks/notify.sh

# Smoke test
printf '{"message":"Finished build"}' | ~/.claude/hooks/notify.sh "Claude Code"
```
Then merge [`notifications/macos/claude-settings.json`](notifications/macos/claude-settings.json) into `~/.claude/settings.json`.

**Linux:**
```bash
mkdir -p ~/.claude/hooks
cp notifications/linux/notify.sh ~/.claude/hooks/notify.sh
chmod +x ~/.claude/hooks/notify.sh

# Smoke test
printf '{"message":"Finished build"}' | ~/.claude/hooks/notify.sh "Claude Code"
```
Then merge [`notifications/linux/claude-settings.json`](notifications/linux/claude-settings.json) into `~/.claude/settings.json`.

**Phone push (`ntfy.sh`):**
```bash
export AGENT_NTFY_TOPIC="choose-a-private-random-topic"
mkdir -p ~/.claude/hooks
cp notifications/phone/ntfy.sh ~/.claude/hooks/ntfy.sh
chmod +x ~/.claude/hooks/ntfy.sh
```

### 3. Add a Custom Claude Code Status Line

```bash
cp statusline/claude-statusline.sh ~/.claude/statusline.sh
chmod +x ~/.claude/statusline.sh

# Smoke test
printf '{"model":{"display_name":"Opus"},"workspace":{"current_dir":"%s"},"context_window":{"used_percentage":25}}' "$PWD" | ~/.claude/statusline.sh
```
Then add [`statusline/settings-snippet.json`](statusline/settings-snippet.json) to `~/.claude/settings.json`.

---

## Run Repo Tests

```bash
node --test tests/validate.test.mjs
```

---

## Want an Ambient Status Light Instead of Popups & Pings?

If desktop toasts and sound pings get noisy across multiple sessions, **[AC Bridge](https://www.ac-bridge.com/)** turns smart lights you already own (Philips Hue, Govee, WLED, Kasa/Tapo, LIFX, Elgato Key Light, Home Assistant, and more) into a quiet **[Claude Code and Codex status light](https://www.ac-bridge.com/claude-code-status-light)** so you can see from across the room when an agent is working, waiting for permission, or done -- free for one device per agent, no model API key required.

*Works with Claude Code and Codex. Not affiliated with or endorsed by Anthropic or OpenAI.*
