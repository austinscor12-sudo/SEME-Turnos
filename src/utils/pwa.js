let eventoInstalacion = null;
const listeners = new Set();

function notificar() {
  listeners.forEach((fn) => fn());
}

export function iniciarPWA() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => { /* sin soporte */ });
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    eventoInstalacion = e;
    notificar();
  });

  window.addEventListener('appinstalled', () => {
    eventoInstalacion = null;
    notificar();
  });
}

export function onCambioPWA(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function esAppInstalada() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

export function esIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export async function instalarApp() {
  if (esAppInstalada()) return 'instalada';
  if (eventoInstalacion) {
    eventoInstalacion.prompt();
    const { outcome } = await eventoInstalacion.userChoice;
    eventoInstalacion = null;
    notificar();
    return outcome === 'accepted' ? 'aceptada' : 'cancelada';
  }
  return esIOS() ? 'ios' : 'manual';
}