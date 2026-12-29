// Finds every design value the app uses, and reports the ones the document does not allow.
//
// Tailwind itself translates the classes, with the project's own config, and tokens are
// followed to their final value. A class whose token holds a wrong color is therefore
// reported too, and becomes valid by itself once the token is fixed.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import ts from 'typescript';
import { numberAllowed } from './doc.mjs';
import { breaksLock } from './locks.mjs';
import {
  colorsIn,
  fontKey,
  lengthsIn,
  normalizeShadow,
  resolveVars,
  splitTop,
  timesIn,
} from './values.mjs';

// The original files from the design handoff. The app does not import them.
const SKIP = ['src/design-reference/'];
// Where the shared components themselves are drawn
const UI = 'src/components/ui/';
// The admin panel is a tool for the team, with its own plain controls.
const ADMIN = /^src\/components\/Admin[A-Z]/;
// Controls that always come from a shared component, also when none exists yet.
const CONTROLS = ['button', 'input', 'textarea', 'select', 'dialog'];
const WEIGHTS = { normal: 400, bold: 700 };
const KEYWORDS = /^(inherit|initial|unset|revert|normal|none|auto)$/;
const EASING = /cubic-bezier\([^)]*\)|steps\([^)]*\)|(?<![\w-])(?:ease(?:-in-out|-in|-out)?|linear)(?![\w-])/g;

const isSpacing = (prop) => /^(padding|margin)(-|$)|^(row-|column-)?gap$/.test(prop);

/**
 * Checks one CSS declaration and returns the values the document does not allow.
 * `implicit` marks what Tailwind adds by itself (the line height of `text-sm`, the default
 * time of `transition`), which nobody chose.
 */
