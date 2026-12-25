(function () {
  // Account dashboard: overview, profile, security, devices, billing, data and reports.
  const app = window.APP_CONTEXT;
  const auth = window.APP_AUTH;
  const route = app.route;
  const supportEmail = window.CONFIG?.SUPPORT_EMAIL || 'physicx.support@gmail.com';
  const TABS = ['overview', 'profile', 'security', 'devices', 'billing', 'privacy', 'help'];
  const state = { user: null, license: null, devices: [], payments: [] };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const setAll = (selector, text) => $$(selector).forEach((node) => { node.textContent = text; });

  const icons = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v5M12 16.5v.01"/><circle cx="12" cy="12" r="9"/></svg>',
    device: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'
  };

  function formatDate(value, withTime = false) {
    if (!value) return '–';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '–';
    return date.toLocaleDateString(undefined, withTime
      ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const capitalize = (text) => String(text || '').charAt(0).toUpperCase() + String(text || '').slice(1);
  const planName = (type) => ({ trial: 'Free trial', monthly: 'Monthly', yearly: 'Yearly', lifetime: 'Lifetime' }[String(type || '').toLowerCase()] || capitalize(type) || 'No plan');

  let toastTimer;
  function toast(message) {
    const node = $('[data-toast]');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 3200);
  }

  function showMessage(node, type, text) {
    if (node) auth.setMessage(node, type, text);
  }

  function goToLogin() {
    auth.clearSession();
    window.location.href = route('login.html');
  }

  async function api(path, options = {}) {
    const result = await auth.apiRequest(path, { ...options, token: auth.getToken() });
    if (result.status === 401) goToLogin();
    return result;
  }

  function keepSession(token, expiresIn) {
    // Stay in the same storage the user chose at sign-in ("keep me signed in" or not).
    const remembered = Boolean(localStorage.getItem(`${app.id}_jwt`));
    auth.persistSession(token, state.user?.email || auth.getStoredEmail(), expiresIn, remembered);
  }

  function busy(button, text) {
    if (!button) return () => {};
    const original = button.textContent;
    button.disabled = true;
    button.textContent = text;
    return () => { button.disabled = false; button.textContent = original; };
  }

  /* ── Tabs ────────────────────────────────────────── */
  function showTab() {
    const wanted = window.location.hash.replace('#', '');
    const tab = TABS.includes(wanted) ? wanted : 'overview';
    TABS.forEach((name) => {
      $(`#panel-${name}`)?.classList.toggle('active', name === tab);
      const link = $(`[data-tab="${name}"]`);
      link?.classList.toggle('active', name === tab);
      if (name === tab) {
        link?.setAttribute('aria-current', 'page');
        link?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else link?.removeAttribute('aria-current');
    });
    document.title = `${tab === 'overview' ? 'Account' : $(`#h-${tab}`)?.textContent || 'Account'} — ${app.name}`;
  }

  /* ── Rendering ───────────────────────────────────── */
  function renderIdentity() {
    const user = state.user;
    const name = (user.display_name || '').trim();
    const email = user.email || '';
    setAll('[data-name]', name || email.split('@')[0]);
    setAll('[data-email]', email);
    setAll('[data-first-name]', (name.split(/\s+/)[0]) || email.split('@')[0]);
    setAll('[data-initials]', (name ? name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2) : email.slice(0, 2)).toUpperCase());
    setAll('[data-member-since]', formatDate(user.created_at));
  }

  function renderPlan() {
    const license = state.license || {};
    const type = String(license.license_type || '').toLowerCase();
    const status = String(license.status || '').toLowerCase();
    const days = Number(license.days_remaining ?? license.remaining_days ?? 0);
    const total = type === 'trial' ? 7 : type === 'monthly' ? 30 : type === 'yearly' ? 365 : Math.max(days, 1);
    const percent = status === 'active' ? Math.max(3, Math.min(100, Math.round((days / total) * 100))) : 0;

    setAll('[data-plan-name]', planName(type));
    const statusBadge = $('[data-plan-status]');
    statusBadge.textContent = capitalize(status || 'unknown');
    statusBadge.className = `badge ${status === 'active' ? 'badge-green' : status === 'expired' ? 'badge-amber' : 'badge-red'}`;
    setAll('[data-days]', status === 'active' ? String(days) : '0');
    setAll('[data-days-label]', days === 1 ? 'day left' : 'days left');
    const progress = $('[data-progress]');
    progress.className = `progress${days <= 2 ? ' bad' : days <= 5 ? ' warn' : ''}`;
    requestAnimationFrame(() => { $('i', progress).style.width = `${percent}%`; });
    setAll('[data-expiry-line]', license.expiry_date ? `${status === 'active' ? 'Renews or ends on' : 'Ended on'} ${formatDate(license.expiry_date)}` : '');
    $$('[data-upgrade]').forEach((link) => { link.textContent = type === 'trial' || status !== 'active' ? 'Upgrade plan' : 'Extend plan'; });

    setAll('[data-plan-title]', `${planName(type)} · ${capitalize(status || 'unknown')}`);
    setAll('[data-plan-detail]', license.expiry_date ? `${status === 'active' ? 'Valid until' : 'Ended on'} ${formatDate(license.expiry_date)}` : 'No expiry date');

    const alert = $('#dash-alert');
    if (status === 'expired') showMessage(alert, 'warning', 'Your plan has ended. Upgrade to keep using the PhysicX app.');
    else if (status === 'revoked') showMessage(alert, 'error', `Your license was revoked. Contact ${supportEmail}.`);
    else if (status === 'active' && days <= 2) showMessage(alert, 'warning', `Your ${planName(type).toLowerCase()} ends in ${days} day${days === 1 ? '' : 's'}.`);
    else alert.className = 'status-message';

    setAll('[data-current-device]', license.current_device_name || 'None');
    const used = license.device_changes_used ?? 0;
    const max = license.max_device_changes ?? 3;
    setAll('[data-changes-used]', `${used} of ${max}`);
    setAll('[data-changes-left]', String(license.remaining_device_changes ?? Math.max(0, max - used)));
    // Changes are counted per calendar month (India time) and start again on the 1st.
    const now = new Date(Date.now() + 330 * 60000);
    const reset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    setAll('[data-changes-reset]', `Starts again on ${reset.toLocaleDateString(undefined, { day: 'numeric', month: 'long', timeZone: 'UTC' })}`);
  }

  function checkRow(ok, title, detail, action) {
    return `<div class="row"><div class="row-main"><div class="row-icon ${ok ? 'ok' : 'warn'}">${ok ? icons.check : icons.alert}</div>
      <div><strong>${esc(title)}</strong><span>${esc(detail)}</span></div></div>
      ${action ? `<div class="row-actions">${action}</div>` : ''}</div>`;
  }

  function renderCheckup() {
    const user = state.user;
    const active = state.devices.filter((device) => !device.revoked_at).length;
    const items = [
      [Boolean(user.is_verified), 'Email verified', user.email, ''],
      [Boolean(user.recovery_email), 'Recovery email', user.recovery_email || 'Add one so you can recover your account if you lose access to your email.',
        user.recovery_email ? '' : '<a class="btn btn-secondary btn-sm" href="#security">Add</a>'],
      [Boolean((user.display_name || '').trim()), 'Profile name', (user.display_name || '').trim() || 'Add your name so classmates recognise you in Connect.',
        (user.display_name || '').trim() ? '' : '<a class="btn btn-secondary btn-sm" href="#profile">Add</a>'],
      [active <= 1, 'Signed-in devices', `${active} active device${active === 1 ? '' : 's'}`, '<a class="btn btn-secondary btn-sm" href="#devices">Review</a>']
    ];
    const done = items.filter(([ok]) => ok).length;
    setAll('[data-checkup-summary]', done === items.length ? 'Everything looks good.' : `${done} of ${items.length} done`);
    $('[data-checkup]').innerHTML = items.map((item) => checkRow(...item)).join('');
  }

  function renderProfile() {
    const user = state.user;
    const form = $('#profile-form');
    form.name.value = user.display_name || '';
    form.role.value = user.profile?.role || '';
    form.organization.value = user.profile?.organization || '';
    $('#p-email').value = user.email || '';
  }

  function renderRecovery() {
    const user = state.user;
    const box = $('[data-recovery]');
    if (user.recovery_email_pending) {
      box.innerHTML = `
        <form data-recovery-verify novalidate style="max-width:520px">
          <p style="margin-bottom:14px">Enter the code we sent to <strong>${esc(user.recovery_email_pending)}</strong>.</p>
          <div class="field"><label for="rec-code">Code</label><input id="rec-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></div>
          <div class="status-message" data-msg></div>
          <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-primary" type="submit">Verify</button><button class="btn btn-ghost" type="button" data-recovery-cancel>Use another email</button></div>
        </form>`;
    } else if (user.recovery_email) {
      box.innerHTML = `
        <div class="row" style="padding:0;border:0"><div class="row-main"><div class="row-icon ok">${icons.check}</div><div><strong>${esc(user.recovery_email)}</strong><span>Verified</span></div></div>
        <div class="row-actions"><button class="btn btn-secondary btn-sm" type="button" data-recovery-change>Change</button><button class="btn btn-danger-outline btn-sm" type="button" data-recovery-remove>Remove</button></div></div>`;
    } else {
      box.innerHTML = `
        <form data-recovery-start novalidate style="max-width:520px">
          <div class="field"><label for="rec-email">Recovery email</label><input id="rec-email" name="email" type="email" autocomplete="email" required></div>
          <div class="status-message" data-msg></div>
          <button class="btn btn-primary" type="submit">Send code</button>
        </form>`;
    }
  }

  function renderDevices() {
    const list = $('[data-devices]');
    const devices = [...state.devices].sort((a, b) => Boolean(a.revoked_at) - Boolean(b.revoked_at));
    if (!devices.length) {
      list.innerHTML = '<div class="empty">No computers yet. Sign in to the PhysicX app to add one.</div>';
      return;
    }
    list.innerHTML = devices.map((device, index) => {
      const removed = Boolean(device.revoked_at);
      const seen = device.last_seen || device.last_login;
      return `<div class="row"><div class="row-main"><div class="row-icon${removed ? '' : ' ok'}">${icons.device}</div>
        <div><strong>${esc(device.device_name || 'Unnamed computer')}</strong>
        <span>${removed ? `Removed ${formatDate(device.revoked_at)}` : `Last active ${formatDate(seen, true)}`} · Added ${formatDate(device.created_at)}</span></div></div>
        <div class="row-actions">${removed ? '<span class="badge">Removed</span>' : `<span class="badge badge-green">Active</span><button class="btn btn-secondary btn-sm" type="button" data-remove-device="${index}">Remove</button>`}</div></div>`;
    }).join('');
    state.sortedDevices = devices;
  }

  function renderPayments() {
    const wrap = $('[data-payments]');
    if (!state.payments.length) {
      wrap.innerHTML = '<div class="empty">No payments yet.</div>';
      return;
    }
    const tone = (status) => (['captured', 'paid', 'success', 'successful', 'completed'].includes(status) ? 'badge-green' : ['failed', 'cancelled', 'refunded'].includes(status) ? 'badge-red' : 'badge-amber');
    wrap.innerHTML = `<table class="list"><thead><tr><th>Date</th><th>Plan</th><th>Amount</th><th>Status</th><th>Order</th></tr></thead><tbody>
      ${state.payments.map((payment) => {
        const status = String(payment.status || '').toLowerCase();
        const amount = (Number(payment.amount || 0) / 100).toLocaleString(undefined, { style: 'currency', currency: payment.currency || 'INR' });
        return `<tr><td>${formatDate(payment.created_at)}</td><td>${esc(planName(payment.plan_type))}</td><td>${esc(amount)}</td>
          <td><span class="badge ${tone(status)}">${esc(capitalize(status || 'pending'))}</span></td><td class="mono" style="font-size:.8rem">${esc(payment.order_id || '–')}</td></tr>`;
      }).join('')}</tbody></table>`;
  }

  function renderAll() {
    renderIdentity();
    renderPlan();
    renderCheckup();
    renderProfile();
    renderRecovery();
    renderDevices();
    renderPayments();
  }

  /* ── Loading ─────────────────────────────────────── */
  async function load() {
    const [me, license, devices, payments] = await Promise.all([
      api('/me'), api('/license-status'), api('/devices'), api('/payments')
    ]);
    if (!me.success) {
      showMessage($('#dash-alert'), 'error', me.message || 'Your account could not be loaded. Please refresh.');
      return;
    }
    state.user = me.data;
    state.license = license.success ? license.data : null;
    state.devices = devices.success && Array.isArray(devices.data) ? devices.data : [];
    state.payments = payments.success && Array.isArray(payments.data) ? payments.data : [];
    renderAll();
  }

  async function refreshUser() {
    const me = await api('/me');
    if (me.success) { state.user = me.data; renderIdentity(); renderCheckup(); renderRecovery(); renderProfile(); }
  }

  /* ── Actions ─────────────────────────────────────── */
  function bindProfile() {
    $('#profile-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const done = busy($('button[type="submit"]', form), 'Saving…');
      const profile = { ...(state.user.profile || {}), role: form.role.value, organization: form.organization.value.trim() };
      const result = await api('/me', { method: 'PATCH', body: { display_name: form.name.value.trim(), profile } });
      done();
      if (!result.success) { toast(result.message); return; }
      state.user = result.data;
      renderIdentity();
      renderCheckup();
      toast('Profile saved');
    });
  }

  function bindPassword() {
    $('#password-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const message = $('[data-msg]', form);
      if (form.next.value.length < 8) return showMessage(message, 'error', 'Use at least 8 characters.');
      if (form.next.value !== form.confirm.value) return showMessage(message, 'error', 'The new passwords do not match.');
      const done = busy($('button[type="submit"]', form), 'Updating…');
      const result = await api('/account/password', { method: 'POST', body: { current_password: form.current.value, new_password: form.next.value } });
      done();
      if (!result.success) return showMessage(message, 'error', result.message);
      keepSession(result.data.access_token, result.data.expires_in);
      form.reset();
      message.className = 'status-message';
      toast('Password updated. Other sessions were signed out.');
    });
  }

  function bindRecovery() {
    const box = $('[data-recovery]');
    box.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.target;
      const message = $('[data-msg]', form);
      const button = $('button[type="submit"]', form);
      if (form.matches('[data-recovery-start]')) {
        const done = busy(button, 'Sending…');
        const result = await api('/account/recovery-email', { method: 'POST', body: { email: form.email.value.trim() } });
        done();
        if (!result.success) return showMessage(message, 'error', result.message);
        toast(result.message);
        await refreshUser();
        $('#rec-code')?.focus();
      } else if (form.matches('[data-recovery-verify]')) {
        const done = busy(button, 'Verifying…');
        const result = await api('/account/recovery-email/verify', { method: 'POST', body: { otp_code: form.code.value } });
        done();
        if (!result.success) return showMessage(message, 'error', result.message);
        state.user = result.data;
        renderRecovery();
        renderCheckup();
        toast('Recovery email added');
      }
    });
    box.addEventListener('click', async (event) => {
      const target = event.target.closest('button');
      if (!target) return;
      if (target.matches('[data-recovery-cancel], [data-recovery-change]')) {
        if (target.matches('[data-recovery-cancel]')) {
          state.user = { ...state.user, recovery_email_pending: null };
        } else {
          state.user = { ...state.user, recovery_email: null, recovery_email_pending: null };
        }
        renderRecovery();
        $('#rec-email')?.focus();
      } else if (target.matches('[data-recovery-remove]')) {
        const done = busy(target, 'Removing…');
        const result = await api('/account/recovery-email', { method: 'DELETE' });
        done();
        if (!result.success) return toast(result.message);
        state.user = result.data;
        renderRecovery();
        renderCheckup();
        toast('Recovery email removed');
      }
    });
  }

  function openDialog(id) {
    const dialog = document.getElementById(id);
    const form = $('form', dialog);
    form.reset();
    $('[data-msg]', form).className = 'status-message';
    dialog.showModal();
    $('input', dialog)?.focus();
    return dialog;
  }

  function bindDialogs() {
    $$('[data-open]').forEach((button) => button.addEventListener('click', () => openDialog(button.dataset.open)));

    $$('dialog.modal form').forEach((form) => form.addEventListener('submit', async (event) => {
      if (event.submitter?.value !== 'ok') return; // Cancel closes the dialog.
      event.preventDefault();
      const dialog = form.closest('dialog');
      const message = $('[data-msg]', form);
      const done = busy(event.submitter, 'Please wait…');
      const kind = form.dataset.confirm;
      let result;
      if (kind === 'signout') {
        result = await api('/account/sign-out-everywhere', { method: 'POST', body: { password: form.password.value } });
        if (result.success) { keepSession(result.data.access_token, result.data.expires_in); toast('Signed out everywhere else'); }
      } else if (kind === 'delete') {
        if (form.confirm.value.trim().toUpperCase() !== 'DELETE') { done(); return showMessage(message, 'error', 'Type DELETE to confirm.'); }
        result = await api('/account/delete', { method: 'POST', body: { password: form.password.value, confirm: 'DELETE' } });
        if (result.success) {
          auth.clearSession();
          window.location.href = route('index.html');
          return;
        }
      } else if (kind === 'device') {
        const device = state.pendingDevice;
        result = await api('/logout-device', { method: 'POST', body: { device_id: device.device_id, app_version: 'website' } });
        if (result.success) {
          toast(`${device.device_name || 'Device'} removed`);
          const [devices, license] = await Promise.all([api('/devices'), api('/license-status')]);
          if (devices.success) state.devices = devices.data;
          if (license.success) state.license = license.data;
          renderDevices(); renderPlan(); renderCheckup();
        }
      }
      done();
      if (!result?.success) return showMessage(message, 'error', result?.message || 'Something went wrong.');
      dialog.close();
    }));

    $('[data-devices]').addEventListener('click', (event) => {
      const button = event.target.closest('[data-remove-device]');
      if (!button) return;
      state.pendingDevice = state.sortedDevices[Number(button.dataset.removeDevice)];
      openDialog('dlg-device');
      $('[data-device-name]').textContent = state.pendingDevice.device_name || 'This computer';
    });
  }

  function bindExport() {
    $('[data-export]').addEventListener('click', async (event) => {
      const done = busy(event.currentTarget, 'Preparing…');
      const result = await api('/account/export');
      done();
      if (!result.success) return toast(result.message);
      const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `physicx-account-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
  }

  function bindReport() {
    const form = $('#report-form');
    const secure = form.secure;
    form.category.addEventListener('change', () => {
      const forced = form.category.value === 'account_compromised';
      secure.checked = forced || secure.checked;
      secure.disabled = forced;
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const message = $('[data-msg]', form);
      if (form.details.value.trim().length < 10) return showMessage(message, 'error', 'Please describe the problem in a sentence or two.');
      const done = busy($('button[type="submit"]', form), 'Sending…');
      const secured = secure.checked || form.category.value === 'account_compromised';
      const result = await auth.apiRequest('/account/report', {
        method: 'POST', token: auth.getToken(),
        body: { category: form.category.value, details: form.details.value.trim(), secure_account: secured }
      });
      done();
      if (!result.success) return showMessage(message, 'error', result.message);
      if (secured) {
        // Every session, including this one, was signed out.
        auth.clearSession();
        sessionStorage.setItem(`${app.id}_pending_email`, state.user.email);
        showMessage(message, 'success', result.message);
        setTimeout(() => { window.location.href = route('login.html'); }, 3500);
        return;
      }
      form.reset();
      showMessage(message, 'success', result.message);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!auth || !auth.getToken()) {
      window.location.href = route('login.html');
      return;
    }
    setAll('[data-email]', auth.getStoredEmail());
    setAll('[data-support-email]', supportEmail);
    $$('[data-support-link]').forEach((link) => { link.href = `mailto:${supportEmail}`; });
    $('[data-sign-out-link]').addEventListener('click', (event) => {
      event.preventDefault();
      if (window.PHYSICX_SITE) window.PHYSICX_SITE.signOut();
      else goToLogin();
    });
    window.addEventListener('hashchange', showTab);
    showTab();
    bindProfile();
    bindPassword();
    bindRecovery();
    bindDialogs();
    bindExport();
    bindReport();
    void load();
  });
})();
