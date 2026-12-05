(function () {
  // One header and footer for every page, so links and sign-in state stay consistent.
  const app = window.APP_CONTEXT || {
    id: 'physicx', name: 'PhysicX', base: '', brandHtml: 'Physic<b>X</b>',
    logoPath: '/assets/icon/logo.png', route: (page) => `/${String(page || '').replace(/^\/+/, '')}`
  };
  const route = app.route;
  const TOKEN_KEY = `${app.id}_jwt`;
  const EMAIL_KEY = `${app.id}_user_email`;
  const community = {
    rudrax: 'https://kesab333.github.io/RudraX_Official/',
    community: 'https://kesab333.github.io/RudraX_community/',
    feedback: 'https://kesab333.github.io/Feedback_form-for-RudraX/'
  };

  const links = {
    home: route('index.html'),
    features: route('index.html#features'),
    download: route('index.html#download'),
    gallery: route('gallery/gallery.html'),
    pricing: route('pricing.html'),
    docs: route('docs/documentation.html'),
    about: route('about/about.html'),
    contact: route('contacts/contact.html'),
    login: route('login.html'),
    register: route('register.html'),
    dashboard: route('dashboard.html')
  };
  const primary = [
    ['Features', links.features],
    ['Gallery', links.gallery],
    ['Pricing', links.pricing],
    ['Docs', links.docs],
    ['Contact', links.contact]
  ];

  const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const session = () => ({
    token: sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || '',
    email: sessionStorage.getItem(EMAIL_KEY) || localStorage.getItem(EMAIL_KEY) || ''
  });

  function signOut() {
    [localStorage, sessionStorage].forEach((storage) => {
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(EMAIL_KEY);
      storage.removeItem(`${app.id}_token_expires_at`);
    });
    window.location.href = links.login;
  }

  function currentPath() {
    return String(window.location.pathname || '').replace(/\/+$/, '').toLowerCase() || '/';
  }

  function buildHeader() {
    document.querySelectorAll('nav.site-nav, header.site-header').forEach((node) => node.remove());
    const { token, email } = session();
    const initials = (email.split('@')[0] || app.name).slice(0, 2).toUpperCase();
    const navItems = primary.map(([label, href]) => {
      const active = href.split('#')[0].toLowerCase() === currentPath() && !href.includes('#');
      return `<li><a href="${href}"${active ? ' class="active" aria-current="page"' : ''}>${label}</a></li>`;
    }).join('');

    const actions = token
      ? `<div class="account-menu">
           <button class="avatar-btn" type="button" aria-haspopup="menu" aria-expanded="false" data-account-toggle>
             <span class="avatar">${escapeHtml(initials)}</span><span class="btn-label">Account</span>
           </button>
           <div class="dropdown" role="menu" data-account-menu>
             <div class="dropdown__email">${escapeHtml(email || 'Signed in')}</div>
             <a role="menuitem" href="${links.dashboard}">Dashboard</a>
             <a role="menuitem" href="${links.dashboard}#security">Security</a>
             <a role="menuitem" href="${links.dashboard}#billing">Billing</a>
             <button role="menuitem" type="button" data-sign-out>Sign out</button>
           </div>
         </div>`
      : `<a class="btn btn-ghost hide-mobile" href="${links.login}">Sign in</a>
         <a class="btn btn-primary hide-mobile" href="${links.register}">Start free trial</a>`;

    const mobile = token
      ? `<a href="${links.dashboard}">Dashboard</a><button class="btn btn-secondary" type="button" data-sign-out>Sign out</button>`
      : `<a href="${links.login}">Sign in</a><a class="btn btn-primary" href="${links.register}">Start free trial</a>`;

    const header = document.createElement('header');
    header.className = 'site-header';
    header.innerHTML = `
      <div class="container site-header__inner">
        <a class="brand" href="${links.home}" aria-label="${app.name} home">
          <img src="${app.logoPath}" alt="" width="30" height="30"><span>${app.brandHtml}</span>
        </a>
        <nav aria-label="Main"><ul class="nav">${navItems}</ul></nav>
        <div class="header-actions">
          ${actions}
          <button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mobile-menu"><span></span></button>
        </div>
      </div>
      <div class="mobile-menu" id="mobile-menu">
        ${primary.map(([label, href]) => `<a href="${href}">${label}</a>`).join('')}
        ${mobile}
      </div>`;
    document.body.prepend(header);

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

    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 4);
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
            <a class="brand" href="${links.home}"><img src="${app.logoPath}" alt="" width="28" height="28"><span>${app.brandHtml}</span></a>
            <p>Interactive physics simulations for Windows.</p>
          </div>
          <div class="footer-col"><h5>Product</h5><ul>
            <li><a href="${links.features}">Features</a></li>
            <li><a href="${links.gallery}">Gallery</a></li>
            <li><a href="${links.pricing}">Pricing</a></li>
            <li><a href="${links.download}">Download</a></li>
          </ul></div>
          <div class="footer-col"><h5>Help</h5><ul>
            <li><a href="${links.docs}">Documentation</a></li>
            <li><a href="${links.contact}">Contact</a></li>
            <li><a href="${links.about}">About</a></li>
          </ul></div>
          <div class="footer-col"><h5>Account</h5><ul>
            ${token
              ? `<li><a href="${links.dashboard}">Dashboard</a></li><li><a href="${links.dashboard}#security">Security</a></li>`
              : `<li><a href="${links.login}">Sign in</a></li><li><a href="${links.register}">Create account</a></li>`}
            <li><a href="${community.community}" target="_blank" rel="noopener">Community</a></li>
            <li><a href="${community.feedback}" target="_blank" rel="noopener">Feedback</a></li>
          </ul></div>
        </div>
        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} ${app.name}. Part of <a href="${community.rudrax}" target="_blank" rel="noopener">RudraX</a>.</span>
          <span>Made in India</span>
        </div>
      </div>`;
    document.body.appendChild(footer);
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
    }, { threshold: 0.1 });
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

  document.addEventListener('DOMContentLoaded', () => {
    rewriteRootLinks();
    buildHeader();
    buildFooter();
    bindReveal();
    bindPasswordToggles();
  });

  window.PHYSICX_SITE = { signOut, links };
})();
