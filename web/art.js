// Small ink illustrations for the different parts of a sit.
const drawings = {
  stones: [
    '#e9ebdd',
    '#45665b',
    `
    <path fill="#eef0df" d="M22 51c1-5 9-9 19-9 10 0 17 4 17 9 0 4-9 5-18 5s-19-1-18-5Z"/>
    <path fill="#a8bc9e" d="M26 38c0-4 7-8 15-8 6 0 12 3 12 6 1 6-8 7-14 7-9 0-14-2-13-5Z"/>
    <path fill="#faf6e5" d="M35 25c0-4 5-7 9-7s6 3 6 6c0 5-7 6-10 6-4 0-6-2-5-5Z"/>
    <path d="M28 52q13 3 26-1M16 58h45M32 39q7 2 10 1M17 53l-2-3m45-3 3-4m-4 1v-4"/>`,
  ],
  tree: [
    '#e7eddd',
    '#44614a',
    `
    <path fill="#b7c7a8" stroke="none" d="M16 37Q8 31 23 24l10-6 5-4 10 5 9 8 7 7-8 8-15-4-18 3Z"/>
    <path d="M17 39q-7-3-1-7-1-6 6-6 0-8 8-6 4-8 10-4 6-4 10 3 9-1 8 8 6 1 5 6 7 5-2 7-5 3-12-1-10 2-14-1-6 5-10 1-5 3-8 0Z"/>
    <path d="M34 54c6-5 4-22 6-32m6 32c-7-5-4-16-4-19l10-9M40 40 26 27m7 7-9 1m22-5 1-7m-4 17 10-6 5 1M40 48c-4 8-11 5-15 11m15-8v10m2-10c4 6 9 3 13 8m-35-6q6-2 13-1m13 0 13 1"/>`,
  ],
  wave: [
    '#e0edeb',
    '#3c6f72',
    `
    <path fill="#f6f6ed" d="M12 48c18 2 19-26 37-26 11 0 16 6 16 13-6-7-14-4-14 2s7 11 17 10c-9 8-18 6-26 4s-14 10-30 2"/>
    <path fill="#9bc7c3" d="M13 52c21 0 21-27 39-26-11 4-8 20 2 22-8 2-13-3-19 0s-15 9-22 4Z"/>
    <path d="M25 53c7 0 13-19 18-21m-8 26c11-8 13 3 28-3M15 42q11-1 16-13M16 37l4-2M33 22l3-3"/>`,
  ],
  leaf: [
    '#f4e9d6',
    '#836a42',
    `
    <path fill="#e1c995" d="M23 49C17 28 44 23 57 15c1 15-1 47-30 38Z"/>
    <path fill="#fff4de" d="M23 49C17 28 44 23 57 15 48 30 27 44 23 49Z"/>
    <path d="M17 61Q28 42 47 30m-7 6V25m-7 19V33m-5 17 18-5m-6-8 11-3M21 56c-6 0-7-4-9-9 6 0 8 4 9 9Z"/>`,
  ],
  peak: [
    '#e3e9e8',
    '#3e635f',
    `
    <circle cx="51" cy="24" r="7" fill="#daa366" stroke="none"/>
    <path fill="#a3bdb4" d="m13 50 13-18 6 6 8-13 13 19 5-7 10 14Z"/>
    <path fill="#f4f4ea" d="M21 51 40 25l18 26M32 37l6-3 4 4 2-3 5 4M16 55h46m-37 4h14m6 0h9M14 28l4 2 4-3m-1-5 3 1 3-2"/>`,
  ],
  sun: [
    '#f6e7d5',
    '#956436',
    `
    <path fill="#eeb775" d="M24 44a16 16 0 1 1 32 0Z"/>
    <path d="M12 44h56m-47 6h37m-28 5h20m-15 5h10M40 21v-6m-11 9-3-5m25 5 3-5M20 32l-6-3m46 3 6-3M17 39h-5m51 0h5"/>`,
  ],
  flower: [
    '#f2e3d9',
    '#945643',
    `
    <path fill="#ecb099" d="M40 52Q20 33 40 16q20 18 0 36Z"/>
    <path fill="#fbebd8" d="M40 53Q19 50 20 26q20 6 20 27Zm0 0q21-3 20-27-20 6-20 27Z"/>
    <path d="M40 53C25 62 15 49 11 36q10 1 16 6m13 11c15 9 25-4 29-17-10 1-12 4-16 6M21 60h38"/>`,
  ],
  bell: [
    '#f6e7d5',
    '#865e39',
    `
    <path fill="#f0c991" d="M17 36h46q-2 20-23 20T17 36Z"/>
    <path d="M19 41h42M30 59h20M26 47q3 4 10 5M27 30l-4-5m14 3-1-7m10 12 14-19 4 3-12 16"/>`,
  ],
  walk: [
    '#e3eadf',
    '#48614e',
    `
    <path d="M13 52 27 32l12 11 8-10 15 16M26 58c14-13 30 2 22-10-3-4 1-5 5-5M12 58h19m13 0h19"/>
    <circle cx="43" cy="23" r="7" fill="#eeb775" stroke="none"/>`,
  ],
};
export function art(key, size = 76) {
  const [wash, ink, d] = drawings[key] || drawings.stones;
  return `<svg aria-hidden="true" class="art" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none">
    <circle cx="40" cy="40" r="39" fill="${wash}"/><g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">${d}</g></svg>`;
}
