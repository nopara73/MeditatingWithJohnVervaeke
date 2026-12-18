// A third value of 'learn' marks a reminder. Setup, transitions and the
// core instruction stay in the quieter session. Times are seconds.
export const extra = 'learn';
export function skill(
  key,
  minutes,
  source,
  title,
  practiceTitle,
  aim,
  why,
  practiceAim,
  focus,
  sequence,
  options = {},
) {
  const focusAt = sequence.find(([, name]) => name === focus)?.[0];
  if (focusAt == null) throw new Error('Missing instruction for ' + key);
  return {
    key,
    minutes,
    source,
    title,
    practiceTitle,
    aim,
    why,
    practiceAim,
    hint:
      options.hint ??
      'If you lose your place, follow one breath at your belly. Pick up the exercise with the next cue.',
    focusAt,
    sequence,
    ...options,
  };
}
export const settle = [[14, 'settle']];
export const balance = [...settle, [30, 'centerAgain'], [54, 'centerFeel'], [78, 'breathA', extra]];
export const grounded = [
  ...balance,
  [96, 'pauseRoot', extra],
  [116, 'frontMap'],
  [167, 'backMap'],
  [218, 'coreMap'],
  [269, 'joinRoot'],
];
export const flowing = [...grounded, [302, 'wholeFlow'], [348, 'flowReset', extra]];
// Use the shorter reminders only once all twelve stops have been taught.
export const opening = [
  ...settle,
  [30, 'balanceRecall'],
  [50, 'centerFeel', extra],
  [70, 'frontMap'],
  [109, 'backMap'],
  [148, 'coreMap'],
  [187, 'joinRoot'],
  [214, 'wholeFlow'],
  [251, 'countAnchor'],
  [300, 'freeFocus'],
  [340, 'freeReturn', extra],
];
export const independent = [
  ...settle,
  [30, 'balanceRecall'],
  [54, 'centerFeel', extra],
  [75, 'ownOpen'],
  [112, 'pauseRoot', extra],
  [182, 'rootShort', extra],
  [221, 'ownFlow'],
  [281, 'ownWatch'],
  [329, 'freeReturn', extra],
];
