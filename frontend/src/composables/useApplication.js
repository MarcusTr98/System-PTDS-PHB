import { siteInfo } from '../services/fieldTools.js';
import { initUI } from '../services/ui.js';
import { display, syncAccount } from './useDisplay.js';
import { onMounted, onUnmounted } from 'vue';
async function loadSession() {
  if (new URLSearchParams(location.search).get('guest') !== '1') {
    try {
      const response = await fetch('/api/admin/session', { cache: 'no-store' });
      if (response.ok) return await response.json();
    } catch {
      // Keep the public interface accessible offline.
    }
  }
  return { group: 'public' };
}

export function useApplication() {
  const lifecycle = new AbortController();
  let stopUpdates;
  onUnmounted(() => {
    lifecycle.abort();
    stopUpdates?.();
  });
  onMounted(async () => {
    const [{ refresh }, session] = await Promise.all([
      import('../services/directory.js'),
      loadSession(),
    ]);
    document.body.dataset.group = session.group;
    syncAccount(session);
    if (session.staff) {
      // Only deliberate activity can renew an idle session. Background polls never do.
      let nextCheck = 0;
      async function touch(event) {
        if (!event.isTrusted || document.hidden || !navigator.onLine || Date.now() < nextCheck) return;
        nextCheck = Date.now() + 5 * 60000;
        try {
          const response = await fetch('/api/admin/session', {
            headers: { 'X-HB-Active': '1' },
            cache: 'no-store',
          });
          if (response.ok) {
            const current = await response.json();
            if (current.staff?.login !== session.staff.login || current.group !== session.group)
              location.reload();
            else syncAccount(current);
          }
        } catch {
          nextCheck = Date.now() + 30000;
        }
      }
      for (const event of ['pointerdown', 'keydown'])
        document.addEventListener(event, touch, { passive: true, signal: lifecycle.signal });
    }
    if (session.group === 'command') document.body.dataset.operator = session.staff.login;

    initUI(session);
    document.body.dataset.role = session.staff?.role || '';
    const [{ initDirectory }] = await Promise.all([
      import('../services/catalog.js'),
      import('../services/offline.js'),
    ]);
    await initDirectory(session);
    const [{ loadMapFeatures }, { showPage }] = await Promise.all([
      import('../maps/map-editor.js'),
      import('../services/navigation.js'),
      import('../maps/map-location.js'),
      import('../services/data-exchange.js'),
      ['admin', 'truongban', 'chihuypho'].includes(document.body.dataset.operator)
        ? import('../services/csv-import.js')
        : null,
    ]);

    window.addEventListener(
      'siteinfo',
      ({ detail: { item, site, popup } }) => siteInfo(item, site, popup),
      { signal: lifecycle.signal }
    );
    display.staffArea = session.staff?.area || '';
    display.command = session.group === 'command';
    display.group = session.group;
    if (session.group === 'command')
      window.dispatchEvent(new CustomEvent('commandready', { detail: session.staff.login }));
    window.dispatchEvent(new Event('publicready'));
    showPage();
    if (session.group !== 'public') void loadMapFeatures();
    void refresh();
    if (session.group !== 'public') {
      const { startSituation } = await import('../services/situation.js');
      stopUpdates = startSituation();
    }
    window.addEventListener(
      'pageshow',
      (event) => {
        if (event.persisted) location.reload();
      },
      { signal: lifecycle.signal }
    );

    try {
      const response = await fetch('/api/branding', { signal: lifecycle.signal });
      if (!response.ok) return;
      const { unit, logo, color, demoPin, contestPin, readOnly } = await response.json();
      Object.assign(display, { readOnly, unit, logo, demoPin: demoPin || contestPin });
      if (color) document.documentElement.style.setProperty('--teal', color);
    } catch {}
  });
}
