import { h } from './dom.js';
import { icon } from './icon.js';

const STORAGE_KEY = 'routewise-theme';
const deviceDark = matchMedia('(prefers-color-scheme: dark)');

function otherTheme() {
  const current = document.documentElement.dataset.theme ?? (deviceDark.matches ? 'dark' : 'light');
  return current === 'dark' ? 'light' : 'dark';
}

export function themeToggle() {
  const button = h('button', { class: 'icon-button theme-toggle', type: 'button', onclick: switchTheme });

  function describeButton() {
    button.setAttribute('aria-label', `Switch to ${otherTheme()} theme`);
    button.replaceChildren(icon(otherTheme() === 'dark' ? 'moon' : 'sun'));
  }

  function switchTheme() {
    const theme = otherTheme();
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // With storage blocked, the choice still lasts until the page is closed.
    }
    describeButton();
  }

  deviceDark.addEventListener('change', describeButton);
  describeButton();
  return button;
}
