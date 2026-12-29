// The locked principles: what no added value and no exception may break.
//
// The rules and their numbers are in the "locked" table of docs/design.md.
import { fontKey } from './values.mjs';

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
  'max-radius': {
    parse: (text) => parseFloat(text) || null,
    broken: (kind, value, max) => kind === 'פינה' && parseFloat(value) > max,
  },
  // The first shadow of the document is the only one.
  'one-shadow': {
    parse: () => true,
    broken: (kind, value, setting, tokens) => kind === 'צל' && value !== [...tokens.shadow][0],
  },
  'no-italic': { parse: () => true, broken: (kind) => kind === 'סגנון טקסט' },
  'no-letter-spacing': { parse: () => true, broken: (kind) => kind === 'ריווח אותיות' },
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
export function breaksLock(kind, value, tokens) {
  for (const [name, setting] of tokens.locks) {
    if (RULES[name].broken(kind, value, setting, tokens)) return name;
  }
  return '';
}
