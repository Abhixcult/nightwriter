/*
 * Nightwriter settings.
 * Paste a Google OAuth "Web application" Client ID below to turn on Google
 * Sign-In and Drive sync. Enable the Google Drive API and add this site as an
 * authorized JavaScript origin first. Leave empty to stay local-only.
 */
window.NIGHTWRITER_CONFIG = {
  googleClientId: ''
};

/* Load the upgrade layer (styles now, script after app.js has run). */
(function () {
  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'upgrade.css?v=2';
  document.head.appendChild(css);
  document.addEventListener('DOMContentLoaded', function () {
    var js = document.createElement('script');
    js.src = 'upgrade.js?v=2';
    document.body.appendChild(js);
  });
})();