export function checkDeclaration(prop, value, tokens, { implicit = false } = {}) {
  const out = [];
  const add = (kind, shown) => out.push({ kind, value: String(shown) });
  const px = (n) => `${Number(n.toFixed(2))}px`;
  const checkNumbers = (kind, rule, numbers, show = px) =>
    numbers.forEach((n) => numberAllowed(rule, n) || add(kind, show(n)));
  const checkFont = (list) => {
    const first = splitTop(list, /,/)[0] ?? '';
    if (!first || KEYWORDS.test(first) || first.includes('var(')) return;
    if (!tokens.fonts.has(fontKey(first))) add('פונט', first.replace(/['"]/g, ''));
  };
  const checkWeight = (text) => {
    const weight = WEIGHTS[text] ?? Number(text);
    if (weight && !numberAllowed(tokens.weights, weight)) add('משקל', weight);
  };
  const checkLineHeight = (text) => {
    const number = Number(text.endsWith('%') ? parseFloat(text) / 100 : text);
    if (!Number.isNaN(number)) checkNumbers('גובה שורה', tokens.lineHeights, [number], String);
    else checkNumbers('גובה שורה', { values: new Set(), steps: [], mins: [] }, lengthsIn(text));
  };
  const checkShadow = (text) => {
    if (KEYWORDS.test(text) || !/\d/.test(text)) return;
    const shadow = normalizeShadow(text);
    if (/^(inset )?0 0 0 0 [^,]*$/.test(shadow)) return;
    if (!tokens.shadow.has(shadow)) add('צל', text.replace(/\s+/g, ' '));
  };

  value = value.replace(/!important/, '').trim();

  // Tailwind's own plumbing: only the shadow itself carries a choice.
  if (prop === '--tw-shadow') {
    checkShadow(value);
    return out;
  }
  if (prop === '--tw-shadow-colored' || value.includes('var(--tw-shadow')) return out;
  // The black of a mask is not a color anybody sees.
  if (/mask/.test(prop)) return out;

  if (prop === 'box-shadow' || prop === 'text-shadow') {
    checkShadow(value);
    return out;
  }
  if (/filter$/.test(prop) || /^--tw-(backdrop-)?(blur|drop-shadow)$/.test(prop)) {
    for (const [, body] of value.matchAll(/drop-shadow\(((?:[^()]|\([^()]*\))*)\)/g)) checkShadow(body);
    for (const [, body] of value.matchAll(/\bblur\(([^)]*)\)/g)) {
      checkNumbers('טשטוש', tokens.blur, lengthsIn(body));
    }
    return out;
  }
  // A custom property that holds a whole shadow
  if (prop.startsWith('--') && lengthsIn(value).length >= 2 && colorsIn(value).length > 0) {
    checkShadow(value);
    return out;
  }

  if (prop !== 'font-family' && prop !== 'content') {
    const named = !prop.startsWith('--') && !/^(animation|transition|will-change|grid)/.test(prop);
    for (const color of colorsIn(value, { named })) {
      if (!tokens.colors.has(color.hex)) add('צבע', color.hex);
    }
  }

  if (prop === 'font-family') checkFont(value);
  if (prop === 'font-size') checkNumbers('גודל טקסט', tokens.sizes, lengthsIn(value));
  if (prop === 'font-weight') checkWeight(value);
  if (prop === 'line-height' && !implicit) checkLineHeight(value);
  if (prop === 'letter-spacing' && !KEYWORDS.test(value) && parseFloat(value) !== 0) {
    add('ריווח אותיות', value);
  }
  if (prop === 'font-style' && /italic|oblique/.test(value)) add('סגנון טקסט', value);
  if (prop === 'font' && !KEYWORDS.test(value)) {
    const font = value.match(/^(.*?)(\d*\.?\d+(?:px|rem))(?:\s*\/\s*(\S+))?\s+(.+)$/);
    if (font) {
      checkWeight(font[1].match(/\b(\d{3}|bold)\b/)?.[1] ?? '400');
      if (/italic|oblique/.test(font[1])) add('סגנון טקסט', 'italic');
      checkNumbers('גודל טקסט', tokens.sizes, lengthsIn(font[2]));
      if (font[3]) checkLineHeight(font[3]);
      checkFont(font[4]);
    }
  }
  if (/^border(-\w+)*-radius$/.test(prop)) {
    const round = lengthsIn(value).filter((n) => n >= 999).length > 0 || /\b(50|100)%/.test(value);
    if (round) {
      if (!tokens.radiusFull) add('פינה', 'full');
    } else checkNumbers('פינה', tokens.radius, lengthsIn(value));
  } else if (/^border(-(top|right|bottom|left|inline|block)(-(start|end))?)?(-width)?$/.test(prop)) {
    checkNumbers('עובי קו', tokens.border, lengthsIn(value));
  }
  // A negative margin places an element; it is not a spacing.
  if (isSpacing(prop)) {
    checkNumbers('ריווח', tokens.spacing, lengthsIn(value).filter((n) => n > 0));
  }
  if (/^(transition|animation)(-duration)?$/.test(prop) && !implicit) {
    for (const part of splitTop(value, /,/)) {
      // The second time in a shorthand is the delay.
      checkNumbers('משך תנועה', tokens.durations, timesIn(part).slice(0, 1), (n) => `${n}ms`);
    }
  }
  if (/^(transition|animation)(-timing-function)?$/.test(prop) && !implicit) {
    for (const easing of value.match(EASING) ?? []) {
      const key = easing.replace(/\s/g, '');
      if (!tokens.easings.has(key)) add('קצב תנועה', key);
    }
  }
  return out;
}

const read = (root, file) => readFileSync(join(root, file), 'utf8');

function listFiles(root, dir, extensions) {
  if (!existsSync(join(root, dir))) return [];
  return readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && extensions.test(entry.name))
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter((file) => !SKIP.some((prefix) => file.startsWith(prefix)))
    .sort();
}

/** class name -> declarations, as Tailwind builds them for this project */
async function tailwindClasses(root, sources) {
  const configFile = join(root, 'tailwind.config.js');
  const config = (await import(pathToFileURL(configFile).href)).default;
  const css = await postcss([
    tailwindcss({
      ...config,
      content: sources.map((raw) => ({ raw, extension: 'tsx' })),
      corePlugins: { ...config.corePlugins, preflight: false },
    }),
  ]).process('@tailwind components; @tailwind utilities;', { from: undefined });

  const classes = new Map();
  css.root.walkRules((rule) => {
    // Tailwind writes a comma in a class name as the CSS escape `\2c `.
    const names = [...rule.selector.matchAll(/\.((?:\\[0-9a-f]{1,6}\s?|\\.|[\w-]|[^\x00-\x7F])+)/gi)]
      .map((m) =>
        m[1].replace(/\\(?:([0-9a-f]{1,6})\s?|(.))/gi, (_, code, char) =>
          code ? String.fromCodePoint(parseInt(code, 16)) : char,
        ),
      )
      .filter((name) => !/^(group|peer)(\/|$)/.test(name));
    for (const name of new Set(names)) {
      if (!classes.has(name)) classes.set(name, []);
      rule.each((node) => {
        if (node.type === 'decl') classes.get(name).push({ prop: node.prop, value: node.value });
      });
    }
  });
  return classes;
}

function isImplicit(className, prop, declarations) {
  const base = className.split(':').pop();
  if (prop === 'line-height') return declarations.some((d) => d.prop === 'font-size') && !base.includes('/');
  return /^transition/.test(base) && /^transition-(duration|timing-function)$/.test(prop);
}

const kebab = (name) => name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const STYLE_PROP =
  /^(color|background(Color|Image)?|fill|stroke|stopColor|floodColor|border(\w*(Width|Color|Radius))?|border(Top|Right|Bottom|Left)|outline(Color)?|boxShadow|textShadow|filter|backdropFilter|font(Family|Size|Weight|Style)?|lineHeight|letterSpacing|padding\w*|margin\w*|gap|rowGap|columnGap|transition(Duration|TimingFunction)?|animation(Duration|TimingFunction)?)$/;
const UNITLESS = /^(fontWeight|lineHeight)$/;

/** String and number literals an expression can end up as: `a ? 'x' : 'y'`, `x ?? 'y'`. */
function literalsOf(node) {
  if (!node) return [];
  if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node)) return [node];
  if (ts.isJsxExpression(node) || ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) {
    return literalsOf(node.expression);
  }
  if (ts.isConditionalExpression(node)) {
    return [...literalsOf(node.whenTrue), ...literalsOf(node.whenFalse)];
  }
  if (ts.isBinaryExpression(node)) {
    const fallback = [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken];
    if (fallback.includes(node.operatorToken.kind)) {
      return [...literalsOf(node.left), ...literalsOf(node.right)];
    }
    if (node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
      return literalsOf(node.right);
    }
  }
  return [];
}

