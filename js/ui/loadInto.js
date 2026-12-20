import { ApiError } from '../api/client.js';
import { h } from './dom.js';
import { statusPanel } from './statusPanel.js';

// Shows a skeleton, then the content, or an error with a retry button.
export async function loadInto(container, { load, skeleton, show, signal }) {
  const retry = () => loadInto(container, { load, skeleton, show, signal });

  container.setAttribute('aria-busy', 'true');
  container.replaceChildren(...skeleton());
  try {
    const data = await load();
    if (signal.aborted) return;
    container.replaceChildren(...show(data));
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (signal.aborted) return;
    container.replaceChildren(statusPanel({
      title: 'This did not load',
      text: error.message,
      action: h('button', { class: 'button button--primary', type: 'button', onclick: retry }, 'Try again'),
    }));
  }
  container.removeAttribute('aria-busy');
}
