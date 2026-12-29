// Parsing of CSS values: colors, lengths, shadows and times.

const NAMED = {
  white: '#FFFFFF', black: '#000000', red: '#FF0000', green: '#008000', blue: '#0000FF',
  yellow: '#FFFF00', orange: '#FFA500', purple: '#800080', pink: '#FFC0CB', gray: '#808080',
  grey: '#808080', lime: '#00FF00', teal: '#008080', cyan: '#00FFFF', aqua: '#00FFFF',
  magenta: '#FF00FF', fuchsia: '#FF00FF', navy: '#000080', maroon: '#800000', olive: '#808000',
  silver: '#C0C0C0', gold: '#FFD700', brown: '#A52A2A', beige: '#F5F5DC', ivory: '#FFFFF0',
  indigo: '#4B0082', violet: '#EE82EE', coral: '#FF7F50', salmon: '#FA8072', tomato: '#FF6347',
  crimson: '#DC143C', turquoise: '#40E0D0', khaki: '#F0E68C', lavender: '#E6E6FA',
  whitesmoke: '#F5F5F5', lightgray: '#D3D3D3', lightgrey: '#D3D3D3', darkgray: '#A9A9A9',
  darkgrey: '#A9A9A9', dimgray: '#696969', skyblue: '#87CEEB', royalblue: '#4169E1',
  forestgreen: '#228B22', seagreen: '#2E8B57', limegreen: '#32CD32', emerald: '#50C878',
};
const COLOR =
  /(?<!url\(["']?)#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\((?:[^()]|\([^()]*\))*\)/gi;
const NAMED_COLOR = new RegExp(`(?<![\\w-])(?:${Object.keys(NAMED).join('|')})(?![\\w-])`, 'gi');

const toHex = (parts) =>
  '#' + parts.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();

function hslToRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4)];
}

function parseColor(raw) {
  if (raw.startsWith('#')) {
    let digits = raw.slice(1);
    if (digits.length <= 4) digits = [...digits].map((d) => d + d).join('');
    return { raw, hex: '#' + digits.slice(0, 6).toUpperCase(), clear: digits.slice(6) === '00' };
  }
  const [, name, body] = raw.match(/^(\w+)\((.*)\)$/s);
  const numbers = body.match(/-?\d*\.?\d+%?/g) ?? [];
  const alpha = body.match(/(?:\/|,[^,]*,[^,]*,)\s*(0*\.?0+%?)\s*$/);
  const values = numbers.slice(0, 3).map((n) => parseFloat(n));
  if (values.length === 3 && /^rgba?$/i.test(name)) {
    const scale = numbers[0].endsWith('%') ? 2.55 : 1;
    return { raw, hex: toHex(values.map((v) => v * scale)), clear: Boolean(alpha) };
  }
  if (values.length === 3 && /^hsla?$/i.test(name)) {
    const [h, s, l] = values;
    return { raw, hex: toHex(hslToRgb(h, s / 100, l / 100)), clear: Boolean(alpha) };
  }
  // A format the tables do not use (oklch and friends): never allowed as is.
  return { raw, hex: raw.replace(/\s+/g, ' '), clear: false };
}

/** Colors written in a text. Alpha is ignored; a fully transparent color does not count. */
export function colorsIn(text, { named = false } = {}) {
  const found = [...text.matchAll(COLOR)].map((m) => parseColor(m[0]));
  if (named) {
    const rest = text.replace(COLOR, ' ').replace(/url\([^)]*\)|var\([^)]*\)/g, ' ');
    for (const m of rest.matchAll(NAMED_COLOR)) {
      found.push({ raw: m[0], hex: NAMED[m[0].toLowerCase()], clear: false });
    }
  }
  return found.filter((color) => !color.clear);
}

export const fontKey = (name) => name.replace(/['"\s]/g, '').toLowerCase();

/** Lengths in px. rem counts as 16px; other units depend on the context and are skipped. */
export function lengthsIn(text) {
  return [...text.matchAll(/(?<![\w.#-])(-?\d*\.?\d+)(px|rem)\b/g)].map(
    (m) => Number(m[1]) * (m[2] === 'rem' ? 16 : 1),
  );
}

/** Times in ms. */
export function timesIn(text) {
  return [...text.matchAll(/(?<![\w.#-])(\d*\.?\d+)(ms|s)\b/g)].map(
    (m) => Number(m[1]) * (m[2] === 's' ? 1000 : 1),
  );
}

/** Splits on a separator, but not inside brackets. */
export function splitTop(text, separator) {
  const parts = [''];
  let depth = 0;
  for (const char of text) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (depth === 0 && separator.test(char)) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** One spelling for equal shadows, whatever the color format, spaces or zero units. */
export function normalizeShadow(text) {
  return splitTop(text, /,/)
    .map((layer) => {
      const alpha = layer.match(/[,/]\s*(\d*\.?\d+)\s*\)/)?.[1];
      const color = colorsIn(layer, { named: true })[0];
      const inset = /\binset\b/.test(layer) ? 'inset ' : '';
      const lengths = splitTop(layer, /\s/)
        .filter((part) => /^-?\d*\.?\d+(px|rem)?$/.test(part))
        .map((part) => parseFloat(part) * (part.endsWith('rem') ? 16 : 1));
      while (lengths.length < 4) lengths.push(0);
      const strength = alpha === undefined ? 1 : Number(alpha);
      return `${inset}${lengths.join(' ')} ${color?.hex ?? '?'}/${strength}`;
    })
    .join(', ');
}

/** The value with every known custom property replaced by its definition. */
export function resolveVars(value, vars, depth = 0) {
  if (depth > 10 || !value.includes('var(')) return value;
  const resolved = value.replace(
    /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/g,
    (whole, name, fallback) =>
      vars.get(name) ?? (fallback !== undefined && !name.startsWith('--tw-') ? fallback : whole),
  );
  return resolved === value ? value : resolveVars(resolved, vars, depth + 1);
}