function scanScript(file, code, context) {
  const { tokens, vars, classes, report } = context;
  const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, kind);
  const lineOf = (pos) => source.getLineAndCharacterOfPosition(pos).line + 1;
  const done = new Set();
  const handmade = !file.startsWith(UI) && !ADMIN.test(file);
  const checkHandmade = (what, node) => {
    if (!handmade || !(tokens.replaces.has(what) || CONTROLS.includes(what))) return;
    const line = lineOf(node.getStart());
    report({ kind: 'רכיב', value: what, file, line, source: node.getText().split('\n')[0].slice(0, 60) });
  };
  const lucide = new Set();

  const checkLiterals = (name, prop, literals) => {
    for (const literal of literals) {
      done.add(literal);
      const unit = ts.isNumericLiteral(literal) && !UNITLESS.test(name) ? 'px' : '';
      const value = resolveVars(literal.text + unit, vars);
      for (const found of checkDeclaration(prop, value, tokens)) {
        report({ ...found, file, line: lineOf(literal.getStart()), source: name });
      }
    }
  };

  const scanText = (text, start, inClassAttribute) => {
    const words = [...text.matchAll(/\S+/g)];
    const isClassList =
      inClassAttribute || words.some((m) => /[-:]/.test(m[0]) && classes.has(m[0]));
    let rest = text;
    for (const word of words) {
      const name = word[0];
      const declarations = isClassList ? classes.get(name) : undefined;
      if (!declarations) continue;
      rest = rest.slice(0, word.index) + ' '.repeat(name.length) + rest.slice(word.index + name.length);
      const seen = new Set();
      for (const { prop, value } of declarations) {
        const options = { implicit: isImplicit(name, prop, declarations) };
        for (const found of checkDeclaration(prop, resolveVars(value, vars), tokens, options)) {
          const key = `${found.kind} ${found.value}`;
          if (seen.has(key)) continue;
          seen.add(key);
          report({ ...found, file, line: lineOf(start + word.index), source: name });
        }
      }
    }
    for (const color of colorsIn(rest)) {
      if (tokens.colors.has(color.hex)) continue;
      const at = start + Math.max(0, rest.indexOf(color.raw));
      report({ kind: 'צבע', value: color.hex, file, line: lineOf(at), source: color.raw });
    }
  };

  const visit = (node, inClassAttribute) => {
    if (ts.isImportDeclaration(node)) {
      checkHandmade(node.moduleSpecifier.text, node);
      if (node.moduleSpecifier.text === 'lucide-react') {
        const named = node.importClause?.namedBindings;
        if (named && ts.isNamedImports(named)) {
          named.elements.forEach((element) => lucide.add(element.name.text));
        }
      }
      return;
    }

    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      checkHandmade(tag, node);
      if (lucide.has(tag)) {
        const attributes = node.attributes.properties;
        const stroke = attributes.find((a) => ts.isJsxAttribute(a) && a.name.getText() === 'strokeWidth');
        const spread = attributes.some((a) => ts.isJsxSpreadAttribute(a));
        const widths = stroke
          ? literalsOf(stroke.initializer).map((literal) => Number(literal.text))
          : spread ? [] : [2]; // 2 is the default of Lucide
        for (const width of widths) {
          if (numberAllowed(tokens.iconStroke, width)) continue;
          report({
            kind: 'עובי אייקון',
            value: `${width}px`,
            file,
            line: lineOf((stroke ?? node).getStart()),
            source: stroke ? `<${tag}>` : `<${tag}> בלי strokeWidth`,
          });
        }
      }
    }

    let classAttribute = inClassAttribute;
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText();
      if (name === 'role') {
        for (const role of literalsOf(node.initializer)) checkHandmade(`role=${role.text}`, node);
      }
      if (/^(href|xlinkHref|id)$/.test(name)) return; // '#abc' here is an anchor
      if (/class(name)?$/i.test(name)) classAttribute = true;
      if (/^(fill|stroke|stopColor|floodColor|color)$/.test(name)) {
        checkLiterals(name, kebab(name), literalsOf(node.initializer));
      }
      if (/^(fontSize|fontWeight|fontFamily|letterSpacing)$/.test(name)) {
        checkLiterals(name, kebab(name), literalsOf(node.initializer));
      }
    }
    if (ts.isPropertyAssignment(node) && file.endsWith('x')) {
      const name = node.name.getText().replace(/['"]/g, '');
      if (STYLE_PROP.test(name)) checkLiterals(name, kebab(name), literalsOf(node.initializer));
    }

    if (!done.has(node)) {
      if (ts.isStringLiteralLike(node)) scanText(node.text, node.getStart() + 1, classAttribute);
      else if (ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) {
        scanText(node.text, node.getStart() + 1, classAttribute);
      } else if (ts.isJsxText(node)) return;
    }
    ts.forEachChild(node, (child) => visit(child, classAttribute));
  };
  visit(source, false);
}

