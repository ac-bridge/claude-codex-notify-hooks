# Terminal Bell, OSC 9 & tmux Notes

## Claude Code one-line terminal bell

Add to `~/.claude/settings.json`:

```json
{
  "preferredNotifChannel": "terminal_bell"
}
```

## Codex CLI built-in TUI notifications

Add to `~/.codex/config.toml`:

```toml
[tui]
notifications = true
notification_method = "auto"
notification_condition = "unfocused"
```

`notification_method` accepts `auto`, `osc9`, or `bel`.

## Using tmux

If your terminal supports OSC 9 / BEL notifications (iTerm2, Ghostty, Kitty, Windows Terminal) and they stop firing inside `tmux`, add these two lines to `~/.tmux.conf` and reload:

```tmux
set -g allow-passthrough on
set -g focus-events on
```

Full troubleshooting guides:
- [Claude Code notifications (iTerm2, Ghostty, Kitty, hooks)](https://www.ac-bridge.com/guides/claude-code-notifications)
- [Claude Code notifications in VS Code](https://www.ac-bridge.com/guides/claude-code-vscode-notifications)
- [Codex notifications & config.toml](https://www.ac-bridge.com/guides/codex-notifications)
