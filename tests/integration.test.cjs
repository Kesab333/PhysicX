const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = (name) => readFileSync(path.join(__dirname, '..', 'js', `${name}.js`), 'utf8');
function storage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
}
function browser(fetch = async () => { throw new Error('offline'); }) {
  const context = {
    localStorage: storage(), sessionStorage: storage(), AbortController,
    document: { addEventListener() {}, querySelectorAll: () => [], getElementById: () => null },
    fetch, setTimeout, clearTimeout,
    location: { pathname: '/', href: 'https://example.test/' }
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(source('config'), context);
  vm.runInContext(source('auth'), context);
  return context;
}

test('website and application share session keys with opt-in persistent login', () => {
  const context = browser();
  context.APP_AUTH.persistSession('access-token', 'Person@Example.Test', 3600);
  assert.equal(context.sessionStorage.getItem('physicx_jwt'), 'access-token');
  assert.equal(context.localStorage.getItem('physicx_jwt'), null);
  assert.equal(context.APP_AUTH.getStoredEmail(), 'person@example.test');
  context.APP_AUTH.persistSession('remember-token', 'Person@Example.Test', 3600, true);
  assert.equal(context.sessionStorage.getItem('physicx_jwt'), null);
  assert.equal(context.APP_AUTH.getToken(), 'remember-token');
  context.APP_AUTH.clearSession();
  assert.equal(context.APP_AUTH.getToken(), '');
  assert.equal(context.localStorage.getItem('physicx_token_expires_at'), null);
});

test('requests use the same-origin API and preserve flat response bodies', async () => {
  let request;
  const context = browser(async (url, options) => {
    request = { url, options };
    return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ email: 'user@example.test' }) };
  });
  const result = await context.APP_AUTH.apiRequest('/me', { token: 'test-token' });
  assert.equal(request.url, '/api/me');
  assert.equal(request.options.headers.Authorization, 'Bearer test-token');
  assert.equal(result.data.email, 'user@example.test');
  assert.equal(context.CONFIG.APP_URL, undefined, 'the website never links into the app');
  assert.equal(context.APP_CONTEXT.route('login.html'), '/login.html');
});

test('API validation errors and unavailable servers never return success', async () => {
  const context = browser(async () => ({
    ok: false, status: 422, headers: { get: () => 'application/json' },
    json: async () => ({ detail: [{ msg: 'Password is too short' }] })
  }));
  assert.equal((await context.APP_AUTH.apiRequest('/register')).message, 'Password is too short');
  const offline = browser();
  const result = await offline.APP_AUTH.apiRequest('/login');
  assert.equal(result.success, false);
  assert.equal(result.status, 0);
});

test('payment confirmation checks the current server-owned order', async () => {
  const context = browser();
  const paths = [];
  context.APP_AUTH.apiRequest = async (route) => {
    paths.push(route);
    return { success: true, data: { status: 'pending' } };
  };
  vm.runInContext(source('payment'), context);
  assert.equal(await context.APP_PAYMENTS.pollPayment('order_123', { attempts: 1 }), 'pending');
  assert.deepEqual(paths, ['/payments/order_123']);
  context.APP_AUTH.apiRequest = async () => ({ success: true, data: { status: 'successful' } });
  assert.equal(await context.APP_PAYMENTS.pollPayment('order_123', { attempts: 1 }), 'confirmed');
  context.APP_AUTH.apiRequest = async () => ({ success: false, status: 404 });
  assert.equal(await context.APP_PAYMENTS.pollPayment('someone-elses-order', { attempts: 1 }), 'unavailable');
});

test('GitHub Pages pages link inside the repository and call the PhysicX server', () => {
  const context = {
    document: { addEventListener() {}, querySelectorAll: () => [], getElementById: () => null },
    location: { hostname: 'kesab333.github.io', pathname: '/PhysicX/about/about.html' }
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(source('config'), context);
  assert.equal(context.APP_CONTEXT.route('login.html'), '/PhysicX/login.html');
  assert.equal(context.CONFIG.API_URL, 'https://physicx-api.onrender.com/api');
});

// ---- Security of every page (the site is public: nothing may run that the site did not ship) ----
const { readdirSync, existsSync } = require('node:fs');
const crypto = require('node:crypto');
const siteRoot = path.join(__dirname, '..');
function pages(dir = siteRoot) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.') || entry.name === 'tests' || entry.name === 'node_modules') return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return pages(full);
    return entry.name.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(entry.name) ? [full] : [];
  });
}
const page = (file) => readFileSync(file, 'utf8');
const name = (file) => path.relative(siteRoot, file).replace(/\\/g, '/');

