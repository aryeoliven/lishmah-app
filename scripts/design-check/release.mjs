// The design check of a release. vite.config.ts runs it in every build.
//
// It looks at the whole app and not at a branch, so it needs no git history, and it also
// covers what reached main without a PR.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentProblems } from './components.mjs';
import { readDesignDoc } from './doc.mjs';
import { scanApp } from './scan.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** One line per problem; empty when the app matches docs/design.md. */
export async function releaseProblems(root = ROOT) {
  const { tokens, errors } = readDesignDoc(readFileSync(join(root, 'docs/design.md'), 'utf8'));
  if (errors.length > 0) return errors;
  const { violations, components } = await scanApp(root, tokens);
  return [
    ...componentProblems(components, tokens).map((p) => `${p.file}:${p.line} ${p.text}`),
    // Controls drawn by hand before this rule are not a reason to stop a release. A PR
    // cannot add new ones.
    ...violations
      .filter((v) => v.kind !== 'רכיב')
      .map((v) => `${v.file}:${v.line} ${v.kind} ${v.value} לא מופיע במסמך העיצוב (${v.source})`),
  ];
}
