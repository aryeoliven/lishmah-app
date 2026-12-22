/**
 * Remembers how this device first reached the app, until the user signs up:
 * an invite link (?join for a group, ?by for who invited), a campaign link (?utm_source) or another site.
 */
const ORIGIN_KEY = 'lishmah:first-origin';

export interface VisitOrigin {
  join?: string;
  by?: string;
  ref?: string;
  campaign?: string;
}

export function captureVisitOrigin(): void {
  try {
    const params = new URLSearchParams(window.location.search);
    const join = params.get('join') ?? undefined;
    const by = params.get('by') ?? undefined;
    // An invite says more than an earlier plain visit, so it replaces it
    if (localStorage.getItem(ORIGIN_KEY) !== null && !join && !by) return;

    const refHost = document.referrer
      ? new URL(document.referrer).hostname
      : '';
    const origin: VisitOrigin = {
      join,
      by,
      ref:
        refHost && refHost !== window.location.hostname ? refHost : undefined,
      campaign: params.get('utm_source') ?? undefined,
    };
    localStorage.setItem(ORIGIN_KEY, JSON.stringify(origin));
  } catch {
    // Storage unavailable: the origin stays unknown
  }
}

export function getVisitOrigin(): VisitOrigin | null {
  try {
    const raw = localStorage.getItem(ORIGIN_KEY);
    return raw ? (JSON.parse(raw) as VisitOrigin) : null;
  } catch {
    return null;
  }
}
