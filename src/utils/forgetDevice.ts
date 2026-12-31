/**
 * After an account is deleted: nothing of it stays on this phone. The sign-in, the progress,
 * drafts, the parashot that were saved and the cookies all go, as on a phone that never had the app.
 */
export function forgetDevice(): void {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    // Private mode: nothing was saved
  }
  for (const row of document.cookie.split('; ')) {
    document.cookie = `${row.split('=')[0]}=; Path=/; Max-Age=0`;
  }
}
