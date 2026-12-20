import { flagReport, getReportsForReview, unflagReport } from '../../api/admin.js';
import { ApiError } from '../../api/client.js';
import { adminTabs } from '../../ui/adminTabs.js';
import { h } from '../../ui/dom.js';
import { createForm } from '../../ui/form.js';
import { textAreaField } from '../../ui/formField.js';
import { journeyName, modeLabel, timeAgo } from '../../ui/format.js';
import { icon } from '../../ui/icon.js';
import { reportBadge } from '../../ui/reportBadge.js';
import { reviewList } from '../../ui/reviewList.js';
import { statusPanel } from '../../ui/statusPanel.js';
import { showToast } from '../../ui/toast.js';
import { flagRules } from '../../validation/rules.js';

// The most the API gives in one answer.
const REPORTS_LOADED = 100;

const FLAG_FILTER = {
  name: 'flagged',
  legend: 'Show',
  options: [
    { value: 'all', label: 'All' },
    { value: 'false', label: 'Not flagged' },
    { value: 'true', label: 'Flagged' },
  ],
};

const EMPTY = {
  all: { title: 'No reports yet', text: 'Reports appear here as soon as commuters post them.' },
  false: { title: 'No unflagged reports', text: 'Commuters see no delay reports at the moment.' },
  true: { title: 'Nothing is flagged', text: 'Flag a report that is wrong and it is hidden from commuters.' },
};

// The name is missing when the account has been deleted.
const by = (name) => (name ? ` by ${name}` : '');

function reportDesk(report, { replaceWith }) {
  const name = journeyName(report);
  const message = h('div', { role: 'alert' });
  const desk = h('div', { class: 'review-item__desk' });
  const flagButton = h('button', {
    class: 'button', type: 'button', 'aria-label': `Flag as inaccurate: ${name}`, onclick: openForm,
  }, 'Flag as inaccurate');
  const unflagButton = h('button', {
    class: 'button', type: 'button', 'aria-label': `Unflag: ${name}`, onclick: unflag,
  }, 'Unflag');

  function showActions() {
    if (!report.flag) {
      desk.replaceChildren(flagButton);
      return;
    }
    desk.replaceChildren(
      h('p', {}, h('span', { class: 'review-item__label review-item__label--signal' }, 'Hidden from commuters'),
        report.flag.reason),
      h('p', { class: 'muted small tabular' }, `Flagged ${timeAgo(report.flag.flaggedAt)}${by(report.flag.flaggedBy)}`),
      message,
      unflagButton);
  }

  function openForm() {
    const form = createForm({
      fields: [textAreaField({
        name: 'reason', label: 'Why is it inaccurate?', hint: 'Only admins see the reason.', maxlength: 280,
      })],
      rules: flagRules,
      submitLabel: 'Flag report',
      busyLabel: 'Flagging',
      async onSubmit({ reason }) {
        replaceWith(await flagReport(report.id, reason));
        showToast('Flagged. Commuters no longer see it.');
      },
      onCancel() {
        showActions();
        flagButton.focus();
      },
    });
    form.setAttribute('aria-label', `Flag the report on ${name}`);
    desk.replaceChildren(form);
    form.querySelector('textarea').focus();
  }

  async function unflag() {
    unflagButton.disabled = true;
    message.replaceChildren();
    try {
      await unflagReport(report.id);
      replaceWith({ ...report, flag: null });
      showToast('Unflagged. Commuters can see it again.');
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      message.replaceChildren(h('p', { class: 'form-message' }, icon('alert'), error.message));
      unflagButton.disabled = false;
      unflagButton.focus();
    }
  }

  showActions();
  return [
    h('div', { class: 'review-item__report' },
      h('h2', {}, name),
      reportBadge(report),
      report.note && h('p', { class: 'report__note' }, report.note),
      h('p', { class: 'muted small tabular' },
        `${modeLabel(report.mode)}, ${timeAgo(report.createdAt)}${by(report.reporterName)}`)),
    desk,
  ];
}

export function render({ query, signal }) {
  return {
    title: 'Check reports',
    element: h('div', { class: 'container page page--admin' },
      adminTabs('#/admin/reports'),
      h('div', { class: 'page-header' },
        h('h1', {}, 'Check reports'),
        h('p', { class: 'lead' },
          `The latest ${REPORTS_LOADED} delay reports, newest first. Flag a wrong one to hide it from commuters.`)),
      reviewList({
        path: '#/admin/reports',
        filter: FLAG_FILTER,
        query,
        load: (flagged) => getReportsForReview({ flagged: flagged === 'all' ? '' : flagged, limit: REPORTS_LOADED }),
        fits: (report, flagged) => flagged === 'all' || Boolean(report.flag) === (flagged === 'true'),
        countLabel: (count) => `${count} ${count === 1 ? 'report' : 'reports'}`,
        showItem: reportDesk,
        skeleton: () => Array.from({ length: 4 }, () =>
          h('div', { class: 'skeleton skeleton--report', 'aria-hidden': 'true' })),
        showEmpty: (flagged) => statusPanel(EMPTY[flagged]),
        signal,
      })),
  };
}
