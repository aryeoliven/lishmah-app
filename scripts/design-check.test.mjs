// Tests of the design check itself, on a small made-up document and app.
// They do not depend on the real design values, so a redesign does not touch them.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { newViolations } from './design-check/compare.mjs';
import { componentProblems, newComponents } from './design-check/components.mjs';
import { readDesignDoc } from './design-check/doc.mjs';
import { releaseProblems } from './design-check/release.mjs';
import { lookReport } from './design-check/report.mjs';
import { scanApp } from './design-check/scan.mjs';

const table = (category, header, ...rows) =>
  [`<!-- design-tokens: ${category} -->`, header, '| --- | --- | --- |', ...rows, ''].join('\n');
const DOC = [
  table('colors', '| תפקיד | ערך | שימוש |', '| `brand` | #112233 | x |', '| `paper` | #FFFFFF | x |'),
  table('typography', '| סגנון | פונט ומשקל | גודל / גובה שורה |', '| `body` | Heebo 400 | 16px / 1.5 |', '| `verse` | Keter YG Medium | 28px / 1.9 |'),
  table('radius', '| ערך | איפה |', '| `16px` | x |', '| `full` | x |'),
  table('spacing', '| ערך | איפה |', '| `4px*` | x |', '| `18px` | x |'),
  table('shadow', '| ערך | איפה |', '| `0 10px 30px rgba(17, 34, 51, 0.10)` | x |'),
  table('border', '| ערך | איפה |', '| `1px` | x |'),
  table('blur', '| ערך | איפה |', '| `18px` | x |'),
  table('icon-stroke', '| ערך | איפה |', '| `1.5px` | x |'),
  table('motion', '| משך | easing |', '| 120ms | `ease-out` |', '| `4000ms+` | `ease-in-out` |'),
  table('locked', '| ערך | x |', '| `no-hue 65-200` | x |', '| `fonts Heebo, Keter YG` | x |', '| `weights 400, 500` | x |', '| `min-text 13px` | x |', '| `max-border 1px` | x |', '| `max-radius 16px` | x |', '| `one-shadow` | x |', '| `no-italic` | x |', '| `no-letter-spacing` | x |'),
  table('added', '| סוג | ערך | שם ואיפה | למה ערך קיים לא הספיק | תאריך |'),
  table('components', '| רכיב | במקום | מתי |', '| `Button` | `button` | פעולה |', '| `Modal` | `role=dialog` | הודעה |', '| `Icon` | `svg`, `lucide-react` | אייקון |'),
  table('added-components', '| רכיב | במקום | מתי | למה רכיב קיים לא הספיק | תאריך |'),
].join('\n');

const temp = join(dirname(fileURLToPath(import.meta.url)), '..', 'node_modules', '.tmp');
mkdirSync(temp, { recursive: true });
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

