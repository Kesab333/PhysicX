/* Motion for the marketing pages. Every effect stops when off screen or when the visitor asks for less motion. */
(function () {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onVisible = (el, fn, threshold = 0.3) => {
    if (!('IntersectionObserver' in window)) return fn();
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { fn(); io.disconnect(); } }), { threshold });
    io.observe(el);
  };

  /* ── Hero: a small solar system that obeys Kepler, and stars that lean toward the pointer ─ */
  function heroCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, running = true, t = 0;
    const mouse = { x: -9999, y: -9999 };
    const stars = [];
    const planets = [
      { r: 0.11, size: 3.2, color: '#a5b4fc' },
      { r: 0.17, size: 4.4, color: '#67e8f9' },
      { r: 0.25, size: 5.6, color: '#f0abfc' },
      { r: 0.35, size: 4.0, color: '#fcd34d' },
      { r: 0.46, size: 7.2, color: '#93c5fd', ring: true }
    ].map((p, i) => ({ ...p, phase: i * 1.7 }));
    const comet = { a: 0.42, e: 0.72, phase: 0 };

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars.length = 0;
      const n = Math.round(Math.min(260, (w * h) / 5200));
      for (let i = 0; i < n; i++) stars.push({ x: Math.random() * w, y: Math.random() * h, z: Math.random(), vx: 0, vy: 0, ox: 0, oy: 0 });
      stars.forEach((s) => { s.ox = s.x; s.oy = s.y; });
    }

    function frame() {
      if (!running) return;
      t += 1 / 60;
      ctx.clearRect(0, 0, w, h);
      // Stars: spring back home, pulled gently toward the pointer.
      for (const s of stars) {
        const dx = mouse.x - s.x, dy = mouse.y - s.y, d2 = dx * dx + dy * dy;
        if (d2 < 32000) { const f = 120 / (d2 + 900); s.vx += dx * f * 0.02; s.vy += dy * f * 0.02; }
        s.vx += (s.ox - s.x) * 0.012; s.vy += (s.oy - s.y) * 0.012;
        s.vx *= 0.9; s.vy *= 0.9; s.x += s.vx; s.y += s.vy;
        const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.6 + s.z) + s.ox));
        ctx.fillStyle = `rgba(226, 232, 255, ${0.25 + 0.6 * s.z * twinkle})`;
        ctx.fillRect(s.x, s.y, 1 + s.z * 1.4, 1 + s.z * 1.4);
      }
      // The system sits to the right on wide screens, behind the headline on narrow ones.
      const cx = w > 900 ? w * 0.74 : w * 0.5, cy = w > 900 ? h * 0.52 : h * 0.62;
      const scale = Math.min(w, h) * (w > 900 ? 1.05 : 0.95);
      const sun = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.09);
      sun.addColorStop(0, 'rgba(255, 244, 214, 1)'); sun.addColorStop(0.35, 'rgba(253, 186, 116, .9)'); sun.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(cx, cy, scale * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 1;
      for (const p of planets) {
        const R = p.r * scale;
        ctx.strokeStyle = 'rgba(165, 180, 252, .13)';
        ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.42, -0.25, 0, Math.PI * 2); ctx.stroke();
        // Kepler's third law: angular speed falls as r^-1.5.
        const a = p.phase + t * 0.55 * Math.pow(p.r / 0.11, -1.5);
        const x0 = Math.cos(a) * R, y0 = Math.sin(a) * R * 0.42;
        const x = cx + x0 * Math.cos(-0.25) - y0 * Math.sin(-0.25), y = cy + x0 * Math.sin(-0.25) + y0 * Math.cos(-0.25);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, p.size * 3.2);
        glow.addColorStop(0, p.color); glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, p.size * 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(x, y, p.size, 0, Math.PI * 2); ctx.fill();
        if (p.ring) { ctx.strokeStyle = 'rgba(191, 219, 254, .7)'; ctx.beginPath(); ctx.ellipse(x, y, p.size * 2, p.size * 0.7, 0.4, 0, Math.PI * 2); ctx.stroke(); }
      }
      // A comet on an eccentric orbit: fast near the Sun, slow far away (equal areas in equal times).
      const n = 0.35;
      let M = comet.phase + t * n, E = M;
      for (let k = 0; k < 6; k++) E = M + comet.e * Math.sin(E);
      const A = comet.a * scale, B = A * Math.sqrt(1 - comet.e * comet.e);
      const kx = cx + A * (Math.cos(E) - comet.e), ky = cy - B * Math.sin(E) * 0.55;
      const tail = Math.atan2(ky - cy, kx - cx);
      const grad = ctx.createLinearGradient(kx, ky, kx + Math.cos(tail) * 70, ky + Math.sin(tail) * 70);
      grad.addColorStop(0, 'rgba(186, 230, 253, .8)'); grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.cos(tail) * 70, ky + Math.sin(tail) * 70); ctx.stroke();
      ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(kx, ky, 2.4, 0, Math.PI * 2); ctx.fill();
      if (!reduce) requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    const host = canvas.parentElement;
    host.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting && !document.hidden; if (running && !was) frame(); }).observe(canvas);
    }
    document.addEventListener('visibilitychange', () => { const was = running; running = !document.hidden; if (running && !was) frame(); });
    frame();
  }

  /* ── Numbers that count up when they appear ─ */
  function counter(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const fmt = (v) => Math.round(v).toLocaleString('en-IN') + suffix;
    if (reduce || !Number.isFinite(target)) { el.textContent = fmt(target); return; }
    onVisible(el, () => {
      const start = performance.now(), dur = 1600;
      const step = (now) => { const p = Math.min(1, (now - start) / dur); el.textContent = fmt(target * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  /* ── Cards that lean toward the pointer ─ */
  function tilt(el) {
    if (reduce || window.matchMedia('(hover: none)').matches) return;
    const max = Number(el.dataset.tilt) || 6;
    el.classList.add('tilt');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(1000px) rotateY(${x * max}deg) rotateX(${-y * max}deg)`;
      el.style.setProperty('--mx', `${(x + 0.5) * 100}%`); el.style.setProperty('--my', `${(y + 0.5) * 100}%`);
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }

  /* ── Spotlight that follows the pointer across a card ─ */
  function spotlight(el) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }

  /* ── A headline word that changes ─ */
  function rotate(el) {
    const words = String(el.dataset.rotate || '').split('|').filter(Boolean);
    if (words.length < 2 || reduce) return;
    let i = 0;
    window.setInterval(() => {
      if (document.hidden) return;
      el.classList.add('out');
      window.setTimeout(() => { i = (i + 1) % words.length; el.textContent = words[i]; el.classList.remove('out'); }, 380);
    }, 2600);
  }

  /* ── Tabs that play on their own until the visitor picks one ─ */
  function tabs(root) {
    const buttons = [...root.querySelectorAll('[data-tab]')];
    const panels = [...root.querySelectorAll('[data-panel]')];
    const auto = root.dataset.tabs === 'auto' && !reduce;
    let current = 0, timer = null;
    const show = (i, user) => {
      current = i;
      buttons.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; b.classList.toggle('playing', auto && !user && k === i); });
      panels.forEach((p, k) => { p.hidden = k !== i; if (k === i) { p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); } });
      if (user && timer) { window.clearInterval(timer); timer = null; buttons.forEach((b) => b.classList.remove('playing')); }
    };
    buttons.forEach((b, i) => {
      b.addEventListener('click', () => show(i, true));
      b.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show((current + 1) % buttons.length, true); buttons[current].focus(); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show((current - 1 + buttons.length) % buttons.length, true); buttons[current].focus(); }
      });
    });
    show(0, false);
    if (auto) onVisible(root, () => { timer = window.setInterval(() => { if (!document.hidden) show((current + 1) % buttons.length, false); }, 6000); }, 0.2);
  }

  /* ── Drag to compare the light and dark themes ─ */
  function compare(root) {
    const range = root.querySelector('input[type="range"]');
    const set = (v) => root.style.setProperty('--split', `${v}%`);
    range.addEventListener('input', () => set(range.value));
    set(range.value);
    if (!reduce) onVisible(root, () => {
      let v = 50, dir = 1, n = 0;
      const sweep = () => { v += dir * 1.2; if (v > 78 || v < 22) { dir *= -1; n++; } range.value = String(v); set(v); if (n < 2 || Math.abs(v - 50) > 1.2) requestAnimationFrame(sweep); };
      requestAnimationFrame(sweep);
    });
  }

  /* ── Pictures that open large ─ */
  function lightboxes() {
    const groups = {};
    document.querySelectorAll('[data-lightbox]').forEach((el) => { (groups[el.dataset.lightbox] = groups[el.dataset.lightbox] || []).push(el); });
    Object.values(groups).forEach((els) => {
      els.forEach((el) => {
        el.addEventListener('click', (e) => {
          e.preventDefault();
          const visible = els.filter((x) => x.offsetParent !== null);
          const items = visible.map((x) => ({ src: x.dataset.full, caption: x.dataset.caption }));
          window.PX_UI?.lightbox(items, Math.max(0, visible.indexOf(el)));
        });
      });
    });
  }

  /* ── Gentle depth on scroll ─ */
  function parallax() {
    const els = [...document.querySelectorAll('[data-parallax]')];
    if (!els.length || reduce) return;
    let ticking = false;
    const update = () => {
      els.forEach((el) => {
        const r = el.getBoundingClientRect();
        const off = (r.top + r.height / 2 - window.innerHeight / 2) * Number(el.dataset.parallax);
        el.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ── A hidden law for the curious (up up down down left right left right b a) ─ */
  function secret() {
    const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let i = 0;
    document.addEventListener('keydown', (e) => {
      i = e.key === code[i] ? i + 1 : (e.key === code[0] ? 1 : 0);
      if (i < code.length) return;
      i = 0;
      document.body.classList.add('zero-g');
      window.PX_UI?.toast('Gravity switched off', 'You found the hidden law of PhysicX. Everything floats for ten seconds.');
      window.setTimeout(() => document.body.classList.remove('zero-g'), 10000);
    });
  }

  /* ── Table of contents that follows the reader ─ */
  function toc(nav) {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const targets = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    if (!('IntersectionObserver' in window) || !targets.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`));
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    targets.forEach((t) => io.observe(t));
  }

  /* ── Filter buttons over a set of tiles ─ */
  function filters(bar) {
    const target = document.querySelector(bar.dataset.filter);
    if (!target) return;
    const count = document.querySelector('[data-filter-count]');
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-value]');
      if (!b) return;
      bar.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      let shown = 0;
      target.querySelectorAll('[data-tags]').forEach((tile) => {
        const on = b.dataset.value === 'all' || tile.dataset.tags.split(' ').includes(b.dataset.value);
        tile.classList.toggle('hide', !on);
        if (on) shown++;
      });
      if (count) count.textContent = String(shown);
    });
  }

  /* ── Connect demo: the student's pendulum replays the teacher's action ─ */
  function connectDemo(root) {
    const sides = [...root.querySelectorAll('canvas')].map((canvas) => {
      const ctx = canvas.getContext('2d');
      const s = { canvas, ctx, amp: 30, theta: 30 * Math.PI / 180, omega: 0, w: 0, h: 0 };
      const fit = () => { const r = canvas.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2); s.w = r.width; s.h = r.height; canvas.width = r.width * d; canvas.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
      fit(); window.addEventListener('resize', fit);
      return s;
    });
    const input = root.querySelector('[data-cd-in]'), out = root.querySelector('[data-cd-out]'), status = root.querySelector('[data-cd-status]');
    const release = (s, amp) => { s.amp = amp; s.theta = amp * Math.PI / 180; s.omega = 0; };
    let timer = null;
    input.addEventListener('input', () => {
      const amp = Number(input.value);
      out.textContent = `${amp}°`;
      release(sides[0], amp);
      status.textContent = 'Receiving…';
      window.clearTimeout(timer);
      // The step travels to the student, whose own PhysicX runs it.
      timer = window.setTimeout(() => { release(sides[1], amp); status.textContent = 'In step'; }, 260);
    });
    let last = performance.now(), visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(root);
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (visible) sides.forEach((s, i) => {
        for (let k = 0; k < 6; k++) { s.omega += -(9.81 / 1) * Math.sin(s.theta) * (dt / 6); s.theta += s.omega * (dt / 6); }
        const { ctx, w, h } = s, px = w / 2, py = 16, len = h * 0.72;
        ctx.fillStyle = '#0d0d12'; ctx.fillRect(0, 0, w, h);
        const bx = px + Math.sin(s.theta) * len, by = py + Math.cos(s.theta) * len;
        ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + len + 14); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = '#e4e4e7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke(); ctx.lineWidth = 1;
        ctx.fillStyle = i ? '#a78bfa' : '#60a5fa'; ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '600 11px Inter, sans-serif'; ctx.fillText(`start ${s.amp}°`, 10, h - 10);
      });
      if (!reduce) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // Also runs when the script is added after the page has loaded (the 404 page loads it that way).
  const whenReady = (run) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run());
  whenReady(() => {
    document.querySelectorAll('[data-connect-demo]').forEach(connectDemo);
    document.querySelectorAll('[data-toc]').forEach(toc);
    document.querySelectorAll('[data-filter]').forEach(filters);
    document.querySelectorAll('[data-hero-canvas]').forEach(heroCanvas);
    document.querySelectorAll('[data-count]').forEach(counter);
    document.querySelectorAll('[data-tilt]').forEach(tilt);
    document.querySelectorAll('.spotlight').forEach(spotlight);
    document.querySelectorAll('[data-rotate]').forEach(rotate);
    document.querySelectorAll('[data-tabs]').forEach(tabs);
    document.querySelectorAll('[data-compare]').forEach(compare);
    lightboxes();
    parallax();
    secret();
  });
})();
