import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDoctor } from '../doctor/hook-doctor.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const JSON_FILES = [
  'notifications/windows/claude-settings.json',
  'notifications/windows/codex-hooks.json',
  'notifications/macos/claude-settings.json',
  'notifications/macos/codex-hooks.json',
  'notifications/linux/claude-settings.json',
  'notifications/linux/codex-hooks.json',
  'notifications/phone/claude-settings.json',
  'notifications/phone/codex-hooks.json',
  'statusline/settings-snippet.json',
  'permissions/claude-safe-allow.json',
];

const SH_FILES = [
  'notifications/macos/notify.sh',
  'notifications/linux/notify.sh',
  'notifications/phone/ntfy.sh',
  'statusline/claude-statusline.sh',
];

describe('repository templates and scripts', () => {
  it('all JSON templates parse cleanly', () => {
    for (const rel of JSON_FILES) {
      const parsed = JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
      assert.equal(typeof parsed, 'object');
    }
  });

  it('all bash scripts pass bash -n syntax check', () => {
    for (const rel of SH_FILES) {
      execFileSync('bash', ['-n', join(ROOT, rel)]);
    }
  });

  it('claude-statusline.sh renders sample Claude Code JSON stdin', () => {
    const sample = JSON.stringify({
      model: { display_name: 'Opus' },
      workspace: { current_dir: ROOT },
      context_window: { used_percentage: 42.8 },
      session_id: 'test-session',
    });
    const out = execFileSync('bash', [join(ROOT, 'statusline/claude-statusline.sh')], {
      input: sample,
      encoding: 'utf8',
    }).trim();
    assert.match(out, /^\[Opus\] .+ \| ctx 42%$/);
  });

  it('hook-doctor catches invalid notify placement, missing [features] hooks, and non-executable scripts', () => {
    const fakeHome = mkdtempSync(join(tmpdir(), 'hook-doctor-'));
    try {
      mkdirSync(join(fakeHome, '.claude', 'hooks'), { recursive: true });
      mkdirSync(join(fakeHome, '.codex'), { recursive: true });
      const script = join(fakeHome, '.claude', 'hooks', 'alert.sh');
      writeFileSync(script, '#!/usr/bin/env bash\necho hi\n');
      chmodSync(script, 0o644); // intentionally not +x

      writeFileSync(join(fakeHome, '.claude', 'settings.json'), JSON.stringify({
        hooks: {
          Stop: [{ hooks: [{ type: 'command', command: '~/.claude/hooks/alert.sh' }] }],
        },
      }));
      writeFileSync(join(fakeHome, '.codex', 'config.toml'), '[tui]\nnotifications = true\nnotify = ["echo", "hi"]\n');
      writeFileSync(join(fakeHome, '.codex', 'hooks.json'), JSON.stringify({
        hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo done', async: true }] }] },
      }));

      const res = runDoctor({ home: fakeHome });
      assert.ok(res.claude.issues.some((i) => i.includes('"async": true')));
      assert.ok(res.claude.issues.some((i) => i.includes('not executable')));
      assert.ok(res.toml.issues.some((i) => i.includes('top-level')));
      assert.ok(res.codex.issues.some((i) => i.includes('hooks = true')));
    } finally {
      rmSync(fakeHome, { recursive: true, force: true });
    }
  });
});
