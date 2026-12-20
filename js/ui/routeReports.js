import { getLatestReports } from '../api/reports.js';
import { loginAddress } from '../router.js';
import { getUser } from '../state/session.js';
import { h } from './dom.js';
import { icon } from './icon.js';
import { loadInto } from './loadInto.js';
import { reportForm } from './reportForm.js';
import { reportList } from './reportList.js';
import { showToast } from './toast.js';

const REPORT_COUNT = 5;

export function routeReports(routeId, signal) {
  const formArea = h('div', { class: 'report-form' });
  const list = h('div', {});
  const openButton = h('button', { class: 'button button--primary', type: 'button', onclick: openForm },
    icon('plus'), 'Report a delay');
  let reports = [];

  function showReports() {
    return [reports.length > 0
      ? reportList(reports)
      : h('p', { class: 'muted' }, 'Nobody has reported on this route yet.')];
  }

  function openForm() {
    const form = reportForm(routeId, { onPosted: showPosted, onCancel: closeForm });
    formArea.replaceChildren(form);
    form.querySelector('input').focus();
  }

  function closeForm() {
    formArea.replaceChildren(openButton);
    openButton.focus();
  }

  function showPosted(report) {
    reports = [report, ...reports].slice(0, REPORT_COUNT);
    list.replaceChildren(...showReports());
    closeForm();
    showToast('Your report is posted.');
  }

  formArea.append(getUser()
    ? openButton
    : h('a', { class: 'button', href: loginAddress(location.hash) }, 'Log in to report a delay'));

  loadInto(list, {
    load: () => getLatestReports({ routeId, limit: REPORT_COUNT }),
    skeleton: () => [h('div', { class: 'skeleton skeleton--report', 'aria-hidden': 'true' })],
    show(latest) {
      reports = latest;
      return showReports();
    },
    signal,
  });

  return h('section', {}, h('h2', {}, 'Latest reports'), formArea, list);
}
