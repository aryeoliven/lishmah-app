// What a person should look at after a change: nothing here fails the check.

/** The test version Cloudflare builds for a branch. Longer names get another address. */
function previewUrl(branch) {
  const name = (branch ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '-');
  return name && `${name}-lishmah-app`.length <= 63
    ? `https://${name}-lishmah-app.aryeoliven.workers.dev`
    : '';
}

/** Markdown for the comment on the PR; empty when there is nothing new. */
export function lookReport({ components, values, exceptions }, branch) {
  if (components.length + values.length + exceptions.length === 0) return '';
  const url = previewUrl(branch);
  const list = (title, lines) => (lines.length > 0 ? [`**${title}**`, '', ...lines.map((l) => `- ${l}`), ''] : []);
  return [
    '<div dir="rtl">',
    '',
    '### נוספו דברים חדשים לשפת העיצוב',
    '',
    `כדאי להסתכל אם הם מתאימים לכלל העיצוב. לא צריך לאשר, ואפשר לבקש שינוי גם אחר כך.${url ? ` [גרסת הבדיקה](${url})` : ''}`,
    '',
    ...list('רכיבים', components.map((c) => `\`${c.name}\`: ${c.purpose || 'עוד לא רשום במסמך'} (\`${c.file}\`)`)),
    ...list('ערכים', values),
    ...list('חריגות במקום אחד', exceptions.map((v) => `${v.kind} \`${v.value}\` ב-\`${v.file}:${v.line}\`: ${v.reason}`)),
    '</div>',
    '',
  ].join('\n');
}