test('every page has a strict content security policy and referrer policy', () => {
  for (const file of pages()) {
    const html = page(file);
    const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
    assert.ok(csp, `${name(file)} has no CSP`);
    assert.match(csp[1], /object-src 'none'|default-src 'none'/, name(file));
    assert.match(csp[1], /base-uri '(self|none)'/, name(file));
    assert.doesNotMatch(csp[1], /'unsafe-eval'|script-src[^;]*'unsafe-inline'/, name(file));
    // LAN classrooms are served over plain HTTP; the server adds the HTTPS upgrade only over HTTPS.
    assert.doesNotMatch(csp[1], /upgrade-insecure-requests/, name(file));
    if (name(file) !== 'docs/index.html') assert.match(html, /<meta name="referrer" content="strict-origin-when-cross-origin">/, name(file));
  }
});

test('pages run no inline code: no inline scripts, no on* handlers, no javascript: links', () => {
  for (const file of pages()) {
    const html = page(file);
    const csp = html.match(/content="([^"]*script-src[^"]*)"/)?.[1] || '';
    for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      // The only allowed inline script is pinned by its exact SHA-256 in the page's own policy.
      const hash = crypto.createHash('sha256').update(code).digest('base64');
      assert.ok(csp.includes(`'sha256-${hash}'`), `${name(file)} has an inline script that its policy does not pin`);
    }
    assert.doesNotMatch(html.replace(/<script type="application\/ld\+json">[^<]*<\/script>/g, ''), /<script\s(?![^>]*\bsrc=)[^>]*>[^<]+</, `${name(file)} inline script with attributes`);
    assert.doesNotMatch(html, /\son[a-z]+\s*=\s*["']/i, `${name(file)} has an inline event handler`);
    assert.doesNotMatch(html, /href\s*=\s*["']\s*javascript:/i, name(file));
    assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/, `${name(file)} loads a third-party font`);
  }
});

test('only the pricing page may load the payment provider', () => {
  for (const file of pages()) {
    const html = page(file);
    if (name(file) === 'pricing.html') assert.match(html, /checkout\.razorpay\.com/);
    else assert.doesNotMatch(html, /checkout\.razorpay\.com/i, name(file));
  }
});

test('links that open other sites cannot reach back into the page', () => {
  for (const file of pages()) {
    for (const [tag] of page(file).matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) assert.match(tag, /rel="[^"]*noopener[^"]*"/, `${name(file)}: ${tag}`);
  }
});

test('old screenshots are gone and every local image, script and stylesheet exists', () => {
  for (const file of pages()) {
    const html = page(file);
    assert.doesNotMatch(html, /assets\/screenshots/, name(file));
    for (const [, ref] of html.matchAll(/(?:src|href|data-full)="([^"#?]+\.(?:webp|png|jpg|svg|css|js))"/g)) {
      if (/^(https?:)?\/\//.test(ref)) continue;
      const target = ref.startsWith('/') ? path.join(siteRoot, ref) : path.join(path.dirname(file), ref);
      assert.ok(existsSync(target), `${name(file)} points to a missing file: ${ref}`);
    }
  }
});

test('private notes and tests are never published by GitHub Pages', () => {
  const config = readFileSync(path.join(siteRoot, '_config.yml'), 'utf8');
  for (const entry of ['README.md', '"**/README.md"', 'tests']) assert.ok(config.includes(entry), entry);
  assert.match(readFileSync(path.join(siteRoot, '.well-known', 'security.txt'), 'utf8'), /^Contact: mailto:/m);
});

test('installers stay placeholders until real HTTPS links are filled in', () => {
  const toasts = [];
  const assigned = [];
  const context = {
    navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', platform: 'Win32' },
    document: { addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null },
    location: { href: 'https://example.test/download.html', assign: (url) => assigned.push(String(url)) },
    URL
  };
  context.window = context;
  context.PX_UI = { toast: (text) => toasts.push(text) };
  vm.createContext(context);
  vm.runInContext(source('download'), context);
  const api = context.PX_DOWNLOAD;
  assert.ok(api, 'download.js exposes PX_DOWNLOAD');
  assert.equal(api.detect(), 'windows');
  api.start('windows');
  assert.equal(assigned.length, 0);
  assert.equal(toasts.length, 1);
});

test('provider sign-in only leaves for the providers themselves', () => {
  const code = source('oauth');
  for (const host of ['accounts.google.com', 'login.microsoftonline.com', 'github.com', 'www.facebook.com']) assert.ok(code.includes(`'${host}'`), host);
  assert.match(code, /isProviderUrl\(provider, result\.data\.url\)/);
});

test('after signing in, visitors only return to known pages', () => {
  assert.match(source('auth'), /\['pricing\.html', 'download\.html'\]\.includes/);
});
