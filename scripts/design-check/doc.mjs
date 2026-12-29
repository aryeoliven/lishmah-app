// Reads the allowed design values from docs/design.md.
//
// Every table that follows a `<!-- design-tokens: <category> -->` line is read by its
// column names, so a redesign edits the tables and never this file.
import { addLockRule, breaksLock } from './locks.mjs';
import { colorsIn, fontKey, normalizeShadow } from './values.mjs';

const CATEGORIES = [
  'colors',
  'typography',
  'radius',
  'spacing',
  'shadow',
  'border',
  'blur',
  'icon-stroke',
  'motion',
  'locked',
  'added',
  'components',
  'added-components',
];
// The lists of what was added start empty.
const MAY_BE_EMPTY = ['added', 'added-components'];
const MARKER = /^<!--\s*design-tokens:\s*([\w-]+)\s*-->$/;
const EASINGS = /cubic-bezier\([^)]*\)|\bease(?:-in-out|-in|-out)?\b|\blinear\b/g;

const cells = (row) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim());

const inBackticks = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());

function readTable(lines, start) {
  const header = cells(lines[start] ?? '');
  const rows = [];
  for (let i = start + 2; lines[i]?.trim().startsWith('|'); i++) {
    const row = cells(lines[i]);
    rows.push(Object.fromEntries(header.map((name, col) => [name, row[col] ?? ''])));
  }
  return { rows, end: start + 2 + rows.length };
}

/** Numbers of one table: exact values, multiples (`4px*`) and minimums (`4000ms+`). */
function numberRule() {
  return { values: new Set(), steps: [], mins: [] };
}

function addNumber(rule, text) {
  const match = text.match(/^(\d*\.?\d+)(?:px|ms)?([*+]?)$/);
  if (!match) return false;
  const value = Number(match[1]);
  if (match[2] === '*') rule.steps.push(value);
  else if (match[2] === '+') rule.mins.push(value);
  else rule.values.add(value);
  return true;
}

export function numberAllowed(rule, value) {
  const near = (a, b) => Math.abs(a - b) < 0.01;
  return (
    near(value, 0) ||
    [...rule.values].some((v) => near(v, value)) ||
    rule.steps.some((step) => near(value / step, Math.round(value / step))) ||
    rule.mins.some((min) => value >= min)
  );
}

