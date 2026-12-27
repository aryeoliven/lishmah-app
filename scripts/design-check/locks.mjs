// The locked principles: what no added value and no exception may break.
//
// The rules and their numbers are in the "locked" table of docs/design.md.
import { fontKey, splitTop } from './values.mjs';

function hueOf(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  if (range < 8) return null; // a gray, or close to it
  const sector =
    max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return sector * 60;
}

const RULES = {
  'no-hue': {
    parse: (text) => text.match(/^(\d+)-(\d+)$/)?.slice(1).map(Number),
    broken: (kind, value, [from, to]) => {
      if (kind !== 'צבע' || !/^#[0-9A-F]{6}$/.test(value)) return false;
      const hue = hueOf(value);
      return hue !== null && hue >= from && hue <= to;
    },
  },
  fonts: {
    parse: (text) => (text ? text.split(',').map(fontKey) : null),
    broken: (kind, value, fonts) => kind === 'פונט' && !fonts.includes(fontKey(value)),
  },
  weights: {
    parse: (text) => (text ? text.split(',').map(Number) : null),
    broken: (kind, value, weights) => kind === 'משקל' && !weights.includes(Number(value)),
  },
  'min-text': {
    parse: (text) => parseFloat(text) || null,
    broken: (kind, value, min) => kind === 'גודל טקסט' && parseFloat(value) < min,
  },
  'max-border': {
    parse: (text) => parseFloat(text) || null,
    broken: (kind, value, max) => kind === 'עובי קו' && parseFloat(value) > max,
  },
  'no-hard-shadow': {
    parse: () => true,
    broken: (kind, value) =>
      kind === 'צל' &&
      splitTop(value, /,/).some((layer) => {
        const [x = 0, y = 0, blur = 0] = splitTop(layer, /\s/)
          .filter((part) => /^-?\d*\.?\d+(px|rem)?$/.test(part))
          .map(parseFloat);
        // The thin line of light inside the main button is not a hard shadow.
        return !/\binset\b/.test(layer) && (x !== 0 || y !== 0) && blur === 0;
      }),
  },
  'no-bounce': {
    parse: () => true,
    broken: (kind, value) => {
      if (kind !== 'קצב תנועה') return false;
      const [, y1, , y2] = value.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
      return [y1, y2].some((y) => y < 0 || y > 1);
    },
  },
};

/** Reads one rule, such as `min-text 13px`. False when it is not a known rule. */
export function addLockRule(locks, text) {
  const [, name, rest] = text.match(/^(\S+)\s*(.*)$/) ?? [];
  const value = RULES[name]?.parse(rest);
  if (!value) return false;
  locks.set(name, value);
  return true;
}

/** The name of the principle a value breaks, or an empty string. */
export function breaksLock(kind, value, locks) {
  for (const [name, setting] of locks) {
    if (RULES[name].broken(kind, value, setting)) return name;
  }
  return '';
}
