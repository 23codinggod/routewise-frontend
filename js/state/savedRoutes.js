import { getSavedRoutes, saveRoute, unsaveRoute } from '../api/me.js';
import { createMemberList } from './memberList.js';

export const savedRoutes = createMemberList({ fetchItems: getSavedRoutes, add: saveRoute, remove: unsaveRoute });
