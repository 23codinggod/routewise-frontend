import { getUser } from '../state/session.js';
import { h } from './dom.js';
import { formatFare, modeLabel } from './format.js';
import { icon } from './icon.js';
import { reportBadge } from './reportBadge.js';
import { saveButton } from './saveButton.js';

const STATUSES = {
  pending: { label: 'Waiting for review', badge: 'badge--yellow', icon: 'clock' },
  approved: { label: 'Approved', badge: '', icon: 'check' },
  rejected: { label: 'Not approved', badge: 'badge--signal', icon: 'close' },
};

export function journey({ origin, destination, mode }) {
  return h('span', { class: `journey journey--${mode}` },
    h('span', { class: 'journey__stop' }, origin.name),
    h('span', { class: 'visually-hidden' }, ' to '),
    h('span', { class: 'journey__stop' }, destination.name));
}

function statusBadge(status) {
  const { label, badge, icon: iconName } = STATUSES[status];
  return h('span', { class: `badge ${badge}` }, icon(iconName), label);
}

function stub(route, control) {
  return h('div', { class: 'ticket__stub' },
    control,
    h('p', { class: 'ticket__fare tabular' },
      h('span', { class: 'ticket__currency' }, 'GH₵'), formatFare(route.fareGhs)));
}

function facts(route) {
  return h('p', { class: 'ticket__facts' },
    h('span', {}, icon(route.mode), modeLabel(route.mode)),
    h('span', { class: 'tabular' }, icon('clock'), `${route.travelMinutes} min`));
}

export function routeTicket(route, { heading = 'h3', delay, signal }) {
  return h('article', { class: 'ticket ticket--link' },
    h('div', { class: 'ticket__paper' },
      h('div', { class: 'ticket__main' },
        h(heading, { class: 'ticket__title' }, h('a', { href: `#/routes/${route.id}` }, journey(route))),
        delay && reportBadge(delay),
        facts(route)),
      stub(route, getUser() && saveButton(route, signal))));
}

export function largeTicket(route, signal) {
  return h('article', { class: 'ticket ticket--large' },
    h('div', { class: 'ticket__paper' },
      h('div', { class: 'ticket__main' },
        h('h1', { class: 'ticket__title' }, journey(route)),
        facts(route)),
      stub(route, getUser() && saveButton(route, signal))));
}

// Approved entries have their hole punched, like a ticket the mate has checked.
export function contributionTicket(route, { heading = 'h2' } = {}) {
  const isPunched = route.status === 'approved';
  return h('article', { class: `ticket ticket--${route.status}` },
    h('div', { class: 'ticket__paper' },
      h('div', { class: 'ticket__main' },
        statusBadge(route.status),
        h(heading, { class: 'ticket__title' },
          isPunched ? h('a', { href: `#/routes/${route.id}` }, journey(route)) : journey(route)),
        facts(route)),
      stub(route, h('span', { class: `punch ${isPunched ? 'punch--done' : ''}` }, isPunched && icon('check')))));
}