function scanStyles(file, code, { tokens, vars, report }) {
  postcss.parse(code, { from: file }).walkDecls((decl) => {
    if (decl.parent.type === 'atrule' && decl.parent.name === 'font-face') return;
    const value = resolveVars(decl.value, vars);
    for (const found of checkDeclaration(decl.prop, value, tokens)) {
      report({ ...found, file, line: decl.source.start.line, source: decl.prop });
    }
  });
}

function scanPage(file, code, { tokens, report }) {
  code.split('\n').forEach((text, index) => {
    const line = index + 1;
    for (const color of colorsIn(text)) {
      if (!tokens.colors.has(color.hex)) {
        report({ kind: 'צבע', value: color.hex, file, line, source: color.raw });
      }
    }
    for (const [, name, axes] of text.matchAll(/[?&](?:amp;)?family=([^:&"']+)(?::([^&"']+))?/g)) {
      const font = decodeURIComponent(name.replace(/\+/g, ' '));
      if (!tokens.fonts.has(fontKey(font))) {
        report({ kind: 'פונט', value: font, file, line, source: 'Google Fonts' });
        continue;
      }
      for (const weight of axes?.match(/\d{3}/g) ?? []) {
        if (!numberAllowed(tokens.weights, Number(weight))) {
          report({ kind: 'משקל', value: weight, file, line, source: `Google Fonts, ${font}` });
        }
      }
    }
  });
}

/** The shared components: what the files of src/components/ui export under a component's name. */
function sharedComponents(code) {
  const names = new Map();
  for (const [file, text] of code) {
    if (!file.startsWith(UI) || !file.endsWith('.tsx')) continue;
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    for (const node of source.statements) {
      if (!node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
      const declared = ts.isFunctionDeclaration(node)
        ? [node]
        : ts.isVariableStatement(node) ? node.declarationList.declarations : [];
      for (const { name } of declared) {
        const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
        if (/^[A-Z]\w*[a-z]/.test(name?.text ?? '')) names.set(name.text, { file, line });
      }
    }
  }
  return names;
}

/** Scans a checkout of the app. Returns what is not allowed, and the approved exceptions. */
export async function scanApp(root, tokens) {
  const scripts = listFiles(root, 'src', /\.tsx?$/);
  const styles = listFiles(root, 'src', /\.css$/);
  const pages = ['index.html', 'public/manifest.webmanifest'].filter((f) => existsSync(join(root, f)));
  const code = new Map([...scripts, ...styles, ...pages].map((file) => [file, read(root, file)]));

  const vars = new Map();
  for (const file of styles) {
    postcss.parse(code.get(file)).walkDecls(/^--/, (decl) => vars.set(decl.prop, decl.value));
  }
  const classes = await tailwindClasses(root, scripts.map((file) => code.get(file)));

  const violations = [];
  const exceptions = [];
  const lines = new Map([...code].map(([file, text]) => [file, text.split('\n')]));
  const report = (found) => {
    const all = lines.get(found.file);
    const text = (all[found.line - 1] ?? '').trim();
    // An exception cannot break a locked principle.
    const locked = breaksLock(found.kind, found.value, tokens);
    const reason = !locked && [text, all[found.line - 2] ?? '']
      .map((l) => l.match(/design-exception:\s*(.*?)\s*(?:\*\/\}?|-->|$)/)?.[1])
      .find(Boolean);
    (reason ? exceptions : violations).push({ ...found, text, ...(reason && { reason }) });
  };

  const context = { tokens, vars, classes, report };
  scripts.forEach((file) => scanScript(file, code.get(file), context));
  styles.forEach((file) => scanStyles(file, code.get(file), context));
  pages.forEach((file) => scanPage(file, code.get(file), context));
  return { violations, exceptions, components: sharedComponents(code) };
}