async function scan(files, doc = DOC) {
  const root = mkdtempSync(join(temp, 'design-test-'));
  made.push(root);
  const app = {
    'package.json': '{"type":"module"}',
    'tailwind.config.js':
      "export default { theme: { extend: { colors: { brand: 'var(--brand)', bad: 'var(--bad)' } } } };",
    'src/theme.css': ':root { --brand: #112233; }',
    ...files,
  };
  for (const [name, text] of Object.entries(app)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const { tokens, errors } = readDesignDoc(doc);
  assert.deepEqual(errors, []);
  return scanApp(root, tokens);
}
const found = async (files, doc) =>
  (await scan(files, doc)).violations.filter((v) => v.kind !== 'רכיב').map((v) => `${v.kind} ${v.value}`).sort();
const jsx = (code) => ({ 'src/A.tsx': code });

test('accepts what the document allows', async () => {
  const code = `
    import { X } from 'lucide-react';
    export const A = ({ on }: { on: boolean }) => (
      <div className={\`bg-brand text-[1rem] font-normal leading-[1.5] rounded-2xl p-4 px-[18px] -mt-[91px] border shadow-[0_10px_30px_rgba(17,34,51,0.1)] \${on ? 'bg-white/60' : ''}\`}
        style={{ color: '#112233', borderRadius: '50%', paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
        <X strokeWidth={1.5} /><a href="#abc">לא צבע: #123</a><i fill="url(#fade)" />
      </div>);`;
  assert.deepEqual(await found(jsx(code)), []);
});

test('rejects every kind of value in classes', async () => {
  const code = `export const A = () => <p className="bg-green-500 hover:text-[#ABCDEF] text-xs font-bold leading-[3] rounded-lg p-[7px] border-2 shadow-sm blur-[3px] duration-300 font-mono italic tracking-tight" />;`;
  assert.deepEqual(
    await found(jsx(code)),
    [
      'גובה שורה 3', 'גודל טקסט 12px', 'טשטוש 3px', 'משך תנועה 300ms', 'משקל 700',
      'סגנון טקסט italic', 'עובי קו 2px', 'פונט ui-monospace', 'פינה 8px', 'צבע #22C55E',
      'צבע #ABCDEF', 'צל 0 1px 2px 0 rgb(0 0 0 / 0.05)', 'ריווח 7px', 'ריווח אותיות -0.025em',
    ].sort(),
  );
});

test('rejects inline styles, SVG colors, strings and default icon strokes', async () => {
  const code = `
    import { X } from 'lucide-react';
    const COLORS = ['#ABC'];
    export const A = ({ on }: { on: boolean }) => (
      <div style={{ fontSize: 13, padding: on ? 7 : 8, background: 'linear-gradient(red, #112233)' }}>
        <X /><path fill="green" />
      </div>);`;
  assert.deepEqual(await found(jsx(code)), [
    'גודל טקסט 13px', 'עובי אייקון 2px', 'צבע #008000', 'צבע #AABBCC', 'צבע #FF0000', 'ריווח 7px',
  ]);
});

test('follows a token to its value, so fixing the token fixes its users', async () => {
  const code = jsx('export const A = () => <p className="text-bad" />;');
  const css = (value) => ({ 'src/theme.css': `:root { --bad: ${value}; }` });
  assert.deepEqual(await found({ ...code, ...css('#00FF00') }), ['צבע #00FF00', 'צבע #00FF00']);
  assert.deepEqual(await found({ ...code, ...css('#112233') }), []);
});

test('a new value in the document is enough, the check does not change', async () => {
  const code = jsx('export const A = () => <p className="bg-[#445566]" />;');
  assert.deepEqual(await found(code), ['צבע #445566']);
  assert.deepEqual(await found(code, DOC.replace('#112233', '#112233 #445566')), []);
});

test('checks css files, the page and its fonts', async () => {
  const files = {
    'src/b.css': '.a { font: 700 15px/2 Rubik; transition: color .12s ease-out 1s; animation: x 5s linear infinite; }',
    'index.html': '<meta content="#010203" /><link href="https://x/css2?family=Heebo:wght@400;700&family=Rubik" />',
  };
  assert.deepEqual(
    await found(files),
    ['גובה שורה 2', 'גודל טקסט 15px', 'משקל 700', 'משקל 700', 'פונט Rubik', 'פונט Rubik', 'צבע #010203', 'קצב תנועה linear'].sort(),
  );
});

test('an exception needs a reason and is listed', async () => {
  const line = (note) => jsx(`export const A = () => <p className="p-[7px]" />; // design-exception:${note}`);
  const approved = await scan(line(' שירה אישרה'));
  assert.equal(approved.violations.length, 0);
  assert.equal(approved.exceptions[0].reason, 'שירה אישרה');
  assert.equal((await scan(line(''))).violations.length, 1);
});

test('only additions are new: old, edited and moved lines are not', () => {
  const v = (file, line, text, value = '#F00') => ({ kind: 'צבע', value, file, line, text });
  const before = [v('a', 1, 'one'), v('a', 2, 'two')];
  assert.deepEqual(newViolations(before, [v('a', 5, 'one'), v('a', 9, 'two edited')]), []);
  assert.deepEqual(newViolations(before, [v('a', 1, 'one'), v('b', 1, 'two')]), []);
  assert.deepEqual(newViolations(before, [...before, v('a', 3, 'three')]), [v('a', 3, 'three')]);
  // Removing one in a file does not make room for another elsewhere.
  assert.deepEqual(newViolations(before, [v('a', 1, 'one'), v('b', 1, 'new')]), [v('b', 1, 'new')]);
  assert.deepEqual(newViolations(before, [v('a', 1, 'one', '#0F0')]), [v('a', 1, 'one', '#0F0')]);
});

test('a broken document fails loudly', () => {
  assert.match(readDesignDoc(DOC.replace('design-tokens: radius', 'x')).errors[0], /radius/);
  assert.match(readDesignDoc(`${DOC}\nרקע #ABCDEF`).errors[0], /#ABCDEF/);
  assert.match(readDesignDoc(DOC.replace('Heebo 400', 'Heebo')).errors[0], /typography/);
});

const withAdded = (kind, value, why = 'x') => {
  const row = `| ${kind} | \`${value}\` | x | ${why} | 1.1.2027 |`;
  return DOC.replace('\n<!-- design-tokens: components', `${row}\n\n<!-- design-tokens: components`);
};

test('a value in the "added" list is allowed', async () => {
  const uses = {
    'צבע #445566': 'bg-[#445566]', 'גודל טקסט 19px': 'text-[19px]', 'גובה שורה 1.3': 'leading-[1.3]',
    'פינה 6px': 'rounded-md', 'ריווח 6px': 'p-1.5', 'טשטוש 4px': 'blur-[4px]',
    'משך תנועה 300ms': 'duration-300',
  };
  await Promise.all(Object.entries(uses).map(async ([label, name]) => {
    const [, kind, value] = label.match(/^(\D+?) (#?\d.*)$/);
    const code = jsx(`export const A = () => <p className="${name}" />;`);
    assert.equal((await found(code)).length, 1, label);
    assert.deepEqual(await found(code, withAdded(kind, value)), [], label);
  }));
});

test('an added value needs every column and a known kind', () => {
  assert.match(readDesignDoc(withAdded('צבע', '#445566', '')).errors[0], /למה/);
  assert.match(readDesignDoc(withAdded('פונט', 'Rubik')).errors[0], /פונט/);
});

test('locked principles hold for the whole document', () => {
  const locked = {
    'צבע': ['#22C55E', '#0D9488'], 'גודל טקסט': ['11px'], 'עובי קו': ['2px'],
    'צל': ['0 4px 12px #112233'], 'פינה': ['24px'],
  };
  for (const [kind, values] of Object.entries(locked)) {
    for (const value of values) {
      assert.match(readDesignDoc(withAdded(kind, value)).errors[0] ?? '', /נעול/, value);
    }
  }
  assert.match(readDesignDoc(DOC.replace('Heebo 400', 'Rubik 400')).errors[0], /נעול/);
  assert.match(readDesignDoc(DOC.replace('Heebo 400', 'Heebo 700')).errors[0], /נעול/);
  assert.match(readDesignDoc(DOC.replace('no-italic', 'no-fun')).errors[0], /no-fun/);
});

test('an exception cannot break a locked principle', async () => {
  const code = jsx("export const A = () => <p className=\"bg-green-500 italic p-[7px]\" />; // design-exception: x");
  assert.deepEqual(await found(code), ['סגנון טקסט italic', 'צבע #22C55E']);
});

test('reads classes with a comma in them', async () => {
  const code = 'export const A = () => <p className="shadow-[0_4px_12px_rgba(17,34,51,0.1)]" />;';
  assert.equal((await found(jsx(code))).length, 1);
});

const handmade = async (files, doc) =>
  (await scan(files, doc)).violations.filter((v) => v.kind === 'רכיב').map((v) => v.value).sort();

test('a control drawn outside the shared components is found', async () => {
  const code = `
    import { X } from 'lucide-react';
    export const A = () => <div role="dialog"><button /><textarea /><svg /><Button /></div>;`;
  assert.deepEqual(await handmade(jsx(code)), ['button', 'lucide-react', 'role=dialog', 'svg', 'textarea']);
  assert.deepEqual(await handmade({ 'src/components/ui/A.tsx': code, 'src/components/AdminX.tsx': code }), []);
});

test('every shared component is listed in the document, and the other way round', async () => {
  const ui = (...names) => ({
    'src/components/ui/all.tsx': `${names.map((n) => `export function ${n}() { return null; }`).join('\n')}
      export const SIZE = 1; export type Name = string; function Hidden() { return null; }`,
  });
  const doc = `${DOC}| \`Stepper\` | אין | כמות | אין דומה | 1.1.2027 |\n`;
  const problems = async (names, text) =>
    componentProblems((await scan(ui(...names), text)).components, readDesignDoc(text).tokens);
  assert.deepEqual(await problems(['Button', 'Modal', 'Icon'], DOC), []);
  assert.match((await problems(['Button', 'Modal', 'Icon', 'Stepper'], DOC))[0].text, /Stepper/);
  assert.deepEqual(await problems(['Button', 'Modal', 'Icon', 'Stepper'], doc), []);
  assert.match((await problems(['Button', 'Modal', 'Icon'], doc))[0].text, /Stepper/);
  assert.match(readDesignDoc(doc.replace('אין דומה', '')).errors[0], /למה/);
});

test('reports what was added, and nothing when nothing was', () => {
  const { tokens } = readDesignDoc(DOC);
  const place = { file: 'src/components/ui/a.tsx', line: 1 };
  const components = newComponents(new Map([['Modal', place]]), new Map([['Modal', place], ['Button', place]]), tokens);
  assert.deepEqual(components.map((c) => c.name), ['Button']);
  const report = lookReport({ components, values: [], exceptions: [] }, 'claude/New_x');
  assert.match(report, /`Button`: פעולה/);
  assert.match(report, /https:\/\/claude-new-x-lishmah-app\./);
  assert.equal(lookReport({ components: [], values: [], exceptions: [] }, 'x'), '');
});

test('a release fails on a value and on a handmade control', async () => {
  const root = (code) => ({
    ...jsx(code),
    'docs/design.md': DOC,
    'src/components/ui/all.tsx': 'export const Button = 1, Modal = 1, Icon = 1;',
  });
  await scan(root('export const A = () => <Button />;'));
  assert.deepEqual(await releaseProblems(made.at(-1)), []);
  await scan(root('export const A = () => <button />;'));
  assert.match((await releaseProblems(made.at(-1)))[0], /button/);
  await scan(root('export const A = () => <p className="p-[7px]" />;'));
  assert.match((await releaseProblems(made.at(-1)))[0], /7px/);
});
