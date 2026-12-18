import { followThrough } from './follow-through.js';
import { foundations } from './foundations.js';
import { goodwill, inquiry } from './attention.js';
import { transfer, depth } from './depth.js';
import { reading, movement, resonance, walking, whole } from './applied.js';

const videos = {
  1: 'AdL9Yd0lB_k',
  5: 'vV0lxsAWp0c',
  3: 'qsE_XxfFQ0w',
  6: 'quJgxBZoNfc',
  9: 'SkQW3e0SOu8',
  11: 'IXWB60QaAVA',
  16: 'TIXdtrSk5RQ',
  21: 'A_3p0cMsSn0',
  26: '0SnhiF4fYTY',
  31: 'oszQ5QL11W8',
  36: 'O8rZNE0hVyA',
  45: 'j_dUgJCja48',
  55: 'OWiANJeO_yc',
  59: '7r4nA5fBTzQ',
  65: 'H9-OOklMJCY',
  74: 'XEwIXVhK3p4',
  82: 'pBn_Sqv5N_g',
  84: '9iptXZW3JD8',
  85: 'BMqbW0M6VUw',
  91: 'fE0A5zHzAms',
};
export const source = ([day, time]) =>
  'https://www.youtube.com/watch?v=' + videos[day] + '&t=' + time + 's';

const chapters = [
  ['Steady attention', foundations],
  ['Caring for others', goodwill],
  ['Investigating distractions', inquiry],
  ['Everyday decisions', transfer],
  ['Observation and goodwill', depth],
  ['Reflective reading', reading],
  ['Standing and seated movement', movement],
  ['Sound and silence', resonance],
  ['Walking', walking],
  ['A complete routine', whole],
];
export const course = chapters
  .flatMap(([chapter, skills]) =>
    skills.flatMap((lesson) => [
      { ...lesson, chapter },
      ...(followThrough[lesson.key] ?? []).map((next) => ({ ...next, chapter, newForm: true })),
    ]),
  )
  .map((l, index) => ({ ...l, index, source: source(l.source) }));
