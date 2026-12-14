#!/usr/bin/env node
// Zero-dependency diagnostic tool for Claude Code (~/.claude/settings.json)
// and OpenAI Codex (~/.codex/config.toml & ~/.codex/hooks.json).
// Read-only: never modifies your files, never sends anything over the network.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export function expandHome(p, home = homedir()) {
  if (!p) return p;
  if (p === '~') return home;
  if (p.startsWith('~/') || p.startsWith('~\\')) return join(home, p.slice(2));
  return p;
}

const VALID_CLAUDE_HOOKS = new Set([
  'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PermissionRequest',
  'UserPromptSubmit', 'Notification', 'Stop', 'SubagentStart', 'SubagentStop',
  'TeammateIdle', 'TaskCompleted', 'PreCompact', 'SessionStart', 'SessionEnd',
]);

const VALID_CODEX_HOOKS = new Set([
  'SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PermissionRequest', 'Stop',
]);

export function checkJsonFile(filePath, { validEvents, home = homedir() }) {
  const issues = [];
  const ok = [];
  if (!existsSync(filePath)) {
    return { exists: false, ok, issues };
  }

  let parsed;
  try {
    parsed = JSON.parse(readFileSync(filePath, 'utf8'));
    ok.push(`Valid JSON: ${filePath}`);
  } catch (err) {
    issues.push(`Invalid JSON in ${filePath}: ${err.message}`);
    return { exists: true, ok, issues };
  }

  const hooks = parsed?.hooks;
  if (!hooks || typeof hooks !== 'object') {
    ok.push(`No "hooks" block configured in ${filePath}`);
    return { exists: true, ok, issues };
  }

  for (const [eventName, groups] of Object.entries(hooks)) {
    if (validEvents && !validEvents.has(eventName)) {
      issues.push(`Unknown hook event "${eventName}" in ${filePath} (check spelling/casing)`);
    }
    if (!Array.isArray(groups)) {
      issues.push(`hooks.${eventName} must be an array`);
      continue;
    }
    let commandCount = 0;
    for (const group of groups) {
      const inner = Array.isArray(group?.hooks) ? group.hooks : [];
      for (const h of inner) {
        if (h?.type !== 'command' || !h?.command) continue;
        commandCount++;
        if (h.async !== true) {
          issues.push(`hooks.${eventName}: command lacks "async": true (slow alerts can block the agent turn)`);
        }
        const firstToken = String(h.command).trim().split(/\s+/)[0].replace(/^['"]|['"]$/g, '');
        if (firstToken.startsWith('~/') || firstToken.startsWith('/') || firstToken.startsWith('./')) {
          const resolved = resolve(expandHome(firstToken, home));
          if (!existsSync(resolved)) {
            issues.push(`hooks.${eventName}: script not found at ${resolved}`);
          } else if (process.platform !== 'win32') {
            const mode = statSync(resolved).mode;
            if ((mode & 0o111) === 0) {
              issues.push(`hooks.${eventName}: ${resolved} is not executable (run chmod +x ${resolved})`);
            }
          }
        }
      }
    }
    ok.push(`hooks.${eventName}: ${commandCount} command hook(s) found`);
  }

  if (parsed?.statusLine?.command) {
    const first = String(parsed.statusLine.command).trim().split(/\s+/)[0].replace(/^['"]|['"]$/g, '');
    if (first.startsWith('~/') || first.startsWith('/')) {
      const resolved = resolve(expandHome(first, home));
      if (!existsSync(resolved)) {
        issues.push(`statusLine script not found at ${resolved}`);
      } else {
        ok.push(`statusLine script exists: ${resolved}`);
      }
    }
  }

  return { exists: true, ok, issues };
}

export function checkCodexToml(filePath) {
  const issues = [];
  const ok = [];
  if (!existsSync(filePath)) return { exists: false, ok, issues };

  const text = readFileSync(filePath, 'utf8');
  const lines = text.split(/\r?\n/);
  let currentSection = '';
  let hooksEnabled = false;
  let hasNotifyUnderTable = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/#.*$/, '').trim();
    if (!line) continue;
    const sec = /^\[([^\]]+)\]$/.exec(line);
    if (sec) {
      currentSection = sec[1].trim();
      continue;
    }
    if (/^notify\s*=/.test(line) && currentSection !== '') {
      hasNotifyUnderTable = true;
      issues.push(`Line ${i + 1}: "notify =" is placed under [${currentSection}] instead of top-level in ${filePath}`);
    }
    if (currentSection === 'features' && /^hooks\s*=\s*true\b/.test(line)) {
      hooksEnabled = true;
    }
  }

  if (!hasNotifyUnderTable) ok.push(`config.toml key placement looks valid: ${filePath}`);
  if (hooksEnabled) ok.push('Codex [features] hooks = true is enabled');
  return { exists: true, ok, issues, hooksEnabled };
}

export function runDoctor({ home = homedir() } = {}) {
  const claudeSettings = join(home, '.claude', 'settings.json');
  const codexToml = join(home, '.codex', 'config.toml');
  const codexHooks = join(home, '.codex', 'hooks.json');

  const claude = checkJsonFile(claudeSettings, { validEvents: VALID_CLAUDE_HOOKS, home });
  const toml = checkCodexToml(codexToml);
  const codex = checkJsonFile(codexHooks, { validEvents: VALID_CODEX_HOOKS, home });

  if (codex.exists && (!toml.exists || !toml.hooksEnabled)) {
    codex.issues.push('~/.codex/hooks.json exists, but [features] hooks = true was not found in ~/.codex/config.toml');
  }

  return { claude, toml, codex };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = runDoctor();
  const sections = [
    ['Claude Code (~/.claude/settings.json)', res.claude],
    ['Codex config (~/.codex/config.toml)', res.toml],
    ['Codex hooks (~/.codex/hooks.json)', res.codex],
  ];
  let totalIssues = 0;
  for (const [label, data] of sections) {
    console.log(`\n== ${label} ==`);
    if (!data.exists) {
      console.log('  [skip] file not found');
      continue;
    }
    for (const line of data.ok) console.log(`  [OK]   ${line}`);
    for (const line of data.issues) {
      totalIssues++;
      console.log(`  [WARN] ${line}`);
    }
  }
  console.log(`\nSummary: ${totalIssues} warning(s).`);
  console.log('Troubleshooting guides: https://www.ac-bridge.com/guides/claude-code-notifications');
  process.exit(totalIssues > 0 ? 1 : 0);
}
