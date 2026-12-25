import { useSyncExternalStore } from 'react';
import { LEGAL_DATE_TEXT, TEXT_SECTIONS } from './editableTexts';
import { HE } from './he';

/**
 * Admin edits on top of the texts in HE. An edit replaces the text inside HE
 * itself, so every component keeps reading HE as usual. Values that change,
 * like a number of pearls, are written as {tokens}.
 */

export type TextEdits = Record<string, string>;

const TOKEN = /\{([^{}]+)\}/g;
const listeners = new Set<() => void>();
let edits: TextEdits = {};

function locate(path: string): { parent: Record<string, unknown>; key: string } {
  const keys = path.split('.');
  const key = keys.pop() as string;
  const parent = keys.reduce<unknown>(
    (node, k) => (node as Record<string, unknown>)[k],
    HE
  );
  return { parent: parent as Record<string, unknown>, key };
}

const texts = [
  ...TEXT_SECTIONS.flatMap((s) => s.texts),
  LEGAL_DATE_TEXT,
].map((text) => {
  const { parent, key } = locate(text.path);
  const original = parent[key] as string | ((...args: unknown[]) => string);
  return { ...text, parent, key, original };
});

/** The text as written in the code, by path, with {tokens} for its values */
export const ORIGINAL_TEXTS: TextEdits = Object.fromEntries(
  texts.map(({ path, original, tokens }) => [
    path,
    typeof original === 'string'
      ? original
      : original(...tokens.map((token) => `{${token}}`)),
  ])
);

/** Tokens the edit lost, and tokens it has that the text can't fill */
export function checkTokens(
  tokens: string[],
  value: string
): { missing: string[]; unknown: string[] } {
  const used = [...value.matchAll(TOKEN)].map((match) => match[1]);
  return {
    missing: tokens.filter((token) => !used.includes(token)),
    unknown: used.filter((token) => !tokens.includes(token)),
  };
}

export function applyTextEdits(next: TextEdits): void {
  edits = next;
  for (const { path, tokens, parent, key, original } of texts) {
    const edit = next[path];
    if (!edit) {
      parent[key] = original;
    } else if (typeof original === 'string') {
      parent[key] = edit;
    } else {
      parent[key] = (...args: unknown[]) =>
        edit.replace(TOKEN, (whole, token: string) => {
          const index = tokens.indexOf(token);
          return index < 0 ? whole : String(args[index]);
        });
    }
  }
  listeners.forEach((listener) => listener());
}

export const getTextEdits = (): TextEdits => edits;

export function useTextEdits(): TextEdits {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getTextEdits);
}
