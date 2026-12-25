/* Continue with Google, Microsoft, GitHub or Facebook on the website (sign-in and sign-up pages).
 * The page keeps a secret in this tab and sends only its SHA-256. The server sends the browser back to this page
 * with a one-time code in the address fragment, which is worth nothing without the secret
 * (backend/routers/oauth.py). */
(function () {
  const KEY = 'physicx.oauth.verifier';
  const PROVIDERS = [
    ['google', 'Google', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>'],
    ['microsoft', 'Microsoft', '<svg viewBox="0 0 23 23" aria-hidden="true"><rect width="11" height="11" fill="#F25022"/><rect x="12" width="11" height="11" fill="#7FBA00"/><rect y="12" width="11" height="11" fill="#00A4EF"/><rect x="12" y="12" width="11" height="11" fill="#FFB900"/></svg>'],
    ['github', 'GitHub', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.94c-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.64 1.58.24 2.75.12 3.04.74.8 1.19 1.82 1.19 3.08 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.08.78 2.18v3.23c0 .3.2.66.79.55A11.5 11.5 0 0 0 23.5 12c0-6.27-5.23-11.5-11.5-11.5z"/></svg>'],
    ['facebook', 'Facebook', '<svg viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>']
  ];
  // The browser only ever leaves for the providers' own sign-in pages, over HTTPS.
  const PROVIDER_HOSTS = { google: 'accounts.google.com', microsoft: 'login.microsoftonline.com', github: 'github.com', facebook: 'www.facebook.com' };
  const isProviderUrl = (provider, url) => {
    try { const u = new URL(url); return u.protocol === 'https:' && u.hostname === PROVIDER_HOSTS[provider]; } catch (_) { return false; }
  };
  const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  document.addEventListener('DOMContentLoaded', async () => {
    const holder = document.querySelector('[data-oauth-buttons]'), auth = window.APP_AUTH;
    if (!holder || !auth) return;
    const route = window.AppRoute || ((p) => p);
    const message = document.getElementById('oauth-message') || document.getElementById('login-message');
    const say = (type, text) => auth.setMessage(message, type, text);
    const buttons = PROVIDERS.map(([id, name, logo]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'oauth-btn'; button.dataset.provider = id; button.title = `Continue with ${name}`;
      button.innerHTML = `${logo}<span>${name}</span>`;
      button.addEventListener('click', () => start(id, name, button));
      return button;
    });
    holder.replaceChildren(...buttons);
    const lock = (on, busy) => buttons.forEach((b) => { b.disabled = on; b.classList.toggle('is-busy', b === busy); });

    async function start(provider, name, button) {
      if (!window.crypto?.subtle) return say('error', 'This browser cannot sign in with another account. Use your email and password.');
      lock(true, button);
      say('info', `Opening ${name}…`);
      const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
      const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
      const result = await auth.apiRequest('/auth/oauth/start', { method: 'POST', body: { provider, client: 'web', return_to: `${location.origin}${location.pathname}`, challenge } });
      if (!result.success || !result.data?.url) { lock(false); return say('error', result.message); }
      if (!isProviderUrl(provider, result.data.url)) { lock(false); return say('error', `Signing in with ${name} is not available right now. Use your email and password.`); }
      sessionStorage.setItem(KEY, verifier);
      location.assign(result.data.url);
    }

    // Back from the provider: #code=… (or #error=…&message=…).
    const back = new URLSearchParams(location.hash.slice(1));
    if (!back.has('code') && !back.has('error')) return;
    history.replaceState(null, '', `${location.pathname}${location.search}`);
    const verifier = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (back.has('error')) return say('error', back.get('message') || 'Signing in did not finish. Try again.');
    if (!verifier) return say('error', 'This sign-in was started in another tab. Press the button again here.');
    lock(true);
    say('info', 'Finishing your sign-in…');
    const finished = await auth.apiRequest('/auth/oauth/finish', { method: 'POST', body: { code: back.get('code'), verifier } });
    if (!finished.success || !finished.data?.access_token) { lock(false); return say('error', finished.message); }
    const me = await auth.apiRequest('/me', { token: finished.data.access_token });
    auth.persistSession(finished.data.access_token, me.data?.email || '', finished.data.expires_in, false);
    auth.clearPendingEmail();
    say('success', 'Signed in.');
    window.setTimeout(() => { location.href = route('dashboard.html'); }, 500);
  });
})();
