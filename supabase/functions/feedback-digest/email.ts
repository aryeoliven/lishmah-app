export interface DigestItem {
  id: string;
  screen: string;
  message: string;
  created_at: string;
  display_name: string;
}

const SCREEN_NAMES: Record<string, string> = {
  path: 'מסלול',
  group: 'חבורה',
  shop: 'חנות',
  study: 'לימוד',
};

const dateFormat = new Intl.DateTimeFormat('he-IL', {
  timeZone: 'Asia/Jerusalem',
  weekday: 'long',
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Users write this text: escape HTML, and braces that Brevo reads as a template. */
function escapeText(text: string): string {
  return text.replace(/[&<>"'{}]/g, (char) => `&#${char.charCodeAt(0)};`);
}

export function buildDigestEmail(items: DigestItem[]): {
  subject: string;
  html: string;
} {
  const subject =
    items.length === 1
      ? 'לשמה: פידבק חדש אחד'
      : `לשמה: ${items.length} פידבקים חדשים`;

  const rows = items
    .map((item) => {
      const name = escapeText(item.display_name.trim() || 'ללא שם');
      const screen = SCREEN_NAMES[item.screen] ?? escapeText(item.screen);
      const date = dateFormat.format(new Date(item.created_at));
      return `<div style="background:#FFFAEF;border-radius:16px;padding:16px 18px;margin:0 0 12px">
<div style="font-size:14px;color:#5E608C;margin:0 0 6px">${name} · ${screen} · ${date}</div>
<div style="font-size:16px;line-height:1.5;white-space:pre-wrap">${escapeText(item.message)}</div>
</div>`;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<body style="margin:0;background:#FBF4E3">
<div dir="rtl" style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:Heebo,Arial,sans-serif;color:#3A3C66;text-align:right">
<h1 style="font-size:24px;font-weight:500;margin:0 0 16px">${subject}</h1>
${rows}
</div>
</body>
</html>`;

  return { subject, html };
}
