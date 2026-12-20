import { features } from '../landing/features.js';
import { hero } from '../landing/hero.js';
import { journeySearch } from '../landing/journeySearch.js';
import { network } from '../landing/network.js';
import { steps } from '../landing/steps.js';
import { h } from '../ui/dom.js';

export function render({ signal }) {
  return {
    title: 'Tro-tro, taxi and bus fares in Accra',
    element: h('div', { class: 'landing' },
      hero(signal),
      steps(),
      network(signal),
      features(signal),
      journeySearch()),
  };
}
