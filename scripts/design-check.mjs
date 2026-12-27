// Checks that the app uses only the design values written in docs/design.md.
//
//   npm run check:design            only what this branch adds, compared with main
//   npm run check:design -- --all   everything in the app that is not in the document
//   npm run check:design -- --base <commit>
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newViolations } from './design-check/compare.mjs';
import { allowedValues, readDesignDoc } from './design-check/doc.mjs';
import { breaksLock } from './design-check/locks.mjs';
import { scanApp } from './design-check/scan.mjs';
import { closest } from './design-check/suggest.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOC = 'docs/design.md';
const inCi = Boolean(process.env.GITHUB_ACTIONS);
const args = process.argv.slice(2);
const git = (...params) =>
  execFileSync('git', params, { cwd: ROOT, encoding: 'buffer', maxBuffer: 1 << 28 });
/** A line GitHub shows next to the code of the PR. */
const annotate = (level, file, line, message) => {
  if (!inCi) return;
  const text = message.replace(/%/g, '%25').replace(/\r?\n/g, '%0A');
  console.log(`::${level} file=${file},line=${line},title=שפת העיצוב::${text}`);
};
const plural = (n) => (n === 1 ? 'חריגה אחת' : `${n} חריגות`);

function baseCommit() {
  const at = args.indexOf('--base');
  if (at >= 0) return git('rev-parse', '--verify', `${args[at + 1]}^{commit}`).toString().trim();
  return git('merge-base', 'HEAD', 'origin/main').toString().trim();
}

/** The app as it was in a commit, next to this project so its packages are found. */
function checkout(commit) {
  const parent = join(ROOT, 'node_modules', '.tmp');
  mkdirSync(parent, { recursive: true });
  const dir = mkdtempSync(join(parent, 'design-base-'));
  const tracked = git('ls-tree', '-r', '--name-only', commit).toString().split('\n');
  const wanted = ['src', 'index.html', 'package.json', 'tailwind.config.js', 'public/manifest.webmanifest'];
  const present = wanted.filter((p) => tracked.some((file) => file === p || file.startsWith(`${p}/`)));
  execFileSync('tar', ['-x', '-C', dir], { input: git('archive', commit, ...present) });
  return dir;
}

function summary(text) {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n');
}

function table(items, tokens) {
  const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/`/g, "'");
  return [
    '| איפה | מה לא מופיע במסמך | איך זה כתוב | הכי קרוב במסמך |',
    '| --- | --- | --- | --- |',
    ...items.map(
      (v) =>
        `| \`${v.file}:${v.line}\` | ${v.kind} \`${cell(v.value)}\` | \`${cell(v.source)}\` | ${cell(closest(v, tokens) || '')} |`,
    ),
  ].join('\n');
}

function printAll(violations) {
  const count = (key) => {
    const totals = new Map();
    violations.forEach((v) => totals.set(key(v), (totals.get(key(v)) ?? 0) + 1));
    return [...totals].sort((a, b) => b[1] - a[1]);
  };
  for (const v of violations) console.log(`${v.file}:${v.line}  ${v.kind} ${v.value}  (${v.source})`);
  console.log(`\nלפי סוג:`);
  count((v) => v.kind).forEach(([name, n]) => console.log(`  ${n}  ${name}`));
  console.log(`\nלפי קובץ:`);
  count((v) => v.file).forEach(([name, n]) => console.log(`  ${n}  ${name}`));
  console.log(`\nבסך הכול ${plural(violations.length)}.`);
}

