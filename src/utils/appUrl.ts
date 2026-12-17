export const APP_FALLBACK_URL = 'https://lishmah.netlify.app';

/**
 * Returns the active application origin (e.g. https://lishmah.netlify.app),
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

export function buildChavuraJoinUrl(inviteCode: string): string {
  return `${getAppOrigin()}/?join=${encodeURIComponent(inviteCode)}`;
}
