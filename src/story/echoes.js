// Echoes: silhouettes that replay what someone did at a clue site.
// STORY RULE: these are the protagonist on earlier visits. Before Chapter 10 a figure must never show
// a face, the scarf or the pack, and a line must never say who it is.
// after: interactables that trigger it. path: metres from that object. act: what happens at the end.
export const ECHOES = [
  { id: 'carve', after: ['symbol'], path: [[-5, -3.4], [-1.5, -2.4], [0, -0.95]], act: 'carve', face: 0, line: 'Someone stood exactly here, and took their time.' },
  { id: 'sit', after: ['cups', 'cups2'], path: [[1.05, 0]], act: 'sit', face: -Math.PI / 2, line: 'A chair drawn up. Someone sat, and listened to somebody else.' },
  { id: 'pace', after: ['tracks'], path: [[1, 0.6], [-9, 0.8], [1, -0.4], [-9, -0.2]], act: 'stand', line: 'Out, and back. Out, and back.' },
  { id: 'leave', after: ['rec'], path: [[4, 3.5], [1, 1], [0, 0.8]], act: 'reach', face: Math.PI, line: 'They set the recorder down where it could not be missed.' },
  { id: 'case', after: ['doc'], path: [[2.4, 0.4], [0.6, 0.9], [0, 0.8]], act: 'reach', face: Math.PI, line: 'They knew which stone to stop at.' },
  { id: 'walkout', after: ['machine'], path: [[0, 1.5], [-3, 1.9], [-8, 1.9]], act: 'stand', line: 'Footsteps, leaving. Nobody went after them.' },
  { id: 'write', after: ['shwall'], path: [[2.6, 2], [0.4, 1.1], [0, 0.85]], act: 'carve', face: Math.PI, line: 'It took most of a night. They kept stopping to listen.' },
];
/** Leads important enough to stop the world for. */
export const MAJOR = ['E01', 'E02', 'E06', 'E08', 'E09', 'E13', 'E16', 'E19', 'E20', 'E22', 'E26', 'E27', 'E28', 'E30', 'E32', 'E36'];
/** Hidden devices that give off a signal until examined. */
export const DEVICES = ['rec', 'rec2', 'radio', 'tapeend', 'intercom', 'player', 'reel1', 'reel2', 'reel3', 'hiddenfile', 'box'];
/** Places where a scan shows disturbed ground: [interactable, from dx, from dz]. */
export const TRAILS = [['symbol', -9, -6], ['trailstart', -9, 1], ['rec2', 9, 8], ['map', 6, 6], ['tracks', 8, -2], ['register', 9, 7], ['adminkey', -3, 9], ['window', -7, -6], ['reel1', 8, 7], ['reel2', -6, 6], ['reel3', 8, -7], ['d_shelter', -8, 5], ['shelf', -4, 0], ['kdoor', -5, -3], ['hiddenfile', -4, -3]];
