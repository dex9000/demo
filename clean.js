// Clean "look at the graphics" mode: hides the HUD panels and leaves two small buttons
// (fullscreen, UI toggle). On by default in the demo build; `?ui=1` turns it off there,
// `?clean=1` turns it on in dev builds. `U` toggles the UI at runtime.

const ROOT_CLASS = 'ui-clean';

export function isCleanModeRequested(search, { isDemo = false } = {}) {
  const params = new URLSearchParams(search || '');
  if (params.get('ui') === '1' || params.get('clean') === '0') return false;
  if (params.get('clean') === '1') return true;
  // Recording and e2e runs keep their own UI rules.
  if (params.has('record') || params.has('e2e')) return false;
  return Boolean(isDemo);
}

function fullscreenElement(doc) {
  return doc.fullscreenElement || doc.webkitFullscreenElement || null;
}

export function canFullscreen(doc = document) {
  const el = doc.documentElement;
  return Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled) &&
    Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

function toggleFullscreen(doc = document) {
  if (fullscreenElement(doc)) {
    (doc.exitFullscreen || doc.webkitExitFullscreen)?.call(doc);
    return;
  }
  const el = doc.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  try {
    const p = req?.call(el, { navigationUI: 'hide' });
    p?.catch?.(() => {});
  } catch {
    // Fullscreen refused (iframe without allow, old browser): stay windowed.
  }
}

export function setupCleanMode({ isDemo = false, search = window.location.search, doc = document } = {}) {
  const root = doc.documentElement;
  let clean = isCleanModeRequested(search, { isDemo });
  if (!clean && !new URLSearchParams(search || '').has('clean') && !isDemo) {
    return { enabled: false, isClean: () => false };
  }

  const bar = doc.createElement('div');
  bar.id = 'clean-bar';
  bar.className = 'clean-bar';

  const mkBtn = (id, label, title) => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.id = id;
    b.className = 'clean-btn';
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    // Keep clicks off the canvas so they don't start pointer lock or a touch look.
    for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'click']) {
      b.addEventListener(ev, (e) => e.stopPropagation(), { passive: ev === 'touchstart' });
    }
    return b;
  };

  const uiBtn = mkBtn('clean-ui-btn', 'UI', 'Show / hide interface (U)');
  bar.appendChild(uiBtn);
  let fsBtn = null;
  if (canFullscreen(doc)) {
    fsBtn = mkBtn('clean-fs-btn', '⛶', 'Fullscreen');
    bar.appendChild(fsBtn);
    fsBtn.addEventListener('click', () => toggleFullscreen(doc));
  }
  doc.body.appendChild(bar);

  const apply = () => {
    root.classList.toggle(ROOT_CLASS, clean);
    uiBtn.classList.toggle('active', !clean);
  };
  const setClean = (v) => { clean = Boolean(v); apply(); };

  uiBtn.addEventListener('click', () => setClean(!clean));
  doc.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyU' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    setClean(!clean);
  });

  apply();
  return { enabled: true, isClean: () => clean, setClean, hasFullscreen: Boolean(fsBtn) };
}
