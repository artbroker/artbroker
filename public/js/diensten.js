(() => {
function revealCertificate() {
    if (location.hash !== '#echtheid-certificaten') return;
    const target = document.getElementById('echtheid-certificaten');
    const panel = target?.closest('details');
    if (!target || !panel) return;
    panel.open = true;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    const localeReady = window.ArtbrokerLanguage?.ready;
    if (localeReady) localeReady.then(() => {
      if (location.hash === '#echtheid-certificaten' && panel.open) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', revealCertificate, { once: true });
  else revealCertificate();
  window.addEventListener('hashchange', revealCertificate);
})();
