// Runs when Claude is about to finish (.claude/settings.json). When the work on this branch
// breaks the design rules, Claude gets the list and keeps working instead of finishing.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

function designChanged() {
  const paths = ['src', 'index.html', 'public/manifest.webmanifest', 'tailwind.config.js', 'docs/design.md'];
  const base = git('merge-base', 'HEAD', 'origin/main').trim();
  return Boolean(
    git('diff', '--name-only', base, '--', ...paths) +
      git('ls-files', '--others', '--exclude-standard', '--', ...paths),
  );
}

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  // Run by hand, without input
}

let changed = false;
try {
  // Once is enough: if Claude was already sent back, let it explain what is left.
  changed = !input.stop_hook_active && existsSync(join(ROOT, 'node_modules')) && designChanged();
} catch {
  // Not a git checkout, or main was never fetched. The PR check still runs.
}

if (changed) {
  const run = spawnSync(process.execPath, [join(ROOT, 'scripts/design-check.mjs')], { cwd: ROOT, encoding: 'utf8' });
  if (run.status === 1) {
    console.error(`${run.stdout}${run.stderr}\nFix this before you finish. See "Every change follows the design" in CLAUDE.md.`);
    process.exitCode = 2;
  }
}