export function readDesignDoc(markdown) {
  const errors = [];
  const tokens = {
    colors: new Map(), // '#RRGGBB' -> name
    fonts: new Set(),
    sizes: numberRule(),
    weights: numberRule(),
    lineHeights: numberRule(),
    radius: numberRule(),
    radiusFull: false,
    spacing: numberRule(),
    shadow: new Set(),
    border: numberRule(),
    blur: numberRule(),
    iconStroke: numberRule(),
    durations: numberRule(),
    easings: new Set(),
    locks: new Map(), // rule name -> its value
    added: new Set(), // what the "added" table allows, as `kind value`
    components: new Map(), // shared component -> what it is for
    addedComponents: new Set(),
    replaces: new Map(), // raw element, role or package -> the components to use instead
  };
  // The kinds of the "added" table, in the words of the check's own messages
  const kinds = {
    'גודל טקסט': tokens.sizes,
    'גובה שורה': tokens.lineHeights,
    'פינה': tokens.radius,
    'ריווח': tokens.spacing,
    'עובי קו': tokens.border,
    'טשטוש': tokens.blur,
    'עובי אייקון': tokens.iconStroke,
    'משך תנועה': tokens.durations,
  };
  const simple = {
    radius: tokens.radius,
    spacing: tokens.spacing,
    border: tokens.border,
    blur: tokens.blur,
    'icon-stroke': tokens.iconStroke,
  };

  const lines = markdown.split('\n');
  const seen = new Set();
  const insideTables = new Set();

  lines.forEach((line, index) => {
    const category = line.trim().match(MARKER)?.[1];
    if (!category) return;
    const at = `docs/design.md:${index + 1}`;
    if (!CATEGORIES.includes(category)) {
      errors.push(`${at} סוג לא מוכר של טבלת ערכים: ${category}`);
      return;
    }
    const { rows, end } = readTable(lines, index + 1);
    for (let i = index; i < end; i++) insideTables.add(i);
    if (rows.length === 0 && !MAY_BE_EMPTY.includes(category)) {
      errors.push(`${at} אין טבלה מתחת לסימון ${category}`);
      return;
    }
    seen.add(category);

    rows.forEach((row, rowIndex) => {
      const where = `docs/design.md:${index + 4 + rowIndex}`;
      const bad = (what) => errors.push(`${where} לא הצלחתי לקרוא ${what} בטבלת ${category}`);

      if (category === 'locked') {
        for (const rule of inBackticks(row['ערך'] ?? '')) {
          if (!addLockRule(tokens.locks, rule)) bad(`את הכלל ${rule}`);
        }
        return;
      }

      if (category === 'components' || category === 'added-components') {
        const names = inBackticks(row['רכיב'] ?? '');
        if (names.length === 0) return bad('שם של רכיב');
        const empty = Object.keys(row).filter((column) => !row[column]);
        if (empty.length > 0) return bad(`את העמודות ${empty.join(', ')}`);
        for (const name of names) {
          tokens.components.set(name, (row['מתי'] ?? '').replace(/`/g, ''));
          if (category === 'added-components') tokens.addedComponents.add(name);
        }
        for (const element of inBackticks(row['במקום'] ?? '')) {
          tokens.replaces.set(element, [...(tokens.replaces.get(element) ?? []), ...names]);
        }
        return;
      }

      if (category === 'added') {
        const missing = ['סוג', 'ערך', 'שם ואיפה', 'למה ערך קיים לא הספיק', 'תאריך'].filter(
          (column) => !row[column],
        );
        if (missing.length > 0) return bad(`את העמודות ${missing.join(', ')}`);
        const kind = row['סוג'];
        const text = row['ערך'].replace(/`/g, '').trim();
        let shown = text;
        if (kind === 'צבע') {
          const color = colorsIn(text)[0];
          if (!color || !/^#[0-9A-F]{6}$/.test(color.hex)) return bad('צבע');
          tokens.colors.set(color.hex, row['שם ואיפה'].replace(/`/g, ''));
          shown = color.hex;
        } else if (kind === 'צל') {
          if (colorsIn(text).length === 0) return bad('צל');
          shown = normalizeShadow(text);
          tokens.shadow.add(shown);
        } else if (kind === 'קצב תנועה') {
          shown = text.match(EASINGS)?.[0].replace(/\s/g, '');
          if (!shown) return bad('קצב תנועה');
          tokens.easings.add(shown);
        } else if (!kinds[kind] || !/^\d*\.?\d+(px|ms)?$/.test(text)) {
          return bad(`${kind} ${text}`);
        } else {
          addNumber(kinds[kind], text);
          const unit = kind === 'גובה שורה' ? '' : kind === 'משך תנועה' ? 'ms' : 'px';
          shown = `${parseFloat(text)}${unit}`;
        }
        tokens.added.add(`${kind} ${shown}`);
        return;
      }

      if (category === 'typography') {
        const font = (row['פונט ומשקל'] ?? '').match(/^(.*?)\s+(\d{3}|Medium|Regular|Bold)$/);
        const size = (row['גודל / גובה שורה'] ?? '').match(/^(\d*\.?\d+)px\s*\/\s*(\d*\.?\d+)$/);
        if (!font || !size) return bad('פונט, משקל, גודל וגובה שורה');
        tokens.fonts.add(fontKey(font[1]));
        const named = { Medium: 500, Regular: 400, Bold: 700 };
        tokens.weights.values.add(named[font[2]] ?? Number(font[2]));
        tokens.sizes.values.add(Number(size[1]));
        tokens.lineHeights.values.add(Number(size[2]));
        return;
      }

      if (category === 'motion') {
        const durations = [...(row['משך'] ?? '').matchAll(/(\d*\.?\d+)ms\+?/g)].map((m) => m[0]);
        if (durations.length === 0) return bad('משך');
        durations.forEach((text) => addNumber(tokens.durations, text));
        for (const easing of (row.easing ?? '').match(EASINGS) ?? []) {
          tokens.easings.add(easing.replace(/\s/g, ''));
        }
        return;
      }

      const cell = row['ערך'] ?? '';
      if (category === 'colors') {
        const colors = colorsIn(cell);
        if (colors.length === 0) return bad('צבע');
        const name = inBackticks(row['תפקיד'] ?? '')[0] ?? row['איפה'] ?? '';
        colors.forEach((color) => {
          if (!tokens.colors.has(color.hex)) tokens.colors.set(color.hex, name.replace(/`/g, ''));
        });
        return;
      }

      const values = inBackticks(cell);
      if (values.length === 0) return bad('ערך');
      for (const value of values) {
        if (category === 'shadow') tokens.shadow.add(normalizeShadow(value));
        else if (category === 'radius' && value === 'full') tokens.radiusFull = true;
        else if (!addNumber(simple[category], value)) bad(`את ${value}`);
      }
    });
  });

  for (const category of CATEGORIES) {
    if (!seen.has(category)) {
      errors.push(`docs/design.md: חסרה טבלה עם הסימון <!-- design-tokens: ${category} -->`);
    }
  }

  // No table may allow what the locked principles rule out.
  for (const { kind, value, label } of allowedValues(tokens)) {
    const rule = breaksLock(kind, value, tokens);
    if (rule) errors.push(`docs/design.md: ${label} סותר עיקרון נעול (${rule})`);
  }

  // The prose and the tables may not disagree about colors.
  lines.forEach((line, index) => {
    if (insideTables.has(index)) return;
    for (const color of colorsIn(line)) {
      if (!tokens.colors.has(color.hex)) {
        errors.push(
          `docs/design.md:${index + 1} הצבע ${color.raw} מוזכר בטקסט ולא מופיע באף טבלה`,
        );
      }
    }
  });

  return { tokens, errors };
}

/** Everything allowed, one item per value. `label` is also how the "added" table names it. */
export function allowedValues(tokens) {
  const item = (kind, value, label = `${kind} ${value}`) => ({ kind, value, label });
  const numbers = (label, rule, unit = 'px') => [
    ...[...rule.values].map((v) => item(label, `${v}${unit}`)),
    ...rule.steps.map((v) => item(label, `${v}${unit}`, `${label} בכפולות של ${v}${unit}`)),
    ...rule.mins.map((v) => item(label, `${v}${unit}`, `${label} מ-${v}${unit} ומעלה`)),
  ];
  return [
    ...[...tokens.colors.keys()].map((hex) => item('צבע', hex)),
    ...[...tokens.fonts].map((font) => item('פונט', font)),
    ...numbers('גודל טקסט', tokens.sizes),
    ...numbers('משקל', tokens.weights, ''),
    ...numbers('גובה שורה', tokens.lineHeights, ''),
    ...numbers('פינה', tokens.radius),
    ...(tokens.radiusFull ? [item('פינה', 'full')] : []),
    ...numbers('ריווח', tokens.spacing),
    ...[...tokens.shadow].map((shadow) => item('צל', shadow)),
    ...numbers('עובי קו', tokens.border),
    ...numbers('טשטוש', tokens.blur),
    ...numbers('עובי אייקון', tokens.iconStroke),
    ...numbers('משך תנועה', tokens.durations, 'ms'),
    ...[...tokens.easings].map((easing) => item('קצב תנועה', easing)),
  ];
}
