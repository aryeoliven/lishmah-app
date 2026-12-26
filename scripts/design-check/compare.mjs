// Which violations are new, compared with the code the change started from.
//
// Old violations do not fail the check, but their number can only go down. Nothing is
// stored: the starting point is scanned with the same rules, so when the document changes
// there is no list to rebuild.

const keyOf = (v) => `${v.kind}|${v.value}`;

function groupBy(items, key) {
  const groups = new Map();
  for (const item of items) {
    const name = key(item);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(item);
  }
  return groups;
}

export function newViolations(before, after) {
  const fileKey = (v) => `${v.file}|${keyOf(v)}`;
  const old = groupBy(before, fileKey);
  const now = groupBy(after, fileKey);

  // Lines that left a file, so code that only moved to another file is not new.
  const moved = new Map();
  for (const [name, items] of old) {
    const left = (now.get(name) ?? []).map((v) => v.text);
    for (const item of items) {
      const at = left.indexOf(item.text);
      if (at >= 0) left.splice(at, 1);
      else {
        const line = `${keyOf(item)}|${item.text}`;
        moved.set(line, (moved.get(line) ?? 0) + 1);
      }
    }
  }

  const added = [];
  for (const [name, items] of now) {
    const previous = old.get(name) ?? [];
    let extra = items.length - previous.length;
    if (extra <= 0) continue;
    // Show the lines that changed, not just any line with the same value.
    const known = previous.map((v) => v.text);
    const fresh = items.filter((item) => {
      const at = known.indexOf(item.text);
      if (at >= 0) known.splice(at, 1);
      return at < 0;
    });
    for (const item of fresh) {
      if (extra === 0) break;
      const line = `${keyOf(item)}|${item.text}`;
      extra--;
      if (moved.get(line) > 0) moved.set(line, moved.get(line) - 1);
      else added.push(item);
    }
  }
  return added.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}
