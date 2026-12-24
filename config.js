/*
 * Nightwriter — free Google Sign-In setup.
 *
 * Paste your Google OAuth "Web application" Client ID below to turn on
 * Google Sign-In and per-user sync (documents are saved to a private app
 * folder in the user's own Google Drive).
 *
 * Setup is free:
 *   1. console.cloud.google.com → APIs & Services → Credentials
 *   2. Enable "Google Drive API".
 *   3. Create an OAuth client ID → Web application.
 *   4. Add your site address to "Authorized JavaScript origins".
 *   5. Paste the Client ID here and reload the page.
 *
 * Leave it empty to keep the desk local-only (no sign-in).
 */
window.NIGHTWRITER_CONFIG = {
  googleClientId: ''
};
