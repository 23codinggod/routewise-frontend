import { createGuideEntry, deleteGuideEntry, updateGuideEntry } from '../../api/admin.js';
import { getGuide } from '../../api/guide.js';
import { adminTabs } from '../../ui/adminTabs.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { h } from '../../ui/dom.js';
import { createForm } from '../../ui/form.js';
import { selectField, textAreaField, textField } from '../../ui/formField.js';
import { categoryIcon } from '../../ui/guideCard.js';
import { icon } from '../../ui/icon.js';
import { loadInto } from '../../ui/loadInto.js';
import { statusPanel } from '../../ui/statusPanel.js';
import { showToast } from '../../ui/toast.js';
import { guideEntryRules } from '../../validation/rules.js';

// Used to add an entry and, with an existing entry, to edit it.
function entryForm({ entry, categories, name, submitLabel, onSubmit, onCancel }) {
  const form = createForm({
    fields: [
      textField({ name: 'title', label: 'Title', maxlength: 120, autocomplete: 'off', value: entry?.title }),
      selectField({
        name: 'categorySlug',
        label: 'Category',
        value: entry?.category.slug ?? '',
        options: [
          { value: '', label: 'Choose a category' },
          ...categories.map((category) => ({ value: category.slug, label: category.name })),
        ],
      }),
      textAreaField({
        name: 'body', label: 'Advice', hint: 'Say what to do, and why.', maxlength: 5000, rows: 7, value: entry?.body,
      }),
    ],
    rules: guideEntryRules,
    submitLabel,
    busyLabel: 'Saving',
    onSubmit,
    onCancel,
  });
  form.setAttribute('aria-label', name);
  return form;
}

function showEditor({ categories, entries: loadedEntries }, signal) {
  let entries = loadedEntries;
  const addArea = h('div', { class: 'guide-editor__add' });
  const topics = h('div', { class: 'guide__results' });
  const addButton = h('button', { class: 'button button--primary', type: 'button', onclick: openAddForm },
    icon('plus'), 'Add an entry');

  function showEntry(entry) {
    showTopics();
    topics.querySelector(`[data-entry="${entry.id}"]`).focus();
  }

  function entryRow(entry) {
    const row = h('article', { class: 'guide-editor__entry', tabindex: '-1', 'data-entry': entry.id });
    const editButton = h('button', {
      class: 'button', type: 'button', 'aria-label': `Edit ${entry.title}`, onclick: openEditForm,
    }, 'Edit');

    function showText() {
      row.replaceChildren(
        h('h3', {}, entry.title),
        h('p', { class: 'guide-card__start' }, entry.body),
        h('div', { class: 'button-row' },
          editButton,
          h('button', {
            class: 'button button--danger', type: 'button', 'aria-label': `Delete ${entry.title}`, onclick: confirmDeletion,
          }, 'Delete')));
    }

    function openEditForm() {
      row.replaceChildren(entryForm({
        entry,
        categories,
        name: `Edit ${entry.title}`,
        submitLabel: 'Save changes',
        async onSubmit(changes) {
          const updated = await updateGuideEntry(entry.id, changes);
          entries = entries.map((other) => (other.id === entry.id ? updated : other));
          showEntry(updated);
          showToast(`Saved "${updated.title}".`);
        },
        onCancel() {
          showText();
          editButton.focus();
        },
      }));
      row.querySelector('input').focus();
    }

    function confirmDeletion() {
      confirmDialog({
        title: `Delete "${entry.title}"?`,
        text: 'It leaves the guide and the bookmarks of every commuter. This cannot be undone.',
        confirmLabel: 'Delete entry',
        busyLabel: 'Deleting',
        onConfirm: () => deleteGuideEntry(entry.id),
        onDone() {
          entries = entries.filter(({ id }) => id !== entry.id);
          showTopics();
          addArea.querySelector('button, input').focus();
          showToast(`Deleted "${entry.title}".`);
        },
        signal,
      });
    }

    showText();
    return row;
  }

  function showTopics() {
    if (entries.length === 0) {
      topics.replaceChildren(statusPanel({
        title: 'The guide is empty', text: 'Add the first entry. Commuters see it as soon as you save it.',
      }));
      return;
    }
    topics.replaceChildren(...categories.map((topic) => {
      const entriesHere = entries.filter((entry) => entry.category.slug === topic.slug);
      return h('section', { class: 'guide-topic' },
        h('h2', {}, categoryIcon(topic), topic.name),
        h('div', { class: 'guide-editor__entries' }, entriesHere.length > 0
          ? entriesHere.map(entryRow)
          : h('p', { class: 'muted' }, 'No entries in this category yet.')));
    }));
  }

  function openAddForm() {
    addArea.replaceChildren(entryForm({
      categories,
      name: 'Add an entry',
      submitLabel: 'Add entry',
      async onSubmit(entry) {
        const created = await createGuideEntry(entry);
        entries = [...entries, created];
        addArea.replaceChildren(addButton);
        showEntry(created);
        showToast(`Added "${created.title}".`);
      },
      onCancel() {
        addArea.replaceChildren(addButton);
        addButton.focus();
      },
    }));
    addArea.querySelector('input').focus();
  }

  addArea.append(addButton);
  showTopics();
  return [addArea, topics];
}

export function render({ signal }) {
  const content = h('div', {});
  loadInto(content, {
    load: getGuide,
    skeleton: () => [h('div', { class: 'skeleton skeleton--guide', 'aria-hidden': 'true' })],
    show: (guide) => showEditor(guide, signal),
    signal,
  });

  return {
    title: 'Edit the guide',
    element: h('div', { class: 'container page page--admin' },
      adminTabs('#/admin/guide'),
      h('div', { class: 'page-header' },
        h('h1', {}, 'Edit the guide'),
        h('p', { class: 'lead' }, 'Commuters see a change as soon as you save it.')),
      content),
  };
}
