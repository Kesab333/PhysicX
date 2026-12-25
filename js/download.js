/* Downloads. The installers are not published yet, so every button explains that, kindly.
 * When an installer is ready, put its https address in INSTALLERS below (for example
 * windows: 'https://…/PhysicX-Setup.exe') and its button starts the download. */
(function () {
  const INSTALLERS = Object.freeze({
    windows: null,
    mac: null,
    linux: null,
    web: null,
    android: null,
    ios: null
  });
  const NAMES = { windows: 'Windows', mac: 'macOS', linux: 'Linux', web: 'the web', android: 'Android', ios: 'iPhone and iPad' };

  function detect() {
    const ua = String(navigator.userAgent || '');
    const platform = String(navigator.userAgentData?.platform || navigator.platform || '');
    if (/android/i.test(ua)) return 'android';
    if (/iphone|ipad|ipod/i.test(ua) || (/mac/i.test(platform) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/win/i.test(platform) || /windows/i.test(ua)) return 'windows';
    if (/mac/i.test(platform) || /mac os/i.test(ua)) return 'mac';
    if (/linux|x11|cros/i.test(platform + ua)) return 'linux';
    return 'windows';
  }

  function safeUrl(value) {
    try {
      const url = new URL(value, window.location.href);
      return url.protocol === 'https:' ? url.href : null;
    } catch (_) {
      return null;
    }
  }

  function start(os, button) {
    const url = INSTALLERS[os] && safeUrl(INSTALLERS[os]);
    if (url) {
      window.location.assign(url);
      return;
    }
    const signedIn = Boolean(window.APP_AUTH?.getToken?.());
    const text = signedIn
      ? 'It is almost ready. Your account and plan will work on it from the first day.'
      : 'It is almost ready. Create your free account now, and it will be waiting for you on launch day.';
    if (window.PX_UI) window.PX_UI.toast(`PhysicX for ${NAMES[os] || os}`, text, 6000);
    const note = button?.closest('[data-download-note]')?.querySelector('[data-note]') || document.getElementById('download-message');
    if (note) note.textContent = text;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const mine = detect();
    document.querySelectorAll('[data-os]').forEach((card) => {
      if (card.dataset.os === mine) {
        card.classList.add('mine');
        card.querySelector('[data-yours]')?.removeAttribute('hidden');
      }
    });
    document.querySelectorAll('[data-my-os]').forEach((el) => { el.textContent = NAMES[mine]; });
    document.querySelectorAll('[data-download]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        start(button.dataset.download === 'auto' ? mine : button.dataset.download, button);
      });
    });
    // The dashboard's older button.
    document.querySelectorAll('[data-download-latest]').forEach((button) => {
      button.addEventListener('click', (event) => { event.preventDefault(); start(mine, button); });
    });
  });

  window.PX_DOWNLOAD = { detect, start };
})();
