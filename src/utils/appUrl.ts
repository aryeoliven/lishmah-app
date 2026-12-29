export const APP_FALLBACK_URL = 'https://lishmah-app.aryeoliven.workers.dev';

/**
 * Returns the active application origin (e.g. https://lishmah-app.aryeoliven.workers.dev),
 * falling back to APP_FALLBACK_URL when window.location.origin is unavailable.
 */
export function getAppOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.origin &&
    window.location.origin !== 'null'
  ) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return APP_FALLBACK_URL;
}

/** An invite to the app itself, without a group. */
export function buildAppInviteUrl(inviterUserId: string): string {
  return `${getAppOrigin()}/?by=${inviterUserId.slice(0, 8)}`;
}

/** `by` marks which member shared the link, so we know who invited whom. */
export function buildChavuraJoinUrl(
  inviteCode: string,
  inviterUserId?: string | null
): string {
  const by = inviterUserId ? `&by=${inviterUserId.slice(0, 8)}` : '';
  return `${getAppOrigin()}/?join=${encodeURIComponent(inviteCode)}${by}`;
}