async function main() {
  const { tokens, errors } = readDesignDoc(readFileSync(join(ROOT, DOC), 'utf8'));
  if (errors.length > 0) {
    console.error(`אי אפשר לבדוק, כי יש בעיה במסמך העיצוב:\n${errors.join('\n')}`);
    errors.forEach((e) => annotate('error', DOC, e.match(/design\.md:(\d+)/)?.[1] ?? 1, e));
    summary(`<div dir="rtl">\n\n## יש בעיה במסמך העיצוב\n\n${errors.map((e) => `- ${e}`).join('\n')}\n\n</div>`);
    return 1;
  }

  const now = await scanApp(ROOT, tokens);
  if (args.includes('--all')) {
    printAll(now.violations);
    return 0;
  }

  const commit = baseCommit();
  const dir = checkout(commit);
  let before;
  try {
    before = await scanApp(dir, tokens);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const added = newViolations(before.violations, now.violations);

  // What this change allows from now on. New values belong in the one list Shira reviews.
  let docChanges = [];
  const docErrors = [];
  try {
    const oldDoc = readDesignDoc(git('show', `${commit}:${DOC}`).toString());
    if (oldDoc.errors.length === 0) {
      const then = new Set(allowedValues(oldDoc.tokens).map((v) => v.label));
      const today = new Set(allowedValues(tokens).map((v) => v.label));
      const fresh = [...today].filter((label) => !then.has(label));
      const locks = (t) => JSON.stringify([...t.locks].sort());
      const locksChanged = locks(oldDoc.tokens) !== locks(tokens);
      docChanges = [
        ...fresh.map((label) => `נוסף: ${label}`),
        ...[...then].filter((label) => !today.has(label)).map((label) => `ירד: ${label}`),
        ...(locksChanged ? ['העקרונות הנעולים השתנו'] : []),
      ];
      if (!process.env.DESIGN_OWNER) {
        for (const label of fresh.filter((name) => !tokens.added.has(name))) {
          docErrors.push(`${label}: ערך חדש נרשם רק בטבלה ״ערכים שנוספו״`);
        }
        if (locksChanged) docErrors.push('רק PR של שירה יכול לשנות את העקרונות הנעולים');
      }
    }
  } catch {
    // The document did not exist yet.
  }

  const locked = (v) => breaksLock(v.kind, v.value, tokens.locks);
  const result =
    added.length > 0
      ? `${added.length === 1 ? 'נוספה' : 'נוספו'} ${plural(added.length)} משפת העיצוב.`
      : docErrors.length > 0
        ? 'צריך לתקן את מסמך העיצוב.'
        : 'אין חריגות חדשות משפת העיצוב.';
  const debt = `חריגות ישנות שנשארו באפליקציה: ${now.violations.length - added.length} (לפני השינוי: ${before.violations.length}).`;
  const help = `משתמשים בערך שמופיע ב-${DOC}. אם אף ערך קיים לא מתאים, מוסיפים אחד לטבלה ״ערכים שנוספו״ לפי הפרק ״כשחסר ערך״. לא צריך אישור.`;

  for (const v of added) {
    const near = closest(v, tokens);
    const message = `${v.kind} ${v.value} לא מופיע במסמך העיצוב (${v.source}).${locked(v) ? ` הוא גם סותר עיקרון נעול (${locked(v)}), ואי אפשר להוסיף אותו.` : ''}${near ? ` הכי קרוב: ${near}.` : ''}`;
    console.log(`${v.file}:${v.line}  ${message}`);
    annotate('error', v.file, v.line, message);
  }
  for (const error of docErrors) {
    console.log(`${DOC}  ${error}`);
    annotate('error', DOC, 1, error);
  }
  console.log(`\n${result}\n${debt}`);
  if (added.length > 0) console.log(help);
  if (now.exceptions.length > 0) {
    console.log(`\nחריגות שסומנו בכוונה:`);
    now.exceptions.forEach((v) => console.log(`  ${v.file}:${v.line}  ${v.kind} ${v.value}: ${v.reason}`));
  }
  if (docChanges.length > 0) {
    console.log(`\nהערכים המותרים במסמך השתנו:\n${docChanges.map((c) => `  ${c}`).join('\n')}`);
    annotate('warning', DOC, 1, `הערכים המותרים השתנו. ${docChanges.join(', ')}`);
  }

  summary(
    [
      `<div dir="rtl">\n\n## ${result}\n`,
      added.length > 0 ? `${table(added, tokens)}\n\n${help}\n` : '',
      docErrors.length > 0 ? `${docErrors.map((e) => `- ${e}`).join('\n')}\n` : '',
      debt,
      now.exceptions.length > 0
        ? `\n**חריגות שסומנו בכוונה**\n\n${now.exceptions.map((v) => `- \`${v.file}:${v.line}\` ${v.kind} ${v.value}: ${v.reason}`).join('\n')}`
        : '',
      docChanges.length > 0
        ? `\n**הערכים המותרים במסמך השתנו**\n\n${docChanges.map((c) => `- ${c}`).join('\n')}`
        : '',
      '\n</div>',
    ].join('\n'),
  );
  return added.length > 0 || docErrors.length > 0 ? 1 : 0;
}

process.exitCode = await main();
