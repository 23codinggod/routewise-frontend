import { API_BASE_URL } from './config.js';
import { startRouter } from './router.js';
import { mountFooter } from './ui/footer.js';
import { mountNav } from './ui/nav.js';
import { mountWakingNotice } from './ui/wakingNotice.js';

mountNav(document.getElementById('site-header'));
mountFooter(document.getElementById('site-footer'));
mountWakingNotice(document.getElementById('waking-notice'));

// The router reads the part after #, so the skip link has to move focus without changing it.
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  document.getElementById('main').focus();
});

startRouter();

// Keeps the safety guide readable without a connection.
window.addEventListener('load', () => {
  navigator.serviceWorker?.register(`sw.js?api=${encodeURIComponent(API_BASE_URL)}`).catch(() => {
    // Some private windows refuse it. The site works the same, only not offline.
  });
});
