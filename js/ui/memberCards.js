import { loadInto } from './loadInto.js';

// Shows one card for each item of a user's own list, and takes a card away as soon as its item is
// removed.
export function showMemberCards(container, { list, load, skeleton, showCard, showEmpty, signal }) {
  const cards = new Map();

  loadInto(container, {
    load,
    skeleton,
    show(items) {
      for (const item of items) cards.set(item.id, showCard(item));
      return cards.size > 0 ? [...cards.values()] : [showEmpty()];
    },
    signal,
  });

  list.onChange(async () => {
    const keptIds = new Set((await list.load()).map(({ id }) => id));
    for (const [id, card] of cards) {
      if (keptIds.has(id)) continue;
      const neighbour = card.nextElementSibling ?? card.previousElementSibling;
      card.remove();
      cards.delete(id);
      // The button that had the focus is gone, so the keyboard moves on to the next card.
      neighbour?.querySelector('button').focus();
    }
    if (cards.size === 0) {
      container.replaceChildren(showEmpty());
      container.querySelector('a').focus();
    }
  }, signal);
}
