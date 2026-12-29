// Run inside Chromium after each role has opened a screen.
export function measureLayout() {
  const issues = new Set();
  const cache = new Map();
  const rect = (e) => {
    if (!cache.has(e)) cache.set(e, e.getBoundingClientRect());
    return cache.get(e);
  };
  const hero = document.querySelector('[data-view="overview"]:not([hidden]) .hero');
  if (hero && rect(hero).width) {
    const links = document.querySelector('.dispatch-links');
    if (rect(links).top - rect(hero).bottom < 15) issues.add('overview navigation spacing');
    const refresh = rect(hero.querySelector('#refresh'));
    const info = rect(hero.querySelector('.info-tip'));
    if (info.left - refresh.right < 8 && refresh.top - info.bottom < 8)
      issues.add('overview action spacing');
  }
  const key = (e) => e.id || e.classList[0] || e.localName;
  const visible = (e) =>
    rect(e).width > 0 &&
    rect(e).height > 0 &&
    e.checkVisibility({ visibilityProperty: true }) &&
    !e.closest(
      '.leaflet-container,[hidden],.mobile-nav,.sidebar,.topbar,.reveal-secret,#menu-toggle,.developer-footer'
    ) &&
    (!e.closest('details:not([open])') || e.matches('details:not([open]) > summary'));
  if (document.documentElement.scrollWidth > innerWidth + 1) issues.add('horizontal overflow');
  if (document.querySelector('button button')) issues.add('nested button');
  for (const group of document.querySelectorAll('.data-exchange,.map-tool-actions,.file-actions')) {
    const buttons = [...group.querySelectorAll(':scope > button')].filter(visible);
    for (const [i, button] of buttons.entries()) {
      for (const other of buttons.slice(i + 1)) {
        const a = rect(button),
          b = rect(other);
        if (
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 5 &&
          (Math.abs(a.top - b.top) > 1 || Math.abs(a.bottom - b.bottom) > 1)
        )
          issues.add('button alignment ' + key(group));
      }
    }
  }
  const controls = [...document.querySelectorAll('button,a[href],summary,input,select,textarea')].filter(
    visible
  );
  for (const el of controls) {
    const r = rect(el);
    if (r.left < -1 || r.right > innerWidth + 1)
      issues.add('edge ' + key(el.parentElement) + ' ' + key(el));
    if (
      !el.closest('#dash-cards') &&
      el.matches('button,summary,a') &&
      el.scrollWidth > el.clientWidth + 2 &&
      el.clientWidth
    )
      issues.add('clip ' + key(el.parentElement) + ' ' + key(el));
  }
  for (const [i, a] of controls.entries()) {
    for (const b of controls.slice(i + 1)) {
      if (a.contains(b) || b.contains(a) || a.closest('dialog') !== b.closest('dialog')) continue;
      const x = rect(a),
        y = rect(b);
      if (
        Math.min(x.right, y.right) - Math.max(x.left, y.left) > 4 &&
        Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 4
      )
        issues.add('overlap ' + key(a) + ' ' + key(b));
    }
  }
  for (const grid of document.querySelectorAll('main *')) {
    if (!visible(grid) || getComputedStyle(grid).display !== 'grid') continue;
    const rows = new Map();
    for (const card of [...grid.children].filter(visible)) {
      const y = Math.round(rect(card).top);
      const id = y + ' ' + card.localName;
      const items = [
        ...card.querySelectorAll(
          'button,input,select,iframe,summary,progress,#stock-list > button > span,strong,a,h2,small'
        ),
      ].filter(visible);
      const prev = rows.get(id);
      if (prev && prev.length === items.length)
        items.forEach((e, i) => {
          if (prev[i].localName === e.localName && Math.abs(rect(e).top - rect(prev[i]).top) > 2)
            issues.add('row ' + key(grid) + ' ' + key(e));
        });
      rows.set(id, items);
    }
  }
  return [...issues];
}
