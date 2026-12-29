// The allowed value closest to a rejected one, to make a fix quick.

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function closestColor(value, colors) {
  if (!/^#[0-9A-F]{6}$/.test(value)) return '';
  const target = channels(value);
  const distance = (hex) => channels(hex).reduce((sum, c, i) => sum + (c - target[i]) ** 2, 0);
  const [hex, name] = [...colors].sort((a, b) => distance(a[0]) - distance(b[0]))[0];
  return `${hex} (${name})`;
}

function closestNumber(value, rule, unit) {
  const target = parseFloat(value);
  const options = [
    ...rule.values,
    ...rule.mins,
    ...rule.steps.map((step) => Math.max(step, Math.round(target / step) * step)),
  ];
  const best = options.sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
  return best === undefined ? '' : `${best}${unit}`;
}

export function closest({ kind, value }, tokens) {
  const rules = {
    'גודל טקסט': [tokens.sizes, 'px'],
    'משקל': [tokens.weights, ''],
    'פינה': [tokens.radius, 'px'],
    'ריווח': [tokens.spacing, 'px'],
    'עובי קו': [tokens.border, 'px'],
    'טשטוש': [tokens.blur, 'px'],
    'עובי אייקון': [tokens.iconStroke, 'px'],
    'משך תנועה': [tokens.durations, 'ms'],
  };
  if (kind === 'רכיב') return (tokens.replaces.get(value) ?? []).join(' / ');
  if (kind === 'צבע') return closestColor(value, tokens.colors);
  if (kind === 'פונט') return [...tokens.fonts].join(' / ');
  if (kind === 'גובה שורה' && !value.endsWith('px')) return closestNumber(value, tokens.lineHeights, '');
  return rules[kind] ? closestNumber(value, ...rules[kind]) : '';
}
