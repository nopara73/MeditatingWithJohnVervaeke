// Preserve the session IDs and timestamps through 3.5. An old slot number alone
// must never turn a paused sit into one of the new exercises.
import { source } from './curriculum.js';
import { dailyLesson } from './routine.js';
const skills = [
  ['breath', 1, 923],
  ['name', 1, 991],
  ['seat', 1, 645],
  ['scan', 3, 864],
  ['field', 6, 869],
  ['tally', 9, 611],
  ['fresh', 9, 430],
  ['foundation', 9, 2190],
  ['self', 11, 1343],
  ['close', 11, 1480],
  ['stranger', 11, 1552],
  ['friction', 11, 1588],
  ['everyone', 11, 1640],
  ['ask', 16, 756],
  ['sense', 21, 230],
  ['mood', 21, 1028],
  ['change', 21, 1239],
  ['response', 21, 510],
  ['life', 26, 1470],
  ['pass', 31, 585],
  ['space', 31, 607],
  ['observe', 31, 655],
  ['care', 11, 1437],
  ['switch', 36, 592],
];
const recordings = [
  ['Feel your belly move', 2, '14 settle,29 welcome,44 breathA,65 breathB,87 breathC'],
  ['Follow the rise and fall', 2, '14 settle,44 breathA,87 breathC'],
  ['Stay with your breath', 2, '14 settle,28 breathA'],
  ['Name the thought', 3, '14 settle,33 breathA,53 nameA,84 nameB,115 nameC,142 breathC'],
  ['Notice when you drift', 3, '14 settle,33 breathA,53 nameA,84 nameB,142 breathC'],
  ['Find your balance', 4, '14 settle,29 seatA,46 seatB,81 seatC,118 centerFeel,145 breathA,191 reset'],
  ['Feel the weight of your hips', 4, '14 settle,29 seatA,46 seatB,81 seatC,145 breathA,191 reset'],
  [
    'Scan down three lines',
    5,
    '14 settle,30 centre,47 centerFeel,64 scanA,96 release,127 scanB,168 scanC,208 ground,248 breathA',
  ],
  [
    'Trace the three lines',
    5,
    '14 settle,30 centre,64 scanA,96 release,127 scanB,168 scanC,208 ground,248 breathA',
  ],
  [
    'Widen your attention',
    6,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,185 fieldA,230 fieldB,265 fieldC,310 rhythm',
  ],
  [
    'Feel the whole breath',
    6,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,185 fieldA,230 fieldB,265 fieldC',
  ],
  [
    'Count full breaths',
    7,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,185 rhythm,224 tallyA,279 tallyB,327 tallyC,368 tallyB',
  ],
  [
    'Keep the count',
    7,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,185 rhythm,224 tallyA,279 tallyB,368 tallyB',
  ],
  [
    'Compare two breaths',
    8,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,185 rhythm,224 tallyA,278 freshA,319 freshB,363 freshC,418 freshC',
  ],
  [
    'Notice the pace',
    8,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,185 rhythm,224 tallyA,278 freshA,363 freshC,418 freshC',
  ],
  [
    'Put the opening together',
    9,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,367 alert,408 steady,450 quiet',
  ],
  [
    'Follow the opening sequence',
    9,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,367 alert,450 quiet',
  ],
  [
    'Wish yourself well',
    10,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,360 selfA,405 selfB,458 selfRole,502 selfC,548 selfA',
  ],
  [
    'Leave a breath between wishes',
    10,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,360 selfA,405 selfB,458 selfRole,548 selfA',
  ],
  [
    'Picture a friend',
    10,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,354 selfA,407 closeA,450 closeB,489 closeC,542 closeA',
  ],
  [
    'Keep your friend in mind',
    10,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,354 selfA,407 closeA,450 closeB,489 closeC',
  ],
  [
    'Picture a passerby',
    11,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,354 selfA,404 closeA,456 strangerA,501 strangerB,547 strangerC,597 roles',
  ],
  [
    'Wish a stranger well',
    11,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,354 selfA,404 closeA,456 strangerA,547 strangerC,597 roles',
  ],
  [
    'After a disagreement',
    11,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,350 selfA,391 closeA,429 strangerA,467 frictionA,505 frictionB,557 frictionC,603 breathA',
  ],
  [
    'Picture an ordinary moment',
    11,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,350 selfA,391 closeA,429 strangerA,467 frictionA,505 frictionB,557 frictionC,603 breathA',
  ],
  [
    'Include your whole town',
    12,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,350 selfA,389 closeA,432 strangerA,466 frictionA,491 frictionB,516 frictionC,531 everyoneA,571 room,611 everyoneB,662 everyoneC',
  ],
  [
    'Extend the wish',
    12,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,350 selfA,389 closeA,432 strangerA,466 frictionA,491 frictionB,516 frictionC,531 everyoneA,611 everyoneB,662 everyoneC',
  ],
  [
    'Stay with one question',
    12,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,360 askA,409 askB,477 askC,540 askD,596 askA,659 askE',
  ],
  [
    'Wait for an answer',
    12,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,360 askA,409 askB,477 askC,596 askA,659 askE',
  ],
  [
    'Trace the pressure',
    12,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,360 senseA,424 senseB,492 senseC,551 senseD,604 process,660 recall',
  ],
  [
    'Feel your hand at rest',
    12,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,360 senseA,424 senseB,492 senseC,604 process,660 recall',
  ],
  [
    'Notice a feeling',
    13,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,371 moodA,427 moodB,478 moodC,538 recall,588 moodA,660 moodD,719 recall',
  ],
  [
    'Follow a feeling',
    13,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,371 moodA,427 moodB,478 moodC,538 recall,588 moodA,660 moodD,719 recall',
  ],
  [
    'Listen to a thought',
    13,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,370 changeA,427 changeB,487 changeC,548 witness,608 changeA,675 investigate,725 recall',
  ],
  [
    'Hear the words form',
    13,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,370 changeA,427 changeB,487 changeC,608 changeA,675 investigate,725 recall',
  ],
  [
    'Notice your jaw',
    14,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,365 changeA,426 responseA,482 responseB,533 responseC,593 spots,658 investigate,709 witness,771 recall',
  ],
  [
    'Feel the jaw at rest',
    14,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,365 changeA,426 responseA,533 responseC,593 spots,658 investigate,771 recall',
  ],
  [
    'Pause before replying',
    14,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,365 investigate,426 spots,493 recall,566 lifeA,627 lifeB,690 lifeC,748 steady,799 bridge',
  ],
  [
    'Wait for the last word',
    14,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,365 investigate,493 recall,566 lifeA,627 lifeB,690 lifeC,799 bridge',
  ],
  [
    'Count new thoughts',
    15,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,356 investigate,407 recall,455 passA,528 passB,596 passC,679 passA,746 passB,808 passC,860 intention',
  ],
  [
    'Count each thought once',
    15,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,356 investigate,407 recall,455 passA,596 passC,679 passA,808 passC,860 intention',
  ],
  [
    'Notice the pause',
    15,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,354 investigate,404 passA,467 passB,527 spaceA,588 allow,660 spaceB,720 spaceC,787 before,860 bridge',
  ],
  [
    'Listen between thoughts',
    15,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,354 investigate,404 passA,527 spaceA,588 allow,660 spaceB,720 spaceC,860 bridge',
  ],
  [
    'Catch the first hint',
    15,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,360 investigate,420 spots,476 passA,549 spaceA,614 allow,669 before,741 fallback,802 spaceB,860 use',
  ],
  [
    'Notice a thought forming',
    15,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,360 investigate,476 passA,549 spaceA,669 before,741 fallback,860 use',
  ],
  [
    'Widen your concern',
    15,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,354 selfA,397 selfRole,442 closeA,480 closeC,525 strangerA,571 roles,607 frictionA,635 frictionB,670 frictionC,694 everyoneA,746 wider,799 everyoneC,860 help',
  ],
  [
    'Include everyone',
    15,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,354 selfA,442 closeA,525 strangerA,571 roles,607 frictionA,635 frictionB,670 frictionC,694 everyoneA,746 wider,799 everyoneC,860 help',
  ],
  [
    'Change direction',
    18,
    '14 settle,30 centre,47 centerFeel,64 scanA,84 scanB,111 scanC,135 release,158 ground,186 rhythm,222 tallyA,260 soft,303 reset,350 selfA,388 closeA,428 everyoneA,472 everyoneC,505 passA,559 spaceA,603 switchA,636 switchB,683 switchC,742 switchSlow,804 switchFree,865 switchRest,933 switchLong,1040 listen',
  ],
  [
    'Switch with each breath',
    18,
    '14 settle,30 centre,64 scanA,84 scanB,111 scanC,158 ground,186 rhythm,222 tallyA,260 soft,350 selfA,388 closeA,428 everyoneA,472 everyoneC,505 passA,559 spaceA,636 switchB,683 switchC,742 switchSlow,865 switchRest,933 switchLong,1040 listen',
  ],
];
export const classicEnd = recordings.length;
export const oldSkillIndex = (key) => skills.findIndex(([id]) => id === key);
export const oldSkillTitle = (index) => recordings[index === 0 ? 0 : index * 2 + 1][0];
export function classicLesson(step, routine) {
  if (step === classicEnd) return { ...dailyLesson(routine, true), step };
  const [title, minutes, timing] = recordings[step];
  const index = Math.floor(Math.max(0, step - 1) / 2);
  const [key, day, at] = skills[index];
  return {
    step,
    index,
    key,
    minutes,
    title,
    source: source([day, at]),
    previous: true,
    light: step === 1 || (step >= 4 && step % 2 === 0),
    aim: 'Resume the session you started in the earlier course.',
    why: 'The timer and prompts follow your saved session.',
    sequence: timing.split(',').map((c) => {
      const [at, key] = c.split(' ');
      return [Number(at), key];
    }),
  };
}
