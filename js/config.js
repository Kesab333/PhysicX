(function () {
  // Public overrides may be defined before this script; keep secrets on the server.
  const settings = window.PHYSICX_CONFIG || {};
  // GitHub Pages hosts only static files, so the API lives on the PhysicX server.
  const staticHost = /\.github\.io$/i.test(window.location.hostname);
  const server = String(settings.SERVER_URL || 'https://physicx-api.onrender.com').replace(/\/+$/, '');
  // A GitHub project site is served under /<repository>/, so every page link needs that prefix.
  const firstSegment = String(window.location.pathname || '/').split('/')[1] || '';
  const detectedBase = staticHost && firstSegment && !firstSegment.includes('.') ? `/${firstSegment}` : '';
  const base = String(settings.WEBSITE_BASE ?? detectedBase).replace(/\/+$/, '');
  const route = (path) => `${base}/${String(path || '').replace(/^\/+/, '')}`;
  const appContext = Object.freeze({
    id: 'physicx', name: 'PhysicX', science: 'Physics', base,
    accent: '#2563eb', brandHtml: 'Physic<b>X</b>', initials: 'PX',
    relativeRoot: `${base}/`, logoPath: route('assets/icon/logo.png'), route,
    asset: route
  });
  window.APP_CONTEXT = appContext;
  window.CONFIG = Object.freeze({
    API_URL: String(settings.API_URL || (staticHost ? `${server}/api` : '/api')).replace(/\/+$/, ''),
    APP_NAME: appContext.name, APP_BASE: base, STORAGE_PREFIX: appContext.id,
    SUPPORT_EMAIL: settings.SUPPORT_EMAIL || 'physicx.support@gmail.com',
    OTP_EXPIRY_MINUTES: 10, BRAND_COLOR: appContext.accent
  });
  window.AppRoute = route;
  window.PhysicXRoute = route;
})();
