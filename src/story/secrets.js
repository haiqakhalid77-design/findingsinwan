// The world hiding something. None of this is evidence, an objective or a pop-up: the game never points at it.
// Same rule as everything else: nothing says who Sinwan is before Chapter 10.
//
// How it is true (developers only): the Watcher keeps a lookout in an empty house on the square, photographs and
// follows the investigator, and tidies up when he is done. Mara's kind phrases were first written down by Project
// Echo, to be "said naturally". Everyone in Ashwood over thirty recognises the investigator, and was asked not to.
import { PLACES as P } from './places.js';

/** Changes that happen while nobody is looking: [flag, condition, zone, [x, z] or null for the whole zone, metres away]. */
export const DRIFTS = [
  { flag: 'drift_door', when: { ch: 2 }, zone: 'world', at: [-10, 29], r: 32 },
  { flag: 'drift_empty', when: { ch: 7, flags: ['spare_in'] }, zone: 'spare' },
  { flag: 'drift_bird', when: { ch: 4, ev: ['E19'] }, zone: 'house' },
  { flag: 'drift_bell', when: { ch: 5 }, zone: 'world', at: [-14, -9], r: 40 },
  { flag: 'drift_reel', when: { ch: 4 }, zone: 'clinic' },
];

/** Things that happen around you, once. Steps run in order: cap (words), sfx [name, x, z], voice, last (your own last question), figure, flag, wait. */
export const HAUNTS = [
  { id: 'step', zone: 'inn', at: '@', r: 3.4, when: { flags: ['met_mara'], maxCh: 2 }, now: true, do: [{ cap: '"Mind the third step, love," Mara calls after you. "It\'s never been right."', as: 'mara' }, { flag: 'heard_step' }] },
  { id: 'tam', zone: 'world', at: [10, 12], r: 9, when: { ch: 2, fn: 'day' }, do: [{ cap: 'Old Tam starts to lift his hat to you, the way you would to a neighbour. Then he scratches his head with it instead.' }] },
  { id: 'wireless', zone: 'inn', at: 't', r: 6.5, when: { ch: 2, flags: ['met_mara'] }, do: [{ sfx: ['static', 't'] }, { cap: 'The wireless in the corner has changed stations by itself.' }, { wait: 3.4 }, { last: 'Between the stations, somebody says: ' }, { wait: 5.6 }, { cap: 'You know that voice. You can\'t think where from.' }, { flag: 'heard_wireless' }] },
  { id: 'knock', zone: 'house', at: 'j', r: 4, when: { ch: 2, ev: ['E07'] }, do: [{ sfx: ['knock', '@'] }, { wait: 1.6 }, { cap: 'Somebody knocks at the front door. Three times, politely. There is no answer to give, so you don\'t give one.' }] },
  { id: 'fig1', zone: 'world', at: [50, -14], r: 13, when: { ch: 2 }, now: true, do: [{ figure: [66, -50] }] },
  { id: 'chair', zone: 'inn', at: 'r', r: 4.4, when: { ch: 3 }, do: [{ cap: 'The chair is facing the bed. You left it facing the window.' }] },
  { id: 'fig2', zone: 'world', at: [-122, -28], r: 17, when: { ch: 3 }, now: true, do: [{ figure: [-143, -41.2] }] },
  { id: 'ines', zone: 'world', at: [-12, 14], r: 9, when: { ch: 4, fn: 'day' }, do: [{ cap: 'Ines is humming. She stops one note early, and glances at you, as though the last one were yours.' }] },
  { id: 'ledger', zone: 'office', at: 'c', r: 4, when: { ch: 4 }, do: [{ cap: 'A ledger lies open at today\'s date. The weather has been entered. So has the evening.' }] },
  { id: 'handset', zone: 'world', when: { ch: 5, items: ['radio'] }, do: [{ sfx: ['static'] }, { cap: 'Your hand radio is switched off. It says: "Kettle. Window. Third step."', as: 'tape' }, { wait: 5.6 }, { cap: 'You take the battery out. After a while, you put it back.' }] },
  { id: 'fig3', zone: 'world', at: [126, -92], r: 14, when: { ch: 6 }, now: true, do: [{ figure: [151, -106.6] }] },
  { id: 'curtains', zone: 'world', at: [0, 4], r: 15, when: { ch: 8, fn: 'day' }, do: [{ cap: 'All the curtains in the square are drawn. They were open when you looked down at your feet.' }] },
];

/** Somebody walks where you walked, while you are indoors. Each time they stop a little nearer the door. */
export const FOLLOWED = {
  zones: { house: { ch: 2 }, clinic: { ch: 3 }, cave: { ch: 4 }, mon: { ch: 5 }, office: { ch: 6 } },
  stop: [3.4, 2.4, 1.4],
  say: [
    'Flat prints, no tread, laid down beside your own. They weren\'t here when you went in.\n\nWhoever it was stopped well short of the door, and stood facing it until the heels sank. Nothing leads away.',
    'The same flat sole. This time they have matched your stride, step for step. You didn\'t hear a thing.',
    'The flat prints again. They have stopped much closer to the door. Close enough to have had a hand on it.',
  ],
};

/** The notebook on the sill, written about whatever this player actually did. */
export const NOTEBOOK = [
  [{}, 'Walked in by the south road. Stood at the noticeboard for some time.'],
  [{ flags: ['soft_mara'] }, 'Told M. they don\'t remember where they heard the name. The truth, then.'],
  [{ flags: ['hard_mara'] }, 'Accused M. before taking their coat off.'],
  [{ flags: ['soft_elias'] }, 'Let the doctor change the subject.'],
  [{ flags: ['hard_elias'] }, 'Called the doctor a liar. Nobody ever has, to his face.'],
  [{ flags: ['soft_silas'] }, 'Asked S. about his hands. He was no use for an hour afterwards.'],
  [{ flags: ['hard_silas'] }, 'Put a finger to the clean page. S. saw.'],
  [{ flags: ['hard_rowan'] }, 'Got the hut out of R. in under a minute.'],
  [{ flags: ['swam'] }, 'Went into the river fully dressed. Came out again. Good.'],
  [{ flags: ['deer_near'] }, 'Stood very still for a deer.'],
  [{ flags: ['hit_villager'] }, 'Struck somebody in the square. Unlike them.'],
  [{ ev: ['E08'], not: ['shown_photo'] }, 'Has the photograph. Has not shown it to anybody.'],
  [{ flags: ['shown_photo'] }, 'Is showing people the photograph. Note who goes quiet.'],
  [{}, 'Found the door open. Is reading this.'],
];

/** The lookout's window, and the place it watches. */
export const LOOKOUT = { from: [-12.4, 29.3], up: 2.4, on: [P.village[0] + 9, P.village[1] + 3], r: 15 };
