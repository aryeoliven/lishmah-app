// The shared components of src/components/ui against their tables in docs/design.md.

const DOC = 'docs/design.md';

/** What does not match, whatever the branch changed. */
export function componentProblems(components, tokens) {
  const problems = [];
  for (const [name, { file, line }] of components) {
    if (!tokens.components.has(name)) {
      problems.push({ file, line, text: `הרכיב ${name} לא רשום במסמך. מוסיפים לו שורה בטבלה ״רכיבים שנוספו״` });
    }
  }
  for (const name of tokens.components.keys()) {
    if (!components.has(name)) {
      problems.push({ file: DOC, line: 1, text: `הרכיב ${name} רשום במסמך ולא קיים ב-src/components/ui` });
    }
  }
  return problems;
}

/** The components this branch adds. */
export function newComponents(before, after, tokens) {
  return [...after]
    .filter(([name]) => !before.has(name))
    .map(([name, place]) => ({ name, ...place, purpose: tokens.components.get(name) ?? '' }));
}
