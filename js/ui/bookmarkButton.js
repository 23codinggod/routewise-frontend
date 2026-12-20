import { bookmarks } from '../state/bookmarks.js';
import { memberToggle } from './memberToggle.js';

export function bookmarkButton(entry, { className, text, signal }) {
  return memberToggle({
    list: bookmarks,
    item: entry,
    className: `bookmark ${className}`,
    label: `Bookmark: ${entry.title}`,
    text,
    titles: { add: 'Bookmark this entry', remove: 'Remove this bookmark' },
    messages: { added: 'Bookmarked.', removed: 'Bookmark removed.' },
    signal,
  });
}
