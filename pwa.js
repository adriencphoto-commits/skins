/* Installation, mises à jour et partage de fichiers de l'application installée */
(() => {
  const $ = i => document.getElementById(i);
  const ls = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v) } catch (e) { return null } };
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // Sur iPhone et iPad, la feuille de partage enregistre l'image dans Photos ou Fichiers
  window.PWAshare = (filename, data, msg) => {
    if (!ios || !navigator.canShare) return false;
    const f = new File([data], filename, { type: data.type });
    if (!navigator.canShare({ files: [f] })) return false;
    navigator.share({ files: [f] }).then(() => { msg.textContent = 'Fichier transmis.' }, e => { msg.textContent = e.name === 'AbortError' ? 'Partage annulé.' : 'Le partage n\'a pas abouti.' });
    return true;
  };

  const bar = $('pwabar'), txt = $('pwatxt'), go = $('pwago');
  let act = null;
  const show = (t, label, fn, key) => { txt.textContent = t; go.textContent = label || ''; go.hidden = !label; act = fn; bar.dataset.key = key || ''; bar.hidden = false };
  go.onclick = () => act && act();
  $('pwax').onclick = () => { if (bar.dataset.key) ls(bar.dataset.key, '1'); bar.hidden = true };

  // Installation
  let ask = null;
  const install = async () => {
    if (ask) { const p = ask; ask = null; bar.hidden = true; p.prompt(); await p.userChoice; $('pwabox').hidden = true; return }
    $('pwahow').hidden = false;
  };
  $('pwabtn').onclick = install;
  if (!installed) {
    addEventListener('beforeinstallprompt', e => {
      e.preventDefault(); ask = e; $('pwabox').hidden = false;
      if (!ls('skins.noinstall')) show('Garde l\'atelier sur ton écran d\'accueil, même sans connexion.', 'Installer', install, 'skins.noinstall');
    });
    if (ios) {
      $('pwabox').hidden = false; $('pwahow').hidden = false; $('pwabtn').hidden = true;
      if (!ls('skins.noinstall')) show('Pour l\'installer : bouton Partager, puis « Sur l\'écran d\'accueil ».', '', null, 'skins.noinstall');
    }
  }
  addEventListener('appinstalled', () => { bar.hidden = true; $('pwabox').hidden = true });

  // Fonctionnement hors ligne et mises à jour
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    let done = false;
    const chk = $('vchk');
    let next = null;
    let used = false;
    for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { used = true }, { capture: true, once: true });
    const apply = () => { chk.disabled = true; chk.textContent = 'Mise à jour…'; setTimeout(() => next.postMessage('maj'), 700) };
    // À l'ouverture, la nouvelle version s'installe seule. Si un dessin est commencé, rien ne bouge : elle attend le prochain lancement ou le bouton de Fichiers
    const ready = w => { next = w; chk.hidden = false; chk.className = 'btn y cut'; chk.textContent = 'Mettre à jour maintenant'; if (!used) w.postMessage('maj') };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done) { done = true; location.reload() } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
      if (r.waiting && had) ready(r.waiting);
      chk.hidden = false;
      const idle = () => { if (!next) chk.textContent = 'Chercher une mise à jour' };
      chk.onclick = async () => {
        if (next) return apply();
        chk.textContent = 'Recherche…';
        try {
          await r.update();
          if (r.waiting) ready(r.waiting);
          else if (r.installing) { chk.textContent = 'Téléchargement…'; setTimeout(idle, 30000) }
          else { chk.textContent = 'Tu as la dernière version'; setTimeout(idle, 4000) }
        } catch (e) { chk.textContent = 'Pas de connexion, réessaie plus tard'; setTimeout(idle, 4000) }
      };
      r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w) }) });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}) });
    }).catch(() => {});
  }
  // Demande au navigateur de ne pas effacer les créations quand la place manque
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
