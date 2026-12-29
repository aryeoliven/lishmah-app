// Checks that the app uses only the design values written in docs/design.md.
//
//   npm run check:design            only what this branch adds, compared with main
//   npm run check:design -- --all   everything in the app that is not in the document
//   npm run check:design -- --base <commit>
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newViolations } from './design-check/compare.mjs';
import { componentProblems, newComponents } from './design-check/components.mjs';
import { allowedValues, readDesignDoc } from './design-check/doc.mjs';
import { breaksLock } from './design-check/locks.mjs';
import { lookReport } from './design-check/report.mjs';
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
/** What to do about a violation, in one sentence. */
function advice(v, tokens) {
  const near = closest(v, tokens);
  if (v.kind !== 'רכיב') return near ? ` הכי קרוב: ${near}.` : '';
  return near
    ? ` משתמשים ברכיב ${near}.`
    : ' אין עדיין רכיב כזה: בונים אותו ב-src/components/ui לפי הפרק ״כשחסר רכיב״.';
}
const problemOf = (v) =>
  v.kind === 'רכיב' ? `${v.value} צויר מחוץ לרכיבים המשותפים` : `${v.kind} ${v.value} לא מופיע במסמך העיצוב`;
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
    componentProblems(now.components, tokens).forEach((p) => console.log(`${p.file}:${p.line}  ${p.text}`));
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
  let newValues = [];
  const docErrors = [];
  const unlisted = componentProblems(now.components, tokens);
  try {
    const oldDoc = readDesignDoc(git('show', `${commit}:${DOC}`).toString());
    if (oldDoc.errors.length === 0) {
      const then = new Set(allowedValues(oldDoc.tokens).map((v) => v.label));
      const today = new Set(allowedValues(tokens).map((v) => v.label));
      const fresh = [...today].filter((label) => !then.has(label));
      newValues = fresh;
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
        for (const name of tokens.components.keys()) {
          if (!oldDoc.tokens.components.has(name) && !tokens.addedComponents.has(name)) {
            docErrors.push(`${name}: רכיב חדש נרשם רק בטבלה ״רכיבים שנוספו״`);
          }
        }
        if (locksChanged) docErrors.push('רק PR של שירה יכול לשנות את העקרונות הנעולים');
      }
    }
  } catch {
    // The document did not exist yet.
  }

  const locked = (v) => breaksLock(v.kind, v.value, tokens);
  const result =
    added.length > 0
      ? `${added.length === 1 ? 'נוספה' : 'נוספו'} ${plural(added.length)} משפת העיצוב.`
      : docErrors.length + unlisted.length > 0
        ? 'צריך לתקן את מסמך העיצוב.'
        : 'אין חריגות חדשות משפת העיצוב.';
  const debt = `חריגות ישנות שנשארו באפליקציה: ${now.violations.length - added.length} (לפני השינוי: ${before.violations.length}).`;
  const help = `משתמשים בערך שמופיע ב-${DOC}. אם אף ערך קיים לא מתאים, מוסיפים אחד לטבלה ״ערכים שנוספו״ לפי הפרק ״כשחסר ערך״. רכיב חסר בונים לפי הפרק ״כשחסר רכיב״. לא צריך אישור.`;

  for (const v of added) {
    const message = `${problemOf(v)} (${v.source}).${locked(v) ? ` הוא גם סותר עיקרון נעול (${locked(v)}), ואי אפשר להוסיף אותו.` : ''}${advice(v, tokens)}`;
    console.log(`${v.file}:${v.line}  ${message}`);
    annotate('error', v.file, v.line, message);
  }
  for (const error of docErrors) {
    console.log(`${DOC}  ${error}`);
    annotate('error', DOC, 1, error);
  }
  for (const p of unlisted) {
    console.log(`${p.file}:${p.line}  ${p.text}`);
    annotate('error', p.file, p.line, p.text);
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

  const look = {
    components: newComponents(before.components, now.components, tokens),
    values: newValues,
    exceptions: newViolations(before.exceptions, now.exceptions),
  };
  const report = lookReport(look, process.env.GITHUB_HEAD_REF);
  if (process.env.DESIGN_REPORT) writeFileSync(process.env.DESIGN_REPORT, report);
  if (look.components.length > 0) {
    console.log(`\nרכיבים חדשים. צריך לספר עליהם למי שביקש את העבודה:`);
    look.components.forEach((c) => console.log(`  ${c.name}: ${c.purpose} (${c.file})`));
  }
  summary(report);

  summary(
    [
      `<div dir="rtl">\n\n## ${result}\n`,
      added.length > 0 ? `${table(added, tokens)}\n\n${help}\n` : '',
      docErrors.length + unlisted.length > 0 ? `${[...docErrors, ...unlisted.map((p) => p.text)].map((e) => `- ${e}`).join('\n')}\n` : '',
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
  return added.length + docErrors.length + unlisted.length > 0 ? 1 : 0;
}

process.exitCode = await main();
