(function () {
  // One header and footer for every page, so links, theme and sign-in state stay consistent.
  const app = window.APP_CONTEXT || {
    id: 'physicx', name: 'PhysicX', base: '', brandHtml: 'Physic<b>X</b>',
    logoPath: '/assets/icon/logo.png', route: (page) => `/${String(page || '').replace(/^\/+/, '')}`
  };
  const route = app.route;
  const TOKEN_KEY = `${app.id}_jwt`;
  const EMAIL_KEY = `${app.id}_user_email`;
  const THEME_KEY = 'physicx.site.theme';
  const EXPLORED_KEY = 'physicx.site.explored';
  const community = {
    rudrax: 'https://kesab333.github.io/RudraX_Official/',
    community: 'https://kesab333.github.io/RudraX_community/',
    feedback: 'https://kesab333.github.io/Feedback_form-for-RudraX/'
  };

  const links = {
    home: route('index.html'),
    features: route('features.html'),
    simulations: route('gallery/gallery.html'),
    gallery: route('gallery/gallery.html'),
    playground: route('playground.html'),
    classroom: route('classroom.html'),
    pricing: route('pricing.html'),
    download: route('download.html'),
    docs: route('docs/documentation.html'),
    about: route('about/about.html'),
    contact: route('contacts/contact.html'),
    login: route('login.html'),
    register: route('register.html'),
    dashboard: route('dashboard.html')
  };
  const primary = [
    ['Features', links.features],
    ['Simulations', links.simulations],
    ['Playground', links.playground, true],
    ['Classroom', links.classroom],
    ['Pricing', links.pricing],
    ['Download', links.download]
  ];
  // Pages a visitor can discover; the Explorer badge counts the ones they have opened.
  const explore = [
    ['home', 'Home', links.home],
    ['features', 'Every feature', links.features],
    ['simulations', 'Simulation gallery', links.simulations],
    ['playground', 'Physics playground', links.playground],
    ['classroom', 'Teachers & schools', links.classroom],
    ['pricing', 'Pricing', links.pricing],
    ['download', 'Download', links.download],
    ['docs', 'Guides', links.docs],
    ['about', 'Our story', links.about],
    ['contact', 'Contact', links.contact]
  ];

  const icons = {
    sun: '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
  };

  const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = (storage, key) => { try { return storage.getItem(key) || ''; } catch (_) { return ''; } };
  const session = () => ({
    token: read(sessionStorage, TOKEN_KEY) || read(localStorage, TOKEN_KEY),
    email: read(sessionStorage, EMAIL_KEY) || read(localStorage, EMAIL_KEY)
  });

  function signOut() {
    [localStorage, sessionStorage].forEach((storage) => {
      try {
        storage.removeItem(TOKEN_KEY);
        storage.removeItem(EMAIL_KEY);
        storage.removeItem(`${app.id}_token_expires_at`);
      } catch (_) { /* storage blocked */ }
    });
    window.location.href = links.login;
  }

  function currentPath() {
    return String(window.location.pathname || '').replace(/\/+$/, '').toLowerCase() || '/';
  }
  function isCurrent(href) {
    const path = currentPath();
    const target = href.split('#')[0].toLowerCase();
    if (target === path) return true;
    const root = (app.base || '').toLowerCase();
    return target.endsWith('/index.html') && target.slice(0, -'/index.html'.length) === path.replace(/\/$/, '') && (path === root || path === `${root}/` || path === '/');
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) { /* storage blocked */ }
    document.dispatchEvent(new CustomEvent('px:theme', { detail: theme }));
  }

  function buildHeader() {
    document.querySelectorAll('nav.site-nav, header.site-header, .scroll-progress, .skip-link').forEach((node) => node.remove());
    const { token, email } = session();
    const initials = (email.split('@')[0] || app.name).slice(0, 2).toUpperCase();
    const navItems = primary.map(([label, href, isNew]) => {
      const active = isCurrent(href);
      return `<li><a href="${href}"${active ? ' class="active" aria-current="page"' : ''}>${label}${isNew ? '<span class="nav-new">NEW</span>' : ''}</a></li>`;
    }).join('');

    const actions = token
      ? `<div class="account-menu">
           <button class="avatar-btn" type="button" aria-haspopup="menu" aria-expanded="false" data-account-toggle>
             <span class="avatar">${escapeHtml(initials)}</span><span class="btn-label">Account</span>
           </button>
           <div class="dropdown" role="menu" data-account-menu>
             <div class="dropdown__email">${escapeHtml(email || 'Signed in')}</div>
             <a role="menuitem" href="${links.dashboard}">Dashboard</a>
             <a role="menuitem" href="${links.dashboard}#devices">Devices</a>
             <a role="menuitem" href="${links.dashboard}#security">Security</a>
             <a role="menuitem" href="${links.dashboard}#billing">Billing</a>
             <button role="menuitem" type="button" data-sign-out>Sign out</button>
           </div>
         </div>`
      : `<a class="btn btn-ghost hide-mobile" href="${links.login}">Sign in</a>
         <a class="btn btn-gradient hide-mobile" href="${links.register}">Start free</a>`;

    const mobile = token
      ? `<a href="${links.dashboard}">Dashboard</a><button class="btn btn-secondary" type="button" data-sign-out>Sign out</button>`
      : `<a href="${links.login}">Sign in</a><a class="btn btn-gradient" href="${links.register}">Start free for 7 days</a>`;

    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');

    const header = document.createElement('header');
    header.className = 'site-header';
    header.innerHTML = `
      <div class="container site-header__inner">
        <a class="brand" href="${links.home}" aria-label="${app.name} home">
          <img src="${app.logoPath}" alt="" width="32" height="32"><span>${app.brandHtml}</span>
        </a>
        <nav aria-label="Main"><ul class="nav">${navItems}</ul></nav>
        <div class="header-actions">
          <button class="icon-btn theme-toggle" type="button" aria-label="Switch between light and dark" title="Light / dark">${icons.sun}${icons.moon}</button>
          ${actions}
          <button class="icon-btn menu-btn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mobile-menu"><span></span></button>
        </div>
      </div>
      <div class="mobile-menu" id="mobile-menu">
        ${primary.map(([label, href]) => `<a href="${href}">${label}</a>`).join('')}
        <a href="${links.docs}">Guides</a><a href="${links.about}">About</a><a href="${links.contact}">Contact</a>
        ${mobile}
      </div>`;
    const skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#main';
    skip.textContent = 'Skip to content';
    const main = document.querySelector('main');
    if (main && !main.id) main.id = 'main';
    document.body.prepend(header);
    document.body.prepend(progress);
    document.body.prepend(skip);

    header.querySelector('.theme-toggle').addEventListener('click', () => {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    const menuButton = header.querySelector('.menu-btn');
    const mobileMenu = header.querySelector('.mobile-menu');
    menuButton.addEventListener('click', () => {
      const open = mobileMenu.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(open));
    });
    mobileMenu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
    }));

    const toggle = header.querySelector('[data-account-toggle]');
    const menu = header.querySelector('[data-account-menu]');
    if (toggle && menu) {
      toggle.addEventListener('click', (event) => {
        event.stopPropagation();
        const open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
      document.addEventListener('click', () => { menu.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); });
      document.addEventListener('keydown', (event) => { if (event.key === 'Escape') menu.classList.remove('open'); });
    }
    header.querySelectorAll('[data-sign-out]').forEach((button) => button.addEventListener('click', signOut));

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        header.classList.toggle('scrolled', window.scrollY > 4);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function buildFooter() {
    if (document.body.dataset.footer === 'none') return;
    document.querySelectorAll('footer.site-footer').forEach((node) => node.remove());
    const { token } = session();
    const footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div class="footer-about">
            <a class="brand" href="${links.home}"><img src="${app.logoPath}" alt="" width="30" height="30"><span>${app.brandHtml}</span></a>
            <p>The interactive science laboratory and connected classroom: 386 simulations, a smart board, live classes, exams and an AI tutor that speaks your language.</p>
            <div class="footer-platforms"><span class="badge">Windows</span><span class="badge">macOS</span><span class="badge">Linux</span><span class="badge">Web</span></div>
          </div>
          <div class="footer-col"><h5>Product</h5><ul>
            <li><a href="${links.features}">Features</a></li>
            <li><a href="${links.simulations}">Simulations</a></li>
            <li><a href="${links.playground}">Playground</a></li>
            <li><a href="${links.pricing}">Pricing</a></li>
            <li><a href="${links.download}">Download</a></li>
          </ul></div>
          <div class="footer-col"><h5>For you</h5><ul>
            <li><a href="${links.features}#lab">Students</a></li>
            <li><a href="${links.classroom}">Teachers</a></li>
            <li><a href="${links.classroom}#schools">Schools &amp; coaching</a></li>
            <li><a href="${links.features}#languages">23 languages</a></li>
          </ul></div>
          <div class="footer-col"><h5>Help</h5><ul>
            <li><a href="${links.docs}">Guides</a></li>
            <li><a href="${links.contact}">Contact</a></li>
            <li><a href="${links.about}">About</a></li>
            <li><a href="${links.pricing}#faq">Questions</a></li>
          </ul></div>
          <div class="footer-col"><h5>Account</h5><ul>
            ${token
              ? `<li><a href="${links.dashboard}">Dashboard</a></li><li><a href="${links.dashboard}#devices">Devices</a></li>`
              : `<li><a href="${links.login}">Sign in</a></li><li><a href="${links.register}">Create account</a></li>`}
            <li><a href="${community.community}" target="_blank" rel="noopener noreferrer">Community</a></li>
            <li><a href="${community.feedback}" target="_blank" rel="noopener noreferrer">Feedback</a></li>
          </ul></div>
        </div>
        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} ${app.name}. Part of <a href="${community.rudrax}" target="_blank" rel="noopener noreferrer">RudraX</a>.</span>
          <span>Made in India, for every learner</span>
        </div>
      </div>`;
    document.body.appendChild(footer);
  }

  /* ── Small shared UI: toast and lightbox ─────────── */
  function toast(title, text, ms = 4200) {
    let host = document.querySelector('.toast-host');
    if (!host) { host = document.createElement('div'); host.className = 'toast-host'; host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    const node = document.createElement('div');
    node.className = 'toast';
    const strong = document.createElement('strong');
    strong.textContent = title;
    node.appendChild(strong);
    if (text) node.appendChild(document.createTextNode(text));
    host.appendChild(node);
    window.setTimeout(() => { node.classList.add('out'); window.setTimeout(() => node.remove(), 320); }, ms);
  }

  function lightbox(items, start = 0) {
    if (!items.length) return;
    let index = start;
    const last = document.activeElement;
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure><button class="lb-close" type="button" aria-label="Close">&times;</button><button class="lb-prev" type="button" aria-label="Previous">&#8249;</button><button class="lb-next" type="button" aria-label="Next">&#8250;</button>';
    const img = box.querySelector('img');
    const caption = box.querySelector('figcaption');
    const show = () => { const item = items[index]; img.src = item.src; img.alt = item.caption || ''; caption.textContent = item.caption || ''; };
    const onKey = (event) => { if (event.key === 'Escape') close(); if (event.key === 'ArrowRight') step(1); if (event.key === 'ArrowLeft') step(-1); };
    const close = () => { box.remove(); document.removeEventListener('keydown', onKey); if (last && last.focus) last.focus(); };
    const step = (d) => { index = (index + d + items.length) % items.length; show(); };
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', () => step(-1));
    box.querySelector('.lb-next').addEventListener('click', () => step(1));
    box.addEventListener('click', (event) => { if (event.target === box) close(); });
    document.addEventListener('keydown', onKey);
    if (items.length < 2) box.querySelectorAll('.lb-prev, .lb-next').forEach((b) => b.remove());
    show();
    document.body.appendChild(box);
    box.querySelector('.lb-close').focus();
  }

  /* ── Explorer: how much of the site a visitor has found ─ */
  function buildExplorer() {
    if (document.body.dataset.explorer === 'none') return;
    let found = [];
    try { found = JSON.parse(localStorage.getItem(EXPLORED_KEY) || '[]'); } catch (_) { found = []; }
    if (!Array.isArray(found)) found = [];
    found = found.filter((id) => explore.some(([known]) => known === id));
    const here = explore.find(([, , href]) => isCurrent(href));
    const isNew = Boolean(here) && !found.includes(here[0]);
    if (isNew) {
      found.push(here[0]);
      try { localStorage.setItem(EXPLORED_KEY, JSON.stringify(found)); } catch (_) { /* storage blocked */ }
    }
    const count = found.length;
    const pct = Math.round((count / explore.length) * 100);
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'explorer';
    pill.setAttribute('aria-label', `Explorer: ${count} of ${explore.length} pages discovered`);
    pill.innerHTML = `<span class="explorer__ring"><span>${count}</span></span><span class="explorer__text"><strong>${count === explore.length ? 'Explorer complete' : 'Explorer'}</strong> · ${count}/${explore.length} found</span>`;
    pill.querySelector('.explorer__ring').style.setProperty('--p', String(pct));
    document.body.appendChild(pill);
    let panel = null;
    pill.addEventListener('click', (event) => {
      event.stopPropagation();
      if (panel) { panel.remove(); panel = null; return; }
      panel = document.createElement('div');
      panel.className = 'explorer-panel';
      const next = explore.find(([id]) => !found.includes(id));
      panel.innerHTML = `<h4>${next ? 'Discover PhysicX' : 'You have seen it all'}</h4>
        <p>${next ? `${explore.length - count} more to find. Next stop: ${escapeHtml(next[1])}.` : 'Every corner of the site, explored. Ready to try the real thing?'}</p>
        <ul>${explore.map(([id, label, href]) => `<li class="${found.includes(id) ? 'found' : ''}"><a href="${href}">${escapeHtml(label)}</a></li>`).join('')}</ul>`;
      panel.addEventListener('click', (e) => e.stopPropagation());
      document.body.appendChild(panel);
    });
    document.addEventListener('click', () => { if (panel) { panel.remove(); panel = null; } });
    if (isNew && count > 1) {
      window.setTimeout(() => {
        pill.classList.add('bump');
        if (count === explore.length) toast('Explorer complete', 'You have discovered every page of PhysicX.');
        else if (count === 3 || count === 6) toast(`${count} of ${explore.length} discovered`, 'Open the Explorer to see what is left.');
      }, 900);
    }
  }

  function bindReveal() {
    const nodes = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((el) => el.classList.add('visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    nodes.forEach((el) => observer.observe(el));
  }

  function bindPasswordToggles() {
    document.querySelectorAll('input[type="password"][data-toggle]').forEach((input) => {
      if (input.parentElement.classList.contains('password-wrap')) return;
      const wrap = document.createElement('div');
      wrap.className = 'password-wrap';
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'password-toggle';
      button.textContent = 'Show';
      button.setAttribute('aria-label', 'Show password');
      button.addEventListener('click', () => {
        const hidden = input.type === 'password';
        input.type = hidden ? 'text' : 'password';
        button.textContent = hidden ? 'Hide' : 'Show';
        button.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
      });
      wrap.appendChild(button);
    });
  }

  function rewriteRootLinks() {
    // Pages write links from the site root (/pricing.html); add the GitHub Pages prefix when needed.
    if (!app.base) return;
    document.querySelectorAll('a[href^="/"]').forEach((anchor) => {
      const href = anchor.getAttribute('href');
      if (!href.startsWith('//') && !href.startsWith(`${app.base}/`)) anchor.setAttribute('href', `${app.base}${href}`);
    });
  }

  function hardenLinks() {
    // Links that open another site never get a handle on this page.
    document.querySelectorAll('a[target="_blank"]').forEach((a) => a.setAttribute('rel', 'noopener noreferrer'));
  }

  // Also runs when the script is added after the page has loaded (the 404 page loads it that way).
  const whenReady = (run) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run());
  whenReady(() => {
    rewriteRootLinks();
    buildHeader();
    buildFooter();
    buildExplorer();
    bindReveal();
    bindPasswordToggles();
    hardenLinks();
  });

  window.PX_UI = { toast, lightbox, setTheme };
  window.PHYSICX_SITE = { signOut, links };
})();
