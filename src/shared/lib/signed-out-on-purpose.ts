/**
 * Ending the session on purpose (log out, delete account) navigates home.
 * RequireAuth sees the session end first and would send the user to log in
 * instead; this short-lived mark tells it the navigation is already handled.
 */
/** Long enough for a slow logout request on mobile data. */
const GRACE_MS = 10_000;
let markedAt = 0;

export function markSignedOutOnPurpose(): void {
  markedAt = Date.now();
}

export function signedOutOnPurpose(): boolean {
  return Date.now() - markedAt < GRACE_MS;
}
