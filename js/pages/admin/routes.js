import { getRoutesForReview, removeRoute, updateRoute } from '../../api/admin.js';
import { ApiError } from '../../api/client.js';
import { adminTabs } from '../../ui/adminTabs.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { h } from '../../ui/dom.js';
import { journeyName } from '../../ui/format.js';
import { icon } from '../../ui/icon.js';
import { reviewList } from '../../ui/reviewList.js';
import { routeForm } from '../../ui/routeForm.js';
import { ticketSkeletons } from '../../ui/skeleton.js';
import { statusPanel } from '../../ui/statusPanel.js';
import { contributionTicket } from '../../ui/ticket.js';
import { showToast } from '../../ui/toast.js';

const STATUS_FILTER = {
  name: 'status',
  legend: 'Show',
  options: [
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'all', label: 'All' },
  ],
};

const EMPTY = {
  pending: {
    title: 'Nothing is waiting',
    text: 'Every route has been checked. New ones appear here when commuters add them.',
  },
  approved: { title: 'No approved routes', text: 'Approve a pending route and commuters can find it.' },
  all: { title: 'No routes yet', text: 'Routes appear here when commuters add them.' },
};

function routeDesk(route, { replaceWith, remove }, signal) {
  const name = journeyName(route);
  const message = h('div', { role: 'alert' });
  const desk = h('div', { class: 'review-item__desk' });

  function action(label, onclick, className = '') {
    return h('button', {
      class: `button ${className}`, type: 'button', 'aria-label': `${label} ${name}`, onclick,
    }, label);
  }

  const editButton = action('Edit', openForm);
  const actions = h('div', { class: 'button-row' },
    route.status !== 'approved' && action('Approve', () => decide('approved', 'Approved'), 'button--primary'),
    route.status === 'pending' && action('Reject', () => decide('rejected', 'Rejected')),
    editButton,
    action('Remove', confirmRemoval, 'button--danger'));

  function showActions() {
    desk.replaceChildren(
      h('p', {}, h('span', { class: 'review-item__label' }, 'At peak hours'), route.peakNote),
      message,
      actions);
  }

  async function decide(status, word) {
    for (const button of actions.children) button.disabled = true;
    message.replaceChildren();
    try {
      replaceWith(await updateRoute(route.id, { status }));
      showToast(`${word} ${name}.`);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      message.replaceChildren(h('p', { class: 'form-message' }, icon('alert'), error.message));
      for (const button of actions.children) button.disabled = false;
      actions.firstElementChild.focus();
    }
  }

  function openForm() {
    const form = routeForm({
      route,
      submitLabel: 'Save changes',
      busyLabel: 'Saving',
      async onSubmit(changes) {
        const updated = await updateRoute(route.id, changes);
        replaceWith(updated);
        showToast(`Saved ${journeyName(updated)}.`);
      },
      onCancel() {
        showActions();
        editButton.focus();
      },
    });
    form.setAttribute('aria-label', `Edit ${name}`);
    desk.replaceChildren(form);
    form.querySelector('input').focus();
  }

  function confirmRemoval() {
    confirmDialog({
      title: `Remove ${name}?`,
      text: 'Its delay reports are deleted too, and it leaves the saved routes of every commuter. This cannot be undone.',
      confirmLabel: 'Remove route',
      busyLabel: 'Removing',
      onConfirm: () => removeRoute(route.id),
      onDone() {
        remove();
        showToast(`Removed ${name}.`);
      },
      signal,
    });
  }

  showActions();
  return [contributionTicket(route), desk];
}

export function render({ query, signal }) {
  return {
    title: 'Check routes',
    element: h('div', { class: 'container page page--admin' },
      adminTabs('#/admin/routes'),
      h('div', { class: 'page-header' },
        h('h1', {}, 'Check routes'),
        h('p', { class: 'lead' }, 'Commuters see a route only after you approve it.')),
      reviewList({
        path: '#/admin/routes',
        filter: STATUS_FILTER,
        query,
        load: (status) => getRoutesForReview(status === 'all' ? '' : status),
        fits: (route, status) => status === 'all' || route.status === status,
        countLabel: (count) => `${count} ${count === 1 ? 'route' : 'routes'}`,
        showItem: (route, actions) => routeDesk(route, actions, signal),
        skeleton: () => ticketSkeletons(3),
        showEmpty: (status) => statusPanel(EMPTY[status]),
        signal,
      })),
  };
}
