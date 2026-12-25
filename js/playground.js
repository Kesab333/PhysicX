/* Physics playground: small, honest simulations that run in the browser.
   Real formulas (projectile range, pendulum period, two-source interference, Snell's law, orbits under
   inverse-square gravity). The PhysicX app has 386 full simulations; these are tasters. */
(function () {
  const DONE_KEY = 'physicx.site.challenges';
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const deg = Math.PI / 180;
  const fmt = (v, digits = 1) => (Number.isFinite(v) ? v.toFixed(digits) : '–');
  const readDone = () => { try { const v = JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  function markDone(id, title) {
    const done = readDone();
    if (done.includes(id)) return false;
    done.push(id);
    try { localStorage.setItem(DONE_KEY, JSON.stringify(done)); } catch (_) { /* storage blocked */ }
    window.PX_UI?.toast('Challenge complete', `${title}. ${done.length} of ${Object.keys(SIMS).length} solved.`);
    document.dispatchEvent(new CustomEvent('px:challenge', { detail: { id, count: done.length } }));
    return true;
  }

  /* A canvas that keeps its size in CSS pixels, sharp on high-density screens. */
  function stage(canvas) {
    const ctx = canvas.getContext('2d');
    const s = { canvas, ctx, w: 0, h: 0 };
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      s.w = Math.max(1, r.width); s.h = Math.max(1, r.height);
      canvas.width = Math.round(s.w * dpr); canvas.height = Math.round(s.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(canvas); else window.addEventListener('resize', fit);
    return s;
  }
  const grid = (ctx, w, h, step) => {
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
  };
  const label = (ctx, text, x, y, color = 'rgba(255,255,255,.75)', align = 'left') => { ctx.fillStyle = color; ctx.font = '600 12px Inter, system-ui, sans-serif'; ctx.textAlign = align; ctx.fillText(text, x, y); };

  /* ── The simulations ─────────────────────────────── */
  const SIMS = {
    projectile: {
      title: 'Projectile motion', icon: '🎯',
      concept: 'A ball launched at an angle follows a parabola. Without air, the range is greatest at 45°, and two angles that add up to 90° land in the same place.',
      formula: 'R = v² sin 2θ / g',
      controls: [
        { id: 'angle', label: 'Launch angle', min: 5, max: 85, step: 1, value: 45, unit: '°' },
        { id: 'speed', label: 'Launch speed', min: 5, max: 30, step: 0.5, value: 18, unit: 'm/s' },
        { id: 'g', label: 'Gravity', min: 1.6, max: 25, step: 0.1, value: 9.8, unit: 'm/s²' }
      ],
      readouts: [['range', 'Range', 'm'], ['height', 'Highest point', 'm'], ['time', 'Time in air', 's'], ['hits', 'Targets hit', '']],
      challenge: { text: 'Hit three targets. Tip: drag from the launcher to aim.', check: (st) => st.hits >= 3 },
      action: 'Launch',
      init(st) { st.hits = 0; st.balls = []; st.target = 40; st.flash = 0; st.newTarget = () => { st.target = 14 + Math.random() * 62; }; st.newTarget(); },
      values(st, v) {
        const g = v.g || 9.8, s = Math.sin(v.angle * deg);
        return { range: v.speed * v.speed * Math.sin(2 * v.angle * deg) / g, height: (v.speed * s) ** 2 / (2 * g), time: 2 * v.speed * s / g, hits: st.hits };
      },
      act(st, v) { st.balls.push({ t: 0, vx: v.speed * Math.cos(v.angle * deg), vy: v.speed * Math.sin(v.angle * deg), g: v.g || 9.8, trail: [], done: false }); },
      drag(st, v, p, phase) {
        // Drag back from the launcher like a slingshot: direction sets the angle, length the speed.
        if (phase === 'end') { this.act(st, v); return null; }
        const dx = st.ox - p.x, dy = p.y - st.oy;
        const angle = Math.max(5, Math.min(85, Math.atan2(dy, dx) / deg));
        const speed = Math.max(5, Math.min(30, Math.hypot(dx, dy) / 6));
        return { angle: Math.round(angle), speed: Math.round(speed * 2) / 2 };
      },
      step(st, v, dt) {
        for (const b of st.balls) {
          if (b.done) continue;
          b.t += dt * 1.6;
          const x = b.vx * b.t, y = b.vy * b.t - 0.5 * b.g * b.t * b.t;
          if (y < 0 && b.t > 0.05) {
            b.done = true;
            const land = b.vx * (2 * b.vy / b.g);
            b.trail.push([land, 0]);
            if (Math.abs(land - st.target) <= 2.6) { st.hits++; st.flash = 1; window.setTimeout(() => st.newTarget(), 700); }
          } else b.trail.push([x, y]);
        }
        st.balls = st.balls.filter((b) => !b.done || b.trail.length && st.balls.indexOf(b) >= st.balls.length - 4);
        st.flash = Math.max(0, st.flash - dt * 1.5);
      },
      draw(st, v, { ctx, w, h }) {
        ctx.fillStyle = '#0d0d12'; ctx.fillRect(0, 0, w, h); grid(ctx, w, h, 40);
        const ground = h - 40, scale = (w - 60) / 92;
        st.ox = 30; st.oy = ground;
        const X = (m) => 30 + m * scale, Y = (m) => ground - m * scale;
        ctx.fillStyle = '#16351f'; ctx.fillRect(0, ground, w, h - ground);
        ctx.strokeStyle = 'rgba(134,239,172,.5)'; ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(w, ground); ctx.stroke();
        for (let m = 0; m <= 90; m += 10) { label(ctx, `${m}`, X(m), ground + 18, 'rgba(255,255,255,.4)', 'center'); }
        // Predicted path, faint.
        const g = v.g || 9.8, vx = v.speed * Math.cos(v.angle * deg), vy = v.speed * Math.sin(v.angle * deg), T = 2 * vy / g;
        ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(165,180,252,.35)'; ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const t = (T * i) / 40; const x = X(vx * t), y = Y(vy * t - 0.5 * g * t * t); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke(); ctx.setLineDash([]);
        // Target.
        const tx = X(st.target);
        ctx.fillStyle = st.flash > 0 ? `rgba(74,222,128,${0.4 + st.flash * 0.6})` : 'rgba(244,114,182,.9)';
        ctx.fillRect(tx - 2.6 * scale, ground - 6, 5.2 * scale, 6);
        ctx.fillStyle = '#f9a8d4'; ctx.beginPath(); ctx.moveTo(tx, ground - 6); ctx.lineTo(tx, ground - 46); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tx, ground - 46); ctx.lineTo(tx + 18, ground - 40); ctx.lineTo(tx, ground - 34); ctx.fill();
        // Cannon.
        ctx.save(); ctx.translate(X(0), ground); ctx.rotate(-v.angle * deg);
        ctx.fillStyle = '#a5b4fc'; ctx.fillRect(0, -6, 34, 12); ctx.restore();
        ctx.fillStyle = '#6366f1'; ctx.beginPath(); ctx.arc(X(0), ground, 12, Math.PI, 0); ctx.fill();
        // Balls and their trails.
        for (const b of st.balls) {
          ctx.strokeStyle = 'rgba(253,224,71,.8)'; ctx.lineWidth = 2; ctx.beginPath();
          b.trail.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.stroke(); ctx.lineWidth = 1;
          const last = b.trail[b.trail.length - 1];
          if (last && !b.done) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(X(last[0]), Y(last[1]), 6, 0, Math.PI * 2); ctx.fill(); }
        }
        if (st.flash > 0.5) label(ctx, 'HIT!', tx, ground - 60, '#86efac', 'center');
      }
    },

    pendulum: {
      title: 'Simple pendulum', icon: '⏱️',
      concept: 'The time for one swing depends on the length and on gravity, not on the mass. Small swings all take the same time; very big ones take a little longer.',
      formula: 'T = 2π √(L / g)',
      controls: [
        { id: 'length', label: 'Length', min: 0.2, max: 3, step: 0.01, value: 1.5, unit: 'm' },
        { id: 'amp', label: 'Starting angle', min: 2, max: 80, step: 1, value: 20, unit: '°' },
        { id: 'world', label: 'Where', type: 'select', options: [['9.81', 'Earth'], ['1.62', 'Moon'], ['3.71', 'Mars'], ['24.79', 'Jupiter']], value: '9.81' }
      ],
      readouts: [['period', 'Period', 's'], ['freq', 'Frequency', 'Hz'], ['speed', 'Top speed', 'm/s'], ['g', 'Gravity', 'm/s²']],
      challenge: { text: 'Build a “seconds pendulum”: a period of 2.00 s on Earth (±0.02 s).', check: (st, v, r) => v.world === '9.81' && Math.abs(r.period - 2) <= 0.02 },
      action: 'Release again',
      init(st, v) { st.theta = v.amp * deg; st.omega = 0; st.trace = []; st.key = ''; },
      values(st, v) {
        const g = Number(v.world), a = v.amp * deg;
        const period = 2 * Math.PI * Math.sqrt(v.length / g) * (1 + a * a / 16 + 11 * a ** 4 / 3072);
        return { period, freq: 1 / period, speed: Math.sqrt(2 * g * v.length * (1 - Math.cos(a))), g };
      },
      act(st, v) { st.theta = v.amp * deg; st.omega = 0; st.trace = []; },
      step(st, v, dt) {
        const key = `${v.length}|${v.amp}|${v.world}`;
        if (key !== st.key) { st.key = key; this.act(st, v); }
        const g = Number(v.world), L = v.length, n = 8, h = dt / n;
        const f = (th) => -(g / L) * Math.sin(th);
        for (let i = 0; i < n; i++) {
          // Fourth-order Runge–Kutta.
          const k1t = st.omega, k1o = f(st.theta);
          const k2t = st.omega + 0.5 * h * k1o, k2o = f(st.theta + 0.5 * h * k1t);
          const k3t = st.omega + 0.5 * h * k2o, k3o = f(st.theta + 0.5 * h * k2t);
          const k4t = st.omega + h * k3o, k4o = f(st.theta + h * k3t);
          st.theta += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
          st.omega += (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
        }
        st.trace.push(st.theta); if (st.trace.length > 400) st.trace.shift();
      },
      draw(st, v, { ctx, w, h }) {
        ctx.fillStyle = '#0d0d12'; ctx.fillRect(0, 0, w, h); grid(ctx, w, h, 40);
        const wide = w > 560, px = wide ? w * 0.32 : w / 2, py = 40;
        const scale = (h - 110) / 3.1, len = v.length * scale;
        const bx = px + Math.sin(st.theta) * len, by = py + Math.cos(st.theta) * len;
        ctx.fillStyle = '#3f3f46'; ctx.fillRect(px - 60, py - 8, 120, 8);
        ctx.setLineDash([3, 5]); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + len + 20); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(165,180,252,.25)'; ctx.beginPath(); ctx.arc(px, py, len, Math.PI / 2 - v.amp * deg, Math.PI / 2 + v.amp * deg); ctx.stroke();
        ctx.strokeStyle = '#e4e4e7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke(); ctx.lineWidth = 1;
        const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 30); glow.addColorStop(0, 'rgba(96,165,250,.6)'); glow.addColorStop(1, 'rgba(96,165,250,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(bx, by, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#60a5fa'; ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();
        if (wide) {
          // Angle against time.
          const gx = w * 0.6, gw = w * 0.36, gy = h / 2, gh = h * 0.3;
          ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.moveTo(gx, gy - gh); ctx.lineTo(gx, gy + gh); ctx.stroke();
          label(ctx, 'angle', gx + 4, gy - gh - 6); label(ctx, 'time →', gx + gw, gy + 16, 'rgba(255,255,255,.5)', 'right');
          ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 2; ctx.beginPath();
          st.trace.forEach((th, i) => { const x = gx + (i / 400) * gw, y = gy - (th / (80 * deg)) * gh; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
          ctx.stroke(); ctx.lineWidth = 1;
        }
      }
    },

    waves: {
      title: 'Wave interference', icon: '🌊',
      concept: 'Two sources make ripples that add up. Where crests meet crests the water rises high (bright bands); where crests meet troughs it stays still (dark bands).',
      formula: 'Δy = λD / d',
      controls: [
        { id: 'lambda', label: 'Wavelength λ', min: 0.6, max: 3, step: 0.05, value: 1.4, unit: 'cm' },
        { id: 'sep', label: 'Source spacing d', min: 2, max: 12, step: 0.1, value: 6, unit: 'cm' }
      ],
      readouts: [['spacing', 'Band spacing Δy', 'cm'], ['bands', 'Bright bands on screen', ''], ['D', 'Distance to screen D', 'cm'], ['ratio', 'λ / d', '']],
      challenge: { text: 'Space the bright bands 5.0 cm apart on the screen (±0.3 cm).', check: (st, v, r) => Math.abs(r.spacing - 5) <= 0.3 },
      action: 'Pause / play',
      init(st) { st.t = 0; st.paused = false; },
      values(st, v) {
        const D = 30, spacing = (v.lambda * D) / v.sep;
        const screen = 40; // cm of screen shown
        return { spacing, bands: 1 + 2 * Math.floor((screen / 2) / spacing), D, ratio: v.lambda / v.sep };
      },
      act(st) { st.paused = !st.paused; },
      step(st, v, dt) { if (!st.paused) st.t += dt; },
      draw(st, v, { ctx, w, h }) {
        if (!st.img || st.img.width !== Math.ceil(w / 4) || st.img.height !== Math.ceil(h / 4)) st.img = ctx.createImageData(Math.ceil(w / 4), Math.ceil(h / 4));
        const img = st.img, data = img.data, cols = img.width, rows = img.height;
        const cmPerPx = 30 / (w * 0.82); // 30 cm from sources to screen
        const sx = w * 0.06, k = (2 * Math.PI) / v.lambda, wt = st.t * 5;
        const s1 = h / 2 - (v.sep / 2) / cmPerPx, s2 = h / 2 + (v.sep / 2) / cmPerPx;
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const x = i * 4, y = j * 4;
            const r1 = Math.hypot(x - sx, y - s1) * cmPerPx, r2 = Math.hypot(x - sx, y - s2) * cmPerPx;
            const a = (Math.cos(k * r1 - wt) / Math.sqrt(1 + r1) + Math.cos(k * r2 - wt) / Math.sqrt(1 + r2)) * 1.6;
            const o = (j * cols + i) * 4, c = Math.max(-1, Math.min(1, a));
            data[o] = 20 + (c > 0 ? c * 120 : 0); data[o + 1] = 24 + (c > 0 ? c * 170 : 0) + (c < 0 ? -c * 10 : 0); data[o + 2] = 46 + (c > 0 ? c * 209 : -c * 60); data[o + 3] = 255;
          }
        }
        if (!st.buf) { st.buf = document.createElement('canvas'); }
        st.buf.width = cols; st.buf.height = rows; st.buf.getContext('2d').putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = true; ctx.drawImage(st.buf, 0, 0, w, h);
        // Screen with the time-averaged brightness.
        const scx = sx + 30 / cmPerPx;
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(scx, 0, w - scx, h);
        for (let y = 0; y < h; y += 2) {
          const yc = (y - h / 2) * cmPerPx, r1 = Math.hypot(30, yc - v.sep / 2), r2 = Math.hypot(30, yc + v.sep / 2);
          const I = Math.cos((Math.PI * (r1 - r2)) / v.lambda) ** 2;
          ctx.fillStyle = `rgba(253,224,71,${I})`; ctx.fillRect(scx + 4, y, 14, 2);
          ctx.fillStyle = 'rgba(253,224,71,.85)'; ctx.fillRect(scx + 22, y, I * (w - scx - 30), 1.4);
        }
        [s1, s2].forEach((y) => { ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(sx, y, 5, 0, Math.PI * 2); ctx.fill(); });
        label(ctx, 'screen', scx + 4, 16);
        if (st.paused) label(ctx, 'paused', 14, 20, '#fde047');
      }
    },

    refraction: {
      title: 'Refraction', icon: '💎',
      concept: 'Light bends when it enters a material where it travels at a different speed. Going from a slow material to a fast one, past the critical angle it cannot get out at all: total internal reflection, the reason diamonds sparkle.',
      formula: 'n₁ sin θ₁ = n₂ sin θ₂',
      controls: [
        { id: 'from', label: 'Light starts in', type: 'select', options: [['1.00', 'Air'], ['1.33', 'Water'], ['1.50', 'Glass'], ['2.42', 'Diamond']], value: '1.50' },
        { id: 'into', label: 'And enters', type: 'select', options: [['1.00', 'Air'], ['1.33', 'Water'], ['1.50', 'Glass'], ['2.42', 'Diamond']], value: '1.00' },
        { id: 'angle', label: 'Angle of incidence', min: 0, max: 89, step: 0.5, value: 30, unit: '°' }
      ],
      readouts: [['out', 'Refracted angle', '°'], ['crit', 'Critical angle', '°'], ['speed', 'Speed in 2nd', '×10⁸ m/s'], ['state', 'What happens', '']],
      challenge: { text: 'Trap the light: make total internal reflection happen.', check: (st, v, r) => r.state === 'Trapped' },
      action: 'Random medium',
      init() {},
      values(st, v) {
        const n1 = Number(v.from), n2 = Number(v.into), s = (n1 / n2) * Math.sin(v.angle * deg);
        return { out: s <= 1 ? Math.asin(s) / deg : NaN, crit: n1 > n2 ? Math.asin(n2 / n1) / deg : NaN, speed: 3 / n2, state: s > 1 ? 'Trapped' : (v.angle === 0 ? 'Straight on' : 'Bends') };
      },
      act(st, v, set) { const opts = ['1.00', '1.33', '1.50', '2.42']; set({ from: opts[Math.floor(Math.random() * 4)], into: opts[Math.floor(Math.random() * 4)] }); },
      drag(st, v, p) {
        const cx = st.cx, cy = st.cy;
        if (p.y >= cy) return null;
        return { angle: Math.round(Math.min(89, Math.abs(Math.atan2(cx - p.x, cy - p.y) / deg)) * 2) / 2 };
      },
      step() {},
      draw(st, v, { ctx, w, h }) {
        const n1 = Number(v.from), n2 = Number(v.into), cx = w / 2, cy = h / 2;
        st.cx = cx; st.cy = cy;
        const tint = (n) => `rgba(96,165,250,${0.04 + (n - 1) * 0.12})`;
        ctx.fillStyle = '#0d0d12'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = tint(n1); ctx.fillRect(0, 0, w, cy);
        ctx.fillStyle = tint(n2); ctx.fillRect(0, cy, w, h - cy);
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
        ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(cx, 10); ctx.lineTo(cx, h - 10); ctx.stroke(); ctx.setLineDash([]);
        const names = { '1.00': 'Air', '1.33': 'Water', '1.50': 'Glass', '2.42': 'Diamond' };
        label(ctx, `${names[v.from]}  n = ${v.from}`, 14, 22); label(ctx, `${names[v.into]}  n = ${v.into}`, 14, h - 14);
        const L = Math.hypot(w, h), a = v.angle * deg;
        const ray = (x1, y1, x2, y2, color, width) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.shadowColor = color; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.shadowBlur = 0; ctx.lineWidth = 1; };
        ray(cx - Math.sin(a) * L, cy - Math.cos(a) * L, cx, cy, '#f87171', 3);
        const s = (n1 / n2) * Math.sin(a);
        if (s <= 1) {
          const b = Math.asin(s);
          const R = ((n1 - n2) / (n1 + n2)) ** 2; // reflected share at normal incidence, for the faint ray
          ray(cx, cy, cx + Math.sin(a) * L, cy - Math.cos(a) * L, `rgba(248,113,113,${0.15 + R * 2})`, 1.5);
          ray(cx, cy, cx + Math.sin(b) * L, cy + Math.cos(b) * L, '#fca5a5', 3);
        } else {
          ray(cx, cy, cx + Math.sin(a) * L, cy - Math.cos(a) * L, '#fca5a5', 3);
          label(ctx, 'Total internal reflection', cx + 14, cy - 14, '#fde047');
        }
        ctx.strokeStyle = 'rgba(253,224,71,.6)'; ctx.beginPath(); ctx.arc(cx, cy, 40, -Math.PI / 2 - a, -Math.PI / 2); ctx.stroke();
        label(ctx, `${fmt(v.angle, 1)}°`, cx - 54, cy - 46, '#fde047', 'right');
      }
    },

    orbit: {
      title: 'Orbits', icon: '🪐',
      concept: 'A satellite is always falling toward the planet, but moving sideways fast enough to keep missing it. Too slow and it spirals in on an ellipse; fast enough (√2 times circular speed) and it escapes for ever.',
      formula: 'v = √(GM / r)',
      controls: [
        { id: 'speed', label: 'Launch speed', min: 0.4, max: 1.6, step: 0.01, value: 0.85, unit: '× circular' },
        { id: 'dir', label: 'Launch direction', min: -40, max: 40, step: 1, value: 0, unit: '°' }
      ],
      readouts: [['shape', 'Orbit', ''], ['dist', 'Distance now', 'R'], ['vel', 'Speed now', ''], ['laps', 'Laps', '']],
      challenge: { text: 'Fly one full lap on a near-circular orbit (speed within 3% of circular, straight sideways).', check: (st) => st.circleLap },
      action: 'Launch',
      init(st, v) { st.trail = []; st.key = ''; this.act(st, v); },
      values(st, v) {
        const e = v.speed * v.speed;
        const shape = st.crashed ? 'Crashed' : e >= 2 ? 'Escapes' : Math.abs(v.speed - 1) < 0.03 && v.dir === 0 ? 'Circle' : 'Ellipse';
        return { shape, dist: Math.hypot(st.x, st.y), vel: Math.hypot(st.vx, st.vy), laps: st.laps };
      },
      act(st, v) {
        const r0 = 1, vc = 1, a = v.dir * deg;
        st.x = r0; st.y = 0; st.vx = -Math.sin(a) * v.speed * vc; st.vy = Math.cos(a) * v.speed * vc;
        st.trail = []; st.angle = 0; st.prev = 0; st.laps = 0; st.crashed = false; st.circleLap = false;
        st.launchKey = `${v.speed}|${v.dir}`;
      },
      step(st, v, dt) {
        if (st.crashed) return;
        const n = 12, h = (dt * 1.2) / n;
        for (let i = 0; i < n; i++) {
          // Velocity Verlet with GM = 1, so the circular speed at r = 1 is 1.
          let r = Math.hypot(st.x, st.y), ax = -st.x / r ** 3, ay = -st.y / r ** 3;
          st.vx += 0.5 * h * ax; st.vy += 0.5 * h * ay; st.x += h * st.vx; st.y += h * st.vy;
          r = Math.hypot(st.x, st.y); ax = -st.x / r ** 3; ay = -st.y / r ** 3;
          st.vx += 0.5 * h * ax; st.vy += 0.5 * h * ay;
          if (r < 0.28) { st.crashed = true; break; }
        }
        const ang = Math.atan2(st.y, st.x);
        let d = ang - st.prev; if (d < -Math.PI) d += 2 * Math.PI; if (d > Math.PI) d -= 2 * Math.PI;
        st.angle += d; st.prev = ang;
        const laps = Math.floor(Math.abs(st.angle) / (2 * Math.PI));
        if (laps > st.laps) { st.laps = laps; if (Math.abs(v.speed - 1) <= 0.03 && v.dir === 0 && st.launchKey === `${v.speed}|${v.dir}`) st.circleLap = true; }
        st.trail.push([st.x, st.y]); if (st.trail.length > 900) st.trail.shift();
        if (Math.hypot(st.x, st.y) > 8) this.act(st, v);
      },
      draw(st, v, { ctx, w, h }) {
        ctx.fillStyle = '#07060f'; ctx.fillRect(0, 0, w, h);
        if (!st.stars) st.stars = Array.from({ length: 120 }, () => [Math.random(), Math.random(), Math.random()]);
        st.stars.forEach(([x, y, z]) => { ctx.fillStyle = `rgba(255,255,255,${0.2 + z * 0.5})`; ctx.fillRect(x * w, y * h, 1 + z, 1 + z); });
        const cx = w / 2, cy = h / 2, sc = Math.min(w, h) / 5.2;
        const pg = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, sc * 0.3);
        pg.addColorStop(0, '#93c5fd'); pg.addColorStop(1, '#1d4ed8');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(cx, cy, sc * 0.28, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(147,197,253,.18)'; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.arc(cx, cy, sc, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(244,114,182,.7)'; ctx.lineWidth = 2; ctx.beginPath();
        st.trail.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x * sc, cy - y * sc) : ctx.moveTo(cx + x * sc, cy - y * sc))); ctx.stroke(); ctx.lineWidth = 1;
        const sx = cx + st.x * sc, sy = cy - st.y * sc;
        ctx.fillStyle = st.crashed ? '#f87171' : '#fde047'; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
        if (st.crashed) label(ctx, 'Crashed! Launch faster.', cx, cy + sc * 0.45, '#fca5a5', 'center');
        label(ctx, 'dashed ring: circular-orbit height', 14, h - 14, 'rgba(255,255,255,.45)');
      }
    }
  };

  /* ── Running one simulation in some markup ───────── */
  function run(sim, canvas, ui) {
    const s = stage(canvas);
    const values = {};
    sim.controls.forEach((c) => { values[c.id] = c.value; });
    const st = {};
    const set = (patch) => { Object.assign(values, patch); ui.sync(values); };
    sim.init(st, values);
    let last = performance.now(), running = true, solved = readDone().includes(ui.id);
    const frame = (now) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      sim.step(st, values, dt);
      sim.draw(st, values, s);
      const r = sim.values(st, values);
      ui.read(r);
      if (!solved && sim.challenge.check(st, values, r)) { solved = true; ui.solved(); markDone(ui.id, sim.challenge.text.split(':')[0].split('.')[0]); }
      if (!reduce || st.balls?.some((b) => !b.done)) requestAnimationFrame(frame); else window.setTimeout(() => requestAnimationFrame(frame), 120);
    };
    requestAnimationFrame(frame);
    // Pointer: aim by dragging, where the simulation supports it.
    if (sim.drag) {
      let down = false;
      const point = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      canvas.addEventListener('pointerdown', (e) => { down = true; canvas.setPointerCapture(e.pointerId); const p = sim.drag(st, values, point(e), 'move'); if (p) set(p); });
      canvas.addEventListener('pointermove', (e) => { if (!down) return; const p = sim.drag(st, values, point(e), 'move'); if (p) set(p); });
      canvas.addEventListener('pointerup', (e) => { if (!down) return; down = false; const p = sim.drag(st, values, point(e), 'end'); if (p) set(p); });
    }
    return {
      values, set,
      act: () => { sim.act(st, values, set); },
      changed: (id, v) => { values[id] = v; if (sim === SIMS.orbit) sim.act(st, values); },
      stop: () => { running = false; }
    };
  }

  const show = (c, v) => (c.type === 'select' ? c.options.find(([k]) => k === String(v))?.[1] : `${v}${c.unit && !c.unit.startsWith('×') ? (c.unit === '°' ? '°' : ' ' + c.unit) : c.unit ? ' ' + c.unit : ''}`);

  /* Home page: the markup is already there. */
  function mountMini(root) {
    const sim = SIMS[root.dataset.miniSim];
    if (!sim) return;
    const inputs = {}, outs = {}, reads = {};
    root.querySelectorAll('[data-in]').forEach((el) => { inputs[el.dataset.in] = el; });
    root.querySelectorAll('[data-out]').forEach((el) => { outs[el.dataset.out] = el; });
    root.querySelectorAll('[data-read]').forEach((el) => { reads[el.dataset.read] = el; });
    const ui = {
      id: root.dataset.miniSim,
      sync(values) { Object.entries(inputs).forEach(([k, el]) => { el.value = values[k]; const c = sim.controls.find((x) => x.id === k); if (outs[k]) outs[k].textContent = show(c, values[k]); }); },
      read(r) { reads.range && (reads.range.textContent = `${fmt(r.range)} m`); reads.height && (reads.height.textContent = `${fmt(r.height)} m`); reads.time && (reads.time.textContent = `${fmt(r.time, 2)} s`); reads.hits && (reads.hits.textContent = String(r.hits)); },
      solved() {}
    };
    const h = run(sim, root.querySelector('canvas'), ui);
    Object.entries(inputs).forEach(([k, el]) => el.addEventListener('input', () => { h.values[k] = Number(el.value); ui.sync(h.values); }));
    root.querySelector('[data-launch]')?.addEventListener('click', h.act);
    ui.sync(h.values);
  }

  /* Playground page: build the side panel for whichever simulation is chosen. */
  function mountPlayground(root) {
    const tabs = root.querySelector('[data-pg-tabs]');
    const canvasHost = root.querySelector('[data-pg-stage]');
    const side = root.querySelector('[data-pg-side]');
    const score = document.querySelector('[data-pg-score]');
    const ids = Object.keys(SIMS);
    let handle = null;
    const updateScore = () => { if (score) score.textContent = `${readDone().filter((id) => ids.includes(id)).length} / ${ids.length} challenges solved`; };
    tabs.innerHTML = ids.map((id) => `<button type="button" role="tab" data-sim="${id}" aria-selected="false"><span aria-hidden="true">${SIMS[id].icon}</span>${SIMS[id].title}${readDone().includes(id) ? ' ✓' : ''}</button>`).join('');

    function open(id) {
      const sim = SIMS[id];
      handle?.stop();
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sim === id)));
      canvasHost.innerHTML = `<canvas aria-label="${sim.title} simulation"></canvas><span class="pg-hint">${sim.drag ? 'Tip: drag on the picture to aim' : 'Change the controls and watch'}</span>`;
      const solved = readDone().includes(id);
      side.innerHTML = `<h2>${sim.title}</h2><p class="concept">${sim.concept}</p><div class="formula equation">${sim.formula}</div>
        ${sim.controls.map((c) => c.type === 'select'
          ? `<div class="control"><label for="pg-${c.id}">${c.label}</label><select id="pg-${c.id}" class="input" data-c="${c.id}">${c.options.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>`
          : `<div class="control"><label for="pg-${c.id}">${c.label} <output data-o="${c.id}"></output></label><input id="pg-${c.id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" data-c="${c.id}"></div>`).join('')}
        <div class="readouts">${sim.readouts.map(([k, n, u]) => `<div class="readout"><small>${n}</small><b data-r="${k}" data-u="${u}">–</b></div>`).join('')}</div>
        <button class="btn btn-gradient" type="button" data-act>${sim.action}</button>
        <div class="challenge${solved ? ' done' : ''}" data-ch><strong>${solved ? 'Solved ✓' : 'Challenge'}</strong>${sim.challenge.text}</div>`;
      const ui = {
        id,
        sync(values) {
          side.querySelectorAll('[data-c]').forEach((el) => { el.value = values[el.dataset.c]; });
          side.querySelectorAll('[data-o]').forEach((el) => { const c = sim.controls.find((x) => x.id === el.dataset.o); el.textContent = show(c, values[c.id]); });
        },
        read(r) {
          side.querySelectorAll('[data-r]').forEach((el) => {
            const v = r[el.dataset.r];
            el.textContent = typeof v === 'number' ? `${fmt(v, Math.abs(v) < 10 ? 2 : 1)}${el.dataset.u ? ' ' + el.dataset.u : ''}` : String(v ?? '–');
          });
        },
        solved() {
          const ch = side.querySelector('[data-ch]'); ch.classList.add('done'); ch.querySelector('strong').textContent = 'Solved ✓';
          const tab = tabs.querySelector(`[data-sim="${id}"]`); if (tab && !tab.textContent.endsWith('✓')) tab.append(' ✓');
          window.setTimeout(updateScore, 50);
        }
      };
      handle = run(sim, canvasHost.querySelector('canvas'), ui);
      side.querySelectorAll('[data-c]').forEach((el) => el.addEventListener('input', () => {
        const c = sim.controls.find((x) => x.id === el.dataset.c);
        handle.changed(c.id, c.type === 'select' ? el.value : Number(el.value));
        ui.sync(handle.values);
      }));
      side.querySelector('[data-act]').addEventListener('click', handle.act);
      ui.sync(handle.values);
      if (history.replaceState) history.replaceState(null, '', `#${id}`);
    }
    tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-sim]'); if (b) open(b.dataset.sim); });
    updateScore();
    open(ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : ids[0]);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-mini-sim]').forEach(mountMini);
    document.querySelectorAll('[data-playground]').forEach(mountPlayground);
  });
  window.PX_PLAYGROUND = { SIMS };
})();
