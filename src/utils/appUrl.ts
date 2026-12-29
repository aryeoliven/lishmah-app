import { APP_ADDRESS } from '../data/appAddress';

/**
 * Returns the active application origin (a test version has its own),
 * falling back to APP_ADDRESS when window.location.origin is unavailable.
 */
export function getAppOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.origin &&
    window.location.origin !== 'null'
  ) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return APP_ADDRESS;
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
