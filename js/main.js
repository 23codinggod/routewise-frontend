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
