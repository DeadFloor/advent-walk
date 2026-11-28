// Gathers what the participant wrote, stop by stop in walk order. Pure: no DOM, no storage, no network.
import { GROUPS } from './content.js';
import { STOPS } from './route-data.js';

export const WALK_ORDER = ['SJVS', 'SPP', 'CGS'];

// notes: { SJVS: '...', SPP: '...', CGS: '...' } (one free-text note per stop, as saved by the app)
export function gather(notes) {
  return WALK_ORDER
    .map(id => ({ id, name: STOPS.find(s => s.id === id).name, group: GROUPS[id], note: (notes && notes[id]) || '' }))
    .filter(e => e.note.trim().length > 0); // a stop with no notes is skipped silently
}

// Plain text for "Copy my reflections": stop name, its questions, then the notes (line breaks kept).
export function toPlainText(notes) {
  const items = gather(notes);
  if (!items.length) return '';
  const out = ['My reflections: Following the Star', ''];
  for (const e of items) {
    out.push(e.name, e.group.title);
    e.group.questions.forEach((q, i) => out.push(`${i + 1}. ${q.text}`));
    out.push('', 'My notes:', e.note.replace(/\s+$/, ''), '', '');
  }
  return out.join('\n').replace(/\n+$/, '\n');
}

// Appends an afterthought to an existing note without ever losing what was there.
export const AFTERTHOUGHT_SEPARATOR = '\n\n\u2014 Afterthought \u2014\n';
export function appendAfterthought(note, text) {
  const add = (text || '').trim();
  if (!add) return note || '';
  const had = note || '';
  return had.trim() ? had + AFTERTHOUGHT_SEPARATOR + add : add;
}
