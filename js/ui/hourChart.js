import { h, svg } from './dom.js';

const HOURS = 24;
const PLOT_HEIGHT = 200;
// Room above the tallest bar for its number.
const HEADROOM = 28;
const BAR_SHARE = 0.68;

function clock(hour) {
  return `${hour % 12 || 12}${hour % 24 < 12 ? 'am' : 'pm'}`;
}

function hourRange(hour) {
  return `${clock(hour)} to ${clock(hour + 1)}`;
}

function countOf(reports) {
  return `${reports} ${reports === 1 ? 'report' : 'reports'}`;
}

function describe({ hour, reports, averageDelayMinutes }) {
  if (reports === 0) return `${hourRange(hour)}: no reports`;
  return `${hourRange(hour)}: ${countOf(reports)}, ${averageDelayMinutes} min delay on average`;
}

function summarise(hours, most) {
  const busiest = hours.filter(({ reports }) => reports === most);
  return busiest.length === 1
    ? `The busiest hour is ${hourRange(busiest[0].hour)}, with ${countOf(most)}.`
    : `${busiest.length} hours share the most reports, with ${countOf(most)} each.`;
}

const percent = (share) => `${share * 100}%`;

function drawHour(row, most, onPoint) {
  const height = (row.reports / most) * (PLOT_HEIGHT - HEADROOM);
  return svg('g', { class: 'hour-chart__hour', onpointerenter: () => onPoint(row) },
    // The whole column reacts, because a thin bar is hard to point at.
    svg('rect', {
      class: 'hour-chart__column', x: percent(row.hour / HOURS), y: 0, width: percent(1 / HOURS), height: PLOT_HEIGHT,
    }),
    // The bar runs on below the edge of the drawing, so only its top corners look round.
    row.reports > 0 && svg('rect', {
      class: 'hour-chart__bar',
      x: percent((row.hour + (1 - BAR_SHARE) / 2) / HOURS),
      y: PLOT_HEIGHT - height,
      width: percent(BAR_SHARE / HOURS),
      height: height + 4,
      rx: 4,
    }),
    row.reports === most && svg('text', {
      class: 'hour-chart__value', x: percent((row.hour + 0.5) / HOURS), y: PLOT_HEIGHT - height - 8, 'text-anchor': 'middle',
    }, row.reports));
}

function hourTable(hours) {
  return h('details', { class: 'hour-chart__table' },
    h('summary', {}, 'Show as a table'),
    h('table', { class: 'tabular' },
      h('caption', { class: 'visually-hidden' }, 'Delay reports by hour of the day, Accra time'),
      h('thead', {}, h('tr', {},
        h('th', { scope: 'col' }, 'Hour'),
        h('th', { scope: 'col' }, 'Reports'),
        h('th', { scope: 'col' }, 'Average delay'))),
      h('tbody', {}, hours.map(({ hour, reports, averageDelayMinutes }) => h('tr', {},
        h('th', { scope: 'row' }, hourRange(hour)),
        h('td', {}, reports),
        h('td', {}, reports === 0 ? 'None' : `${averageDelayMinutes} min`))))));
}

// One bar for each hour of the day. Screen readers get the sentence and the table instead.
export function hourChart(hours) {
  const most = Math.max(...hours.map(({ reports }) => reports));
  const summary = summarise(hours, most);
  const readout = h('p', { class: 'hour-chart__readout tabular' }, summary);
  const plot = svg('svg', {
    class: 'hour-chart__plot',
    width: '100%',
    height: PLOT_HEIGHT,
    'aria-hidden': 'true',
    onpointerleave() { readout.textContent = summary; },
  }, hours.map((row) => drawHour(row, most, (pointed) => { readout.textContent = describe(pointed); })));

  return h('div', { class: 'hour-chart' },
    readout,
    plot,
    h('div', { class: 'hour-chart__axis tabular', 'aria-hidden': 'true' },
      hours.filter(({ hour }) => hour % 3 === 0).map(({ hour }) => h('span', {}, clock(hour)))),
    hourTable(hours));
}
