import { bookmarkEntry, getBookmarks, removeBookmark } from '../api/me.js';
import { createMemberList } from './memberList.js';

export const bookmarks = createMemberList({ fetchItems: getBookmarks, add: bookmarkEntry, remove: removeBookmark });
