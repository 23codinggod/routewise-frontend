import { savedRoutes } from '../state/savedRoutes.js';
import { journeyName } from './format.js';
import { memberToggle } from './memberToggle.js';

export function saveButton(route, signal) {
  const name = journeyName(route);
  return memberToggle({
    list: savedRoutes,
    item: route,
    className: 'punch punch--button',
    label: `Save ${name}`,
    titles: { add: 'Save this route', remove: 'Remove from saved routes' },
    messages: { added: `Saved ${name}.`, removed: `Removed ${name} from your saved routes.` },
    signal,
  });
}
