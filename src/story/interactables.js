// Everything the player can examine. `do` actions are validated and run by core/actions.js.
// Fields: id, zone ('world' or interior), at ([x,z] or anchor letter), off ([dx,dz]), y, prop, label,
//         when (condition to appear), need (condition to work) + needSay, do, again (text once used), keep (reusable)
import { PLACES as P } from './places.js';
const at = (p, dx = 0, dz = 0) => [P[p][0] + dx, P[p][1] + dz];
const i = (id, zone, pos, prop, label, act, x = {}) => ({ id, zone, at: pos, prop, label, do: act, ...x });
const go = (z, a = '@') => ({ go: [z, a] });

export const INTERACTABLES = [
  // ---- Doors and passages -------------------------------------------------
  i('d_inn', 'world', at('inn', 0, 2.6), 'door', 'Enter the inn', [go('inn')], { keep: true }),
  i('d_office', 'world', at('office', -4.6, 0), 'door', 'Enter the records office', [go('office')], { keep: true }),
  i('d_house', 'world', at('house', -6.6, 0), 'door', 'Enter the house', [go('house'), { flag: 'in_house' }], { keep: true, need: { ch: 2 }, needSay: 'Boarded up. Some part of you is relieved. You should finish in the village first.' }),
  i('d_cave', 'world', at('cave', 0, -1), 'none', 'Squeeze into the cave', [go('cave'), { flag: 'in_cave' }], { keep: true, need: { ch: 4 }, needSay: 'A crack in the rock, breathing cold air. You have no reason to go in there. Not yet.' }),
  i('d_mon', 'world', at('monastery', 0, 11.5), 'door', 'Enter the monastery', [go('mon'), { flag: 'in_mon' }], { keep: true, need: { ch: 5 }, needSay: 'You knock. Somebody inside stops humming. Nobody comes.' }),
  i('d_arch', 'world', at('settlement', 8, -31), 'hatch', 'Open the steel hatch', [go('arch'), { flag: 'in_arch' }], { keep: true, when: { ch: 6, not: ['escaped'] }, need: { ev: ['E24'], flags: ['admin_key'] }, needSay: 'Two locks. The Hermit\'s key fits the first. The second needs a key from the administration building.' }),
  i('d_arch2', 'world', at('settlement', 8, -31), 'hatch', 'The steel hatch', [{ say: 'The stair has folded in on itself. Whatever is left down there is staying.' }], { keep: true, when: { flags: ['escaped'] } }),
  i('d_tower', 'world', at('tower', 0, 4.6), 'door', 'Climb the watchtower', [go('comms'), { flag: 'in_tower' }], { keep: true, need: { ch: 7 }, needSay: 'Locked from the inside. Somewhere above you a chair scrapes.' }),
  i('d_shelter', 'world', at('valley', 44, -6), 'door', 'Enter the hidden shelter', [go('shelter')], { keep: true, when: { ch: 9 } }),
  i('d_hatch', 'house', 'h', 'hatch', 'A hatch under the boards', [go('facility'), { flag: 'in_fac' }], { keep: true, when: { ch: 8 }, need: { ev: ['E31'] }, needSay: 'An open ring, stamped in steel. It wants a key.' }),
  i('x_inn', 'inn', '@', 'exit', 'Go outside', [go('world', 'inn')], { keep: true }),
  i('x_office', 'office', '@', 'exit', 'Go outside', [go('world', 'office')], { keep: true }),
  i('x_house', 'house', '@', 'exit', 'Go outside', [go('world', 'house')], { keep: true }),
  i('x_cave', 'cave', '@', 'exit', 'Go outside', [go('world', 'cave')], { keep: true }),
  i('x_mon', 'mon', '@', 'exit', 'Go outside', [go('world', 'monastery')], { keep: true }),
  i('x_arch', 'arch', '@', 'exit', 'Climb out', [go('world', 'arch'), { ifThen: [{ ev: ['E26', 'E27'] }, [{ flag: 'escaped' }]] }], { keep: true }),
  i('x_comms', 'comms', '@', 'exit', 'Go down', [go('world', 'tower')], { keep: true }),
  i('x_facility', 'facility', '@', 'exit', 'Climb out', [go('house', 'h'), { ifThen: [{ ev: ['E32', 'E33', 'E34'] }, [{ flag: 'left_fac' }]] }], { keep: true }),
  i('x_shelter', 'shelter', '@', 'exit', 'Go outside', [go('world', 'shelter')], { keep: true }),

  // ---- Chapter 1 ----------------------------------------------------------
  i('notice', 'world', at('village', 9, 3), 'board', 'Examine the noticeboard', [{ puzzle: 'notice', solved: [{ ev: 'E01' }, { say: 'The name, in large type. The word MISSING. And a clean square where a face should go.' }] }], { again: [[{ ch: 9 }, 'The face is nearly finished. Everything is there but the eyes, and somebody has rubbed those out so often that the paper has gone thin.'], [{ ch: 7 }, 'There is a chin now, and a jaw, and something wound round the neck. Whoever is drawing it works slowly, and only when you are away.'], [{ ch: 4 }, 'Somebody has started to draw in the blank square. One pencil line: the side of a head.'], [{}, 'The notice is back where it was. The blank square looks at you.']] }),
  i('symbol', 'world', at('inn', 2, -8.3), 'symbol', 'Look at the mark on the wall', [{ ev: 'E02' }, { say: 'You put your hand flat against it. Shoulder height. Your shoulder.' }], { again: 'An open ring, three arcs.' }),
  i('ledger', 'office', 'b', 'book', 'Read the road ledger', [{ ev: 'E04' }], { again: 'Four arrivals. No departures.' }),
  i('trailstart', 'world', at('trail'), 'gate', 'Move the fallen gate', [{ flag: 'trail' }, { say: 'It has been dragged across the path from this side. Not to keep something in. To stop somebody going back.' }], { again: 'The trail runs east, to a roof between the trees.' }),
  i('bell', 'world', at('village', -14, -9), 'none', 'The bell tower', [{ say: 'There is no rope. There hasn\'t been for years, from the look of the hook. You heard it ring as you came in.' }], { keep: true, when: { not: ['drift_bell'] } }),
  i('bed', 'inn', 'r', 'none', 'Sleep', [{ fn: 'sleep' }], { keep: true }),
  i('room4', 'inn', '1', 'none', 'Room Four', [{ flag: 'room4' }, { say: 'The spare key turns as if it is used every night.' }], { when: { not: ['room4'] }, need: { flags: ['room4key'] }, needSay: 'Locked. The brass around the keyhole is the brightest thing in the corridor.' }),

  // ---- Chapter 2 ----------------------------------------------------------
  i('cups', 'house', 't', 'cups', 'Examine the table', [{ ev: 'E06' }], { again: 'Two cups. Still no dust.', when: { noev: ['H1'], maxCh: 2 } }),
  i('cups2', 'house', 't', 'cups', 'Look at the cups again', [{ ifThen: [{ noev: ['E06'] }, [{ ev: 'E06' }]] }, { ev: 'H1' }, { say: 'You put the cup down very carefully, exactly where it was.' }], { when: { ch: 3 }, again: 'You don\'t pick it up again.' }),
  i('calendar', 'house', 'c', 'paper', 'A wall calendar', [{ flag: 'c_calendar' }, { say: 'The 3rd of March, circled. Beside it, one notch cut into the paper.' }], { again: 'The 3rd of March. One notch.' }),
  i('scratch', 'house', 'b', 'paper', 'Scratches by the bed', [{ flag: 'c_scratch' }, { say: '"In the dark since the 1st." Three notches underneath, cut by the same hand.' }], { again: '"In the dark since the 1st." Three notches.' }),
  i('photo', 'house', 'b', 'photo', 'A photograph under the mattress', [{ ev: 'E08' }], { off: [2, 1.2], again: 'Six people. Five faces.' }),
  i('journal', 'house', 'j', 'book', 'Read the journal', [{ ev: 'E07' }], { again: '"The room is not the room."' }),
  i('page', 'house', 'p', 'paper', 'A torn page behind the desk', [{ flag: 'c_page' }, { say: '"On the 7th they let me see the sky." Four notches. The page belongs to the journal, but the cut edges don\'t match any gap.' }], { again: '"On the 7th they let me see the sky." Four notches.' }),
  i('drawing', 'house', 'd', 'paper', 'A child\'s drawing', [{ ev: 'E10' }, { flag: 'c_drawing' }], { again: 'A house, two suns. Two notches, and "the 8th".' }),
  i('mirror', 'house', 'M', 'mirrorcloth', 'Lift the cloth from the mirror', [{ ev: 'E11' }, { say: 'You look at the crack, and not at anything else. Then you let the cloth fall.' }], { again: 'The cloth stays where it is.' }),
  i('kdoor', 'house', 'k', 'none', 'The back door', [{ say: 'Oiled hinges. Fresh mud on the sill, going out and coming in.' }], { keep: true }),
  i('shelf', 'house', '2', 'none', 'A shelf that has moved before', [{ flag: 'storage' }, { say: 'It swings on a hidden hinge. You knew which end to pull.' }], { when: { not: ['storage'] } }),
  i('box', 'house', 's', 'box', 'The locked box', [{ puzzle: 'box', solved: [{ ev: 'E09' }, { flag: 'boxdate' }, { say: 'Stamped inside the lid: 17 OCT. Beneath it, a tape.\n\n"If you hear this, don\'t trust the version of the story they give you."\n\nThen breathing. You hold yours. So does the tape.' }] }], { again: 'Empty now. 17 OCT, says the lid.' }),
  i('compare', 'office', 'c', 'photo', 'Compare with the staff prints', [{ flag: 'compared' }, { say: 'The same wall is in three of the prints. In each of them somebody has trimmed the right-hand edge, where one more person would have stood.' }], { need: { ev: ['E08'] }, needSay: 'Rows of staff prints. Nothing here means anything to you yet.', again: 'One more person would have stood there.' }),

  // ---- Chapter 3 ----------------------------------------------------------
  i('tracks', 'world', at('forest', 6, 2), 'tracks', 'Study the footprints', [{ ev: 'E13' }], { when: { ch: 3 }, again: 'Out and back, out and back.' }),
  i('compass', 'world', at('camp', 3, 2), 'small', 'Pick up the compass', [{ ev: 'E14' }], { when: { ch: 3 }, again: 'You already have it.' }),
  i('fire', 'world', at('camp'), 'none', 'Touch the ashes', [{ ev: 'E15' }], { when: { ch: 3 }, again: 'Cold now.' }),
  i('map', 'world', at('camp', -3.5, 2.5), 'paper', 'A map pinned under a stone', [{ ev: 'E17' }], { when: { ch: 3 }, again: 'One route, inked over and over.' }),
  i('rec', 'world', at('camp', -2.5, -3), 'tape', 'Play the recorder', [{ sound: 'signal' }, { ev: 'E16' }, { say: '"You said you would remember this time."\n\nThe same sentence, in your own voice. After it, faintly, a signal: two short high tones, three rising, one long and low.' }], { when: { ch: 3 }, keep: true }),
  i('twA', 'world', at('towerA', 0, 2), 'none', 'Wake the signal tower', [{ tower: 'A' }], { keep: true, when: { ch: 3 }, need: { ev: ['E16'] }, needSay: 'Power, a crank, a speaker horn. You don\'t know what it wants to hear.' }),
  i('twB', 'world', at('towerB', 0, 2), 'none', 'Wake the signal tower', [{ tower: 'B' }], { keep: true, when: { ch: 3 }, need: { ev: ['E16'] }, needSay: 'Power, a crank, a speaker horn. You don\'t know what it wants to hear.' }),
  i('twC', 'world', at('towerC', 0, 2), 'none', 'Wake the signal tower', [{ tower: 'C' }], { keep: true, when: { ch: 3 }, need: { ev: ['E16'] }, needSay: 'Power, a crank, a speaker horn. You don\'t know what it wants to hear.' }),
  i('rec2', 'world', at('camp', -18, -20), 'tape', 'A recorder wedged in a pine', [{ ev: 'H2' }], { when: { ch: 3 }, again: 'The tape has run out.' }),

  // ---- Chapter 4 ----------------------------------------------------------
  i('dates', 'cave', 'w', 'symbol', 'Read the painted dates', [{ ev: 'E18' }], { again: '17 OCT 1974. Then nothing.' }),
  i('fuse1', 'cave', 'f', 'small', 'A ceramic fuse', [{ flag: 'fuse1' }, { say: 'Too clean for a cave.' }], { again: 'Nothing else here.' }),
  i('fuse2', 'cave', 'e', 'small', 'A ceramic fuse', [{ flag: 'fuse2' }, { say: 'Left on a ledge at hand height, like a key on a hook.' }], { again: 'Nothing else here.' }),
  i('gen', 'cave', 'g', 'machine', 'The generator', [{ flag: 'cave_power' }, { sound: 'power' }, { say: 'It coughs, and catches on the first try. Somebody has been maintaining it.' }], { need: { flags: ['fuse1', 'fuse2'] }, needSay: 'Two empty fuse seats.', again: 'Running sweetly.' }),
  i('wall', 'cave', 'm', 'panel', 'The memory wall', [{ puzzle: 'wall', solved: [{ flag: 'wall' }, { say: 'Something heavy moves on wheels.' }] }], { need: { flags: ['cave_power'], ev: ['E18'] }, needSay: 'Four panels, and no light to see them by. Find the power, and read the markings.', again: 'The way is open.' }),
  i('doc', 'cave', 's', 'paper', 'The sealed case', [{ ev: 'E20' }, { say: 'The seal is new. Under it is the scar of an older seal, and under that, another.' }], { again: 'Empty.' }),
  i('bird', 'cave', 'o', 'small', 'Something small on the floor', [{ ev: 'E19' }], { again: 'You have the bird.' }),
  i('spk', 'cave', 'v', 'machine', 'A speaker', [{ say: 'A speaker, bolted to the rock. The bolts are bright.' }], { keep: true }),

  // ---- Chapter 5 ----------------------------------------------------------
  i('t1', 'mon', 'a', 'paper', 'A folded testimony', [{ flag: 't1' }, { say: 'A baker\'s account. Heavy rain, white smoke, a kitchen door.' }], { when: { ch: 5 }, again: 'You have read it.' }),
  i('t2', 'mon', 'b', 'paper', 'A testimony in chalk', [{ flag: 't2' }, { say: 'A schoolteacher\'s account. A clear, dry night. Black smoke.' }], { when: { ch: 5 }, again: 'You have read it.' }),
  i('t3', 'mon', 'c', 'paper', 'A testimony on a logbook page', [{ flag: 't3' }, { say: 'A driver\'s account. Snow. Yellow smoke. Singing.' }], { when: { ch: 5 }, again: 'You have read it.' }),
  i('t4', 'world', at('monastery', 17, 2), 'paper', 'A testimony in the bell loft', [{ flag: 't4' }, { say: 'A child\'s account, in pencil. No smoke at all. "Somebody opened every door."' }], { when: { ch: 5 }, y: 6.2, again: 'You have read it.' }),
  i('lectern', 'mon', 'l', 'lectern', 'Lay out the testimonies', [{ puzzle: 'testimony', solved: [{ flag: 'testimony_solved' }, { ev: 'E22' }, { trust: ['hermit', 1] }, { say: 'The seventeenth of October. Everything else they were given. That, they had already.\n\nThere is a note pasted under the lectern, in a different hand.' }] }], { need: { ev: ['E21'] }, needSay: 'Room on the lectern for four sheets of paper.', again: 'One date. Four nights.' }),
  i('candle', 'mon', 'n', 'candle', 'Light the candle', [{ trust: ['hermit', 1] }, { say: 'Behind you the Hermit breathes out. "Nobody\'s lit that since," he says, and doesn\'t say since what.' }], { again: 'It burns without moving.' }),
  i('monexit', 'mon', '@', 'exit', 'Leave for the settlement', [go('world', 'monastery'), { flag: 'left_mon' }], { when: { maxCh: 5, flags: ['route'] }, off: [2, 0] }),

  // ---- Chapter 6 ----------------------------------------------------------
  i('register', 'world', at('settlement', -22, -6), 'book', 'The school register', [{ ev: 'E25' }], { when: { ch: 6 }, again: 'A slot of daylight through eleven pages.' }),
  i('adminkey', 'world', at('settlement', 8, -23), 'small', 'A ring of keys', [{ flag: 'admin_key' }, { say: 'Archive, upper and inner. The tag says so, in a schoolteacher\'s hand.' }], { when: { ch: 6 }, again: 'An empty hook.' }),
  i('window', 'world', at('settlement', 20, 10), 'photo', 'A picture in a broken frame', [{ ev: 'H4' }], { when: { ch: 6 }, again: 'An ochre scarf, in a shop window that isn\'t there any more.' }),
  i('fr1', 'arch', 'a', 'paper', 'Record fragments', [{ flag: 'fr1' }], { again: 'Nothing more.' }),
  i('fr2', 'arch', 'b', 'paper', 'Record fragments', [{ flag: 'fr2' }], { again: 'Nothing more.' }),
  i('fr3', 'arch', 'c', 'paper', 'Record fragments', [{ flag: 'fr3' }], { again: 'Nothing more.' }),
  i('table', 'arch', '4', 'lectern', 'The sorting table', [{ puzzle: 'archive', solved: [{ ev: 'E26' }, { fn: 'archiveCheck' }] }], { off: [4.8, -1.2], need: { flags: ['fr1', 'fr2', 'fr3'] }, needSay: 'A table for sorting damaged files. You need the fragments: three bundles, scattered through the rooms.', again: 'In order, it reads like a confession.' }),
  i('cabinet', 'arch', 'd', 'cabinet', 'The last cabinet', [{ ev: 'E27' }, { fn: 'archiveCheck' }], { again: 'Empty.' }),

  // ---- Chapter 7 ----------------------------------------------------------
  i('desk', 'comms', 'l', 'book', 'The operator\'s desk', [{ ev: 'E29' }], { again: '"NOT OURS. Leave it."' }),
  i('radio', 'comms', 'r', 'machine', 'The radio', [{ puzzle: 'radio', solved: [{ ev: 'E28' }, { say: 'Two voices come up out of the hiss like people surfacing. One of them made your bed.' }] }], { again: 'Under the noise, the voice goes on being kind.' }),
  i('tapeend', 'comms', 'o', 'tape', 'Let the tape run to the end', [{ ev: 'H5' }], { when: { ev: ['E28'] }, again: 'Hiss.' }),
  i('intercom', 'comms', 'i', 'machine', 'The intercom is ringing', [{ talk: [['Watcher', '"You should have stayed in the village."'], ['You', '"Who are you?"'], ['Watcher', '"Someone who remembers the beginning."'], ['You', '"Where is Sinwan?"'], ['Watcher', '"Closer than you think."'], ['You', '"Stop speaking in riddles."'], ['Watcher', '"Then stop asking questions you aren\'t ready to answer. Go and see what\'s in Room Four. She\'ll want you to have seen it. She\'d never say so."']] }, { flag: 'watcher_spoke' }], { need: { ev: ['E28', 'E29'] }, needSay: 'It has stopped ringing. Search the room first.', again: 'A dial tone, and under it, somebody not hanging up.' }),
  i('hook', 'inn', 'k', 'small', 'A key on a hook', [{ flag: 'room4key' }, { say: 'The hook is labelled "linen".' }], { when: { flags: ['watcher_spoke'] }, again: 'An empty hook.' }),
  i('roomledger', 'inn', 'm', 'book', 'The ledger on the made-up bed', [{ ev: 'E30' }, { say: 'The room is aired. There are flowers. On the pillow there is a pair of gloves in your size.' }], { again: '"Came back. Did not know me."' }),
  i('leave7', 'inn', '@', 'exit', 'Step out into the square', [go('world', 'inn'), { flag: 'left_inn7' }], { when: { flags: ['mara_confronted'], maxCh: 7 }, off: [2, 0] }),

  // ---- Chapter 8 ----------------------------------------------------------
  i('b1', 'facility', 'p', 'breaker', 'Throw the breaker', [{ flag: 'b1' }, { sound: 'power' }], { again: 'Live.' }),
  i('b2', 'facility', 'b', 'breaker', 'Throw the breaker', [{ flag: 'b2' }, { sound: 'power' }], { again: 'Live.' }),
  i('b3', 'facility', 'c', 'breaker', 'Throw the breaker', [{ flag: 'b3' }, { sound: 'power' }], { again: 'Live.' }),
  i('bunk', 'facility', 'q', 'none', 'A narrow bed', [{ say: 'A bed, a lamp, a calendar with the days crossed off in crayon. You know the ceiling before you look up.' }], { keep: true }),
  i('machine', 'facility', 'm', 'machine', 'The reconstruction machine', [{ puzzle: 'sequence', solved: [{ ev: 'E33' }, { say: 'It runs. A photograph; a name; a light breaking; a door; footsteps. You find that you are standing exactly where the footsteps begin.' }] }], { need: { flags: ['custodian'] }, needSay: 'Not with that thing in the room.', again: 'The spools are still turning.' }),
  i('subject', 'facility', 'a', 'cabinet', 'Subject files', [{ ev: 'E32' }], { need: { flags: ['custodian'] }, needSay: 'Not with that thing in the hall.', again: 'RELEASED. LIVING.' }),
  i('medical', 'facility', 'r', 'cabinet', 'Medical files', [{ ev: 'E34' }], { need: { flags: ['custodian'] }, needSay: 'Not with that thing in the hall.', again: 'A blank rectangle, and Elias\'s signature.' }),
  i('hiddenfile', 'facility', 'k', 'cabinet', 'A drawer that won\'t close', [{ ev: 'H6' }], { need: { flags: ['custodian'] }, needSay: 'Not with that thing in the hall.', again: 'It closes now.' }),
  i('glass', 'facility', 'n', 'mirror', 'Dark glass', [{ say: 'An observation window. From this side it is only a mirror.' }], { keep: true }),

  // ---- Chapter 9 ----------------------------------------------------------
  i('l1', 'world', at('valley', -8, -36), 'lantern', 'Light the lantern', [{ flag: 'l1' }], { when: { ch: 9 }, again: 'Burning.' }),
  i('l2', 'world', at('valley', -34, -8), 'lantern', 'Light the lantern', [{ flag: 'l2' }], { when: { ch: 9 }, again: 'Burning.' }),
  i('l3', 'world', at('valley', 34, -10), 'lantern', 'Light the lantern', [{ flag: 'l3' }], { when: { ch: 9 }, again: 'Burning.' }),
  i('l4', 'world', at('valley', 0, 22), 'lantern', 'Light the lantern', [{ flag: 'l4' }], { when: { ch: 9 }, again: 'Burning.' }),
  i('reel1', 'world', at('valley', -40, -16), 'tape', 'A reel at the foot of a tree you know', [{ flag: 'reel1' }, { say: 'The mark is on this trunk too. The sap dried years ago.' }], { when: { ch: 9 }, again: 'The tree from Blackpine. Or the tree Blackpine was planted to match.' }),
  i('reel2', 'world', at('valley', 14, 2), 'tape', 'A reel on a doorstep you know', [{ flag: 'reel2' }, { say: 'The front of the house, and only the front. Behind the door there is grass. The third step is loose here, too.' }], { when: { ch: 9 }, again: 'A front door with nothing behind it.' }),
  i('reel3', 'world', at('valley', -18, 26), 'tape', 'A reel under a bell you know', [{ flag: 'reel3' }, { say: 'Ashwood\'s bell, on a frame of new timber. Its rope is worn smooth at the height of your hand.' }], { when: { ch: 9 }, again: 'You don\'t ring it.' }),
  i('shwall', 'shelter', 'w', 'symbol', 'Writing on the wall', [{ ev: 'E35' }], { again: '"I left the door open behind me."' }),
  i('player', 'shelter', 't', 'tape', 'A tape machine', [{ ev: 'E36' }, { say: 'The reels fit. "You keep searching for me," says the voice. "You keep asking everyone who I was."\n\nA pause.\n\n"But if you have reached this place, you already know the answer."' }], { need: { flags: ['reel1', 'reel2', 'reel3'] }, needSay: 'The machine is threaded and waiting. It wants three reels.', again: 'The recording has stopped.' }),
  i('sdoor', 'world', at('sanctuary', 0, 3), 'stonedoor', 'Seven grooves in a stone door', [{ puzzle: 'timeline', solved: [{ ev: 'E37' }, { sound: 'power' }] }], { need: { ch: 9, ev: ['E36'] }, needSay: 'A door in a hillside, with seven empty grooves. You don\'t have all of it yet.', again: 'It is open.' }),

  // ---- Chapter 10 ---------------------------------------------------------
  i('switch', 'sanctuary', 's', 'breaker', 'Activate the memory archive', [{ fn: 'fragments' }, { flag: 'archive_on' }, { sound: 'power' }], { again: 'Running.' }),
  i('terminal', 'sanctuary', 't', 'machine', 'The archive terminal', [{ puzzle: 'proof', solved: [{ flag: 'proof' }, { fn: 'reveal' }] }], { need: { flags: ['watcher_talked'] }, needSay: 'The terminal is dark. Someone is standing beside it, waiting for you to speak first.', when: { not: ['proof'] } }),
  i('terminal2', 'sanctuary', 't', 'machine', 'Play the original recording', [{ fn: 'reveal' }], { when: { flags: ['proof'], not: ['revealed'] }, keep: true }),
  i('decide', 'sanctuary', 't', 'machine', 'Decide what to do with the truth', [{ fn: 'ending' }], { when: { flags: ['revealed'] }, keep: true }),
  i('smirror', 'sanctuary', 'z', 'mirror', 'The cracked mirror', [{ ev: 'H7' }], { again: 'The crack runs the other way.' }),
  // ---- Tools and supplies: all optional ------------------------------------
  i('kit', 'world', at('road', 2.4, -5), 'bag', 'Pick up your bag', [{ item: ['flashlight', 1] }, { item: ['compass', 1] }, { item: ['map', 1] }, { item: ['battery', 2] }, { flag: 'kit' }], { when: { not: ['kit'] } }),
  i('i_mag', 'office', 'a', 'tool', 'A magnifying glass', [{ item: ['magnifier', 1] }], { again: 'A clean circle in the dust where it lay.' }),
  i('i_med1', 'world', at('clinic', 5.2, 4.2), 'medbox', 'A box of dressings', [{ item: ['medkit', 2] }], { again: 'Empty.' }),
  i('i_rope', 'world', at('hut', 3.6, 0.6), 'ropecoil', 'A coil of climbing rope', [{ item: ['rope', 1] }], { again: 'Just the peg it hung on.' }),
  i('i_cam', 'house', 'o', 'tool', 'An instant camera', [{ item: ['camera', 1] }], { again: 'Nothing else on the shelf.' }),
  i('i_pick', 'world', at('camp', 6, 1.5), 'tool', 'A roll of thin steel', [{ item: ['lockpicks', 1] }], { when: { ch: 3 }, again: 'Nothing more under the bedroll.' }),
  i('i_radio', 'mon', 'h', 'tool', 'A hand radio', [{ item: ['radio', 1] }], { again: 'A dead aerial.' }),
  i('i_bat1', 'cave', 'q', 'tool', 'Batteries', [{ item: ['battery', 2] }], { off: [-1.6, -0.7], again: 'Empty packet.' }),
  i('i_bat2', 'facility', 'p', 'tool', 'Batteries', [{ item: ['battery', 3] }], { off: [-2, 1], again: 'Empty packet.' }),
  i('i_med2', 'world', at('settlement', -8, 14), 'medbox', 'A box of dressings', [{ item: ['medkit', 2] }], { again: 'Empty.' }),
  i('i_med3', 'facility', 'q', 'medbox', 'A box of dressings', [{ item: ['medkit', 2] }], { off: [2.2, 0.4], again: 'Empty.' }),
  ...[['chest1', at('clinic', -6.5, -3), 'card1'], ['chest2', at('camp', -9, 7), 'card3'], ['chest3', at('settlement', 28, -4), 'card6'], ['chest4', at('valley', 40, 6), 'card8']].map(([id, p, c]) => i(id, 'world', p, 'chest', 'A locked strongbox', [{ puzzle: 'lock', solved: [{ item: ['medkit', 1] }, { item: ['battery', 1] }, { item: [c, 1] }] }], { need: { items: ['lockpicks'] }, needSay: 'A good old lock. You would need something thin, and some patience.', again: 'Empty now.' })),
  i('card2', 'world', at('bridge', 12, 5), 'card', 'A postcard', [{ item: ['card2', 1] }], { again: 'Gone.' }), i('card4', 'cave', '@', 'card', 'A postcard', [{ item: ['card4', 1] }], { off: [2.4, 2.4], again: 'Gone.' }),
  i('card5', 'mon', 'b', 'card', 'A postcard', [{ item: ['card5', 1] }], { off: [0, 3], again: 'Gone.' }), i('card7', 'comms', 'r', 'card', 'A postcard', [{ item: ['card7', 1] }], { off: [0, 3], again: 'Gone.' }),
  ...[['ropeE', 'ropeW'], ['ropeW', 'ropeE']].map(([a, b]) => i('r_' + a, 'world', a === 'ropeE' ? [-57, 24] : [-83, 24], 'anchor', 'An iron ring above the river', [{ fn: 'climb' }, go('world', b)], { keep: true, need: { items: ['rope'] }, needSay: 'An iron ring, polished by use. With a rope you could cross here.' })),
  i('r_cave1', 'cave', '@', 'anchor', 'An iron ring over the chasm', [{ fn: 'climb' }, go('cave', 'q')], { keep: true, off: [2.4, 4.6], need: { items: ['rope'] }, needSay: 'An iron ring. With a rope you could swing across.' }), i('r_cave2', 'cave', 'q', 'anchor', 'An iron ring over the chasm', [{ fn: 'climb' }, go('cave', '@')], { keep: true, off: [-1.6, 0.9], need: { items: ['rope'] }, needSay: 'An iron ring. With a rope you could swing back.' }),
  // ---- Side investigations and their rooms ---------------------------------
  i('d_clinic', 'world', at('clinic', 0, 3.9), 'door', 'Enter the clinic', [go('clinic')], { keep: true }), i('x_clinic', 'clinic', '@', 'exit', 'Go outside', [go('world', 'clinic')], { keep: true }),
  i('d_school', 'world', at('settlement', -24.5, -2.5), 'hatch', 'Cellar steps', [go('school')], { keep: true }), i('x_school', 'school', '@', 'exit', 'Climb the steps', [go('world', 'school')], { keep: true }),
  i('forced', 'clinic', 'k', 'cabinet', 'A cabinet that has been forced', [{ puzzle: 'prints', solved: [{ flag: 'prints' }, { say: 'Silas. The archivist, in the doctor\'s cabinet. One folder is missing between S and T, and has been missing long enough for the others to lean into the gap.\n\nBehind the cabinet a draught moves the dust. There is a door here.' }, { flag: 'clinic_cellar' }] }], { need: { items: ['magnifier'] }, needSay: 'Somebody forced this lock, years ago. There are smudges on the steel, too fine to read with the naked eye. A magnifying glass would do it.', again: 'Between S and T, a gap.' }),
  i('cellar', 'clinic', 'c', 'cabinet', 'Old case notes', [{ flag: 'cellar_notes' }, { say: '"Oct. 74. S. came for the file. I let him think I was asleep." Elias\'s handwriting. It is the only untidy page in the building.' }], { again: '"I let him think I was asleep."' }),
  i('d_tunnel', 'clinic', 'h', 'hatch', 'Lift the trapdoor', [go('tunnel')], { keep: true }), i('x_tunnel', 'tunnel', '@', 'exit', 'Back up to the clinic', [go('clinic', 'h')], { keep: true }), i('x_well', 'tunnel', 'e', 'exit', 'Climb the rungs in the well', [go('world', 'well')], { keep: true, off: [0, 1] }),
  i('d_well', 'world', at('village', 0, 3.6), 'none', 'Rungs inside the well', [go('tunnel', 'e')], { keep: true, when: { flags: ['gears'] } }),
  i('gearbox', 'tunnel', 'g', 'machine', 'A gate worked by gears', [{ puzzle: 'gears', solved: [{ flag: 'gears' }, { sound: 'power' }, { say: 'Teeth find teeth. The gate goes up in jerks, like something being woken.' }] }], { again: 'The gate stays up.' }),
  i('tunnelwall', 'tunnel', 'w', 'symbol', 'A bare patch of wall', [{ flag: 'tunnel_note' }, { say: 'In the slant of the flashlight, scratches turn into letters:\n\n"M. and S. were here. We dug this so nobody can ever lock us in. 1931."\n\nTwo small handprints, side by side.' }], { need: { fn: 'lamp' }, needSay: 'Bare rock. Or nearly. If you had a light to hold across it...', again: '"So nobody can ever lock us in."' }),
  i('mirrors', 'school', 'm', 'machine', 'A bench of mirrors', [{ puzzle: 'beam', solved: [{ flag: 'lens' }, { say: 'The beam touches the far wall, and the wall opens. A teacher\'s idea of a cupboard.' }] }], { need: { flags: ['plate'] }, needSay: 'Mirrors on pivots, and a lamp that doesn\'t light. A cable runs from the bench to a steel plate in the floor. The plate springs back when you step off it. It wants something heavy.', again: 'The light still lies across the room like a ruler.' }),
  i('teacher', 'school', 'n', 'book', 'The teacher\'s desk', [{ flag: 'teacher_note' }, { item: ['battery', 2] }, { say: '"To whoever solves it. You were always going to be one of mine.\n\nThey have asked us to teach the children that there was a fire on the 19th. I taught them light instead. It goes where it is sent, and it can be bent, but it never forgets where it came from."' }], { again: '"It never forgets where it came from."' }),
  i('nightradio', 'world', at('tower', 5.5, 6), 'tape', 'A handset, whispering', [{ flag: 'nightradio' }, { say: 'It only speaks after dark. A list of ordinary things, read by somebody who is trying not to cry: "Kettle. Window. Third step. Yellow paint. Good night. Good night."' }], { when: { ch: 7 }, need: { fn: 'night' }, needSay: 'Dead, by daylight. There is a note taped to it: "after ten."', again: 'Only the wind now. "Good night," you say, in case.' }),
  i('rest1', 'world', at('hut', 5, 3), 'fire', 'Rest by the fire', [{ fn: 'rest' }], { keep: true }), i('rest2', 'world', at('camp', 0.9, 1.3), 'none', 'Rest a while', [{ fn: 'rest' }], { keep: true }), i('rest3', 'shelter', 't', 'none', 'Rest on the bench', [{ fn: 'rest' }], { keep: true, off: [1.6, 1.6] }),
  // ---- What the village hides. Unmarked: see secrets.js ---------------------
  i('v_door', 'world', [-10, 29.1], 'door', 'Try the door', [{ flag: 'tried_door' }, { say: 'Locked. Through the gap in the curtains there is one chair, one table, and dust on both.' }], { keep: true, when: { not: ['drift_door'] } }),
  i('v_open', 'world', [-10, 29.1], 'ajar', 'The door is open', [{ ifThen: [{ flags: ['tried_door'], not: ['spare_in'] }, [{ say: 'It was locked yesterday. You tried it yourself.' }]] }, { ifThen: [{ not: ['tried_door', 'spare_in'] }, [{ say: 'Every other door in the square is shut. This one is open by the width of a hand.' }]] }, { flag: 'spare_in' }, go('spare')], { keep: true, when: { flags: ['drift_door'] } }),
  i('x_spare', 'spare', '@', 'exit', 'Go outside', [go('world', 'spare')], { keep: true }),
  i('watched', 'spare', 'p', 'photo', 'A photograph, face up', [{ fn: 'watched' }], { keep: true, when: { not: ['drift_empty'] } }),
  i('lookout', 'spare', 't', 'cups', 'A table, laid', [{ say: 'Two cups. One is empty. The other is full, and too hot to hold.\n\nThere are two lumps of sugar in the saucer.' }], { keep: true, when: { not: ['drift_empty'] } }),
  i('scarf', 'spare', 'm', 'coat', 'Something ochre on a hook', [{ say: 'A scarf. Ochre wool, darned at one end in brown because whoever darned it had run out of ochre.\n\nYour hand goes to your neck. You are wearing yours. You find the darn with your thumb.' }], { keep: true, when: { not: ['drift_empty'] } }),
  i('notebook', 'spare', 'c', 'book', 'A notebook on the sill', [{ fn: 'notebook' }], { keep: true, when: { not: ['drift_empty'] } }),
  i('sp_gone', 'spare', 't', 'none', 'An empty room', [{ say: 'No table. No scarf, no photograph, no cups. Four clean shapes in the dust where they stood.\n\nThe rest of the dust is years old, and there is only one set of footprints in it. Yours.' }], { keep: true, when: { flags: ['drift_empty'] } }),
  i('wireless', 'inn', 't', 'wireless', 'The wireless', [{ ifThen: [{ not: ['heard_wireless'] }, [{ say: 'A dance band, very far away. Mara keeps it turned down to almost nothing.' }]] }, { ifThen: [{ flags: ['heard_wireless'] }, [{ say: 'The dial hasn\'t moved. It is the same station it always was, and there is a dance band on it.' }]] }], { keep: true, off: [2.4, -2.75] }),
  i('bird2', 'house', 'j', 'small', 'Something small on the floor', [{ say: 'A small carved bird.\n\nYou take yours out of your pocket and hold them side by side. The same nick under the beak. The same wing that sticks.\n\nThis one isn\'t empty. There is a curl of paper inside, and two words on it: "Not yet."' }], { off: [1.6, 0.6], when: { flags: ['drift_bird'] }, again: 'You leave it where it is. The one in your pocket is still there. You check twice.' }),
  i('bell2', 'world', at('village', -14, -9), 'bellrope', 'The bell tower', [{ say: 'There is a rope.\n\nThere was a hook, and no rope. You remember the hook. This is old rope, gone smooth and dark at one place, and when you reach up, that is where your hand goes.' }], { keep: true, when: { flags: ['drift_bell'] } }),
  i('phrases', 'clinic', 'b', 'tape', 'A reel marked "Household, set 3"', [{ sound: 'static' }, { fn: 'phrases' }, { ifThen: [{ flags: ['heard_step'] }, [{ say: 'You have heard this before. The same words, with the same small breath in the middle.\n\nMara said it to you on your way out of the inn, as if she had only just thought of it.' }]] }, { ifThen: [{ not: ['heard_step'] }, [{ say: 'It is only a sentence about a step. You couldn\'t say why you want to sit down.' }]] }], { off: [0, 0.4], keep: true, when: { flags: ['drift_reel'] } }),
  i('dreamdoor', 'dream', 'z', 'exit', 'Open the door', [{ flag: 'dreamed' }, { fn: 'wake' }], { keep: true, off: [0, -0.6] }),
];

// Rules that fire by themselves when their condition becomes true.
export const RULES = [
  { when: { flags: ['w_elias', 'w_rowan', 'w_silas'], noev: ['E03'] }, do: [{ ev: 'E03' }] },
  { when: { flags: ['t1', 't2', 't3', 't4'], noev: ['E21'] }, do: [{ ev: 'E21' }] },
  { when: { flags: ['b1', 'b2', 'b3'], not: ['power'] }, do: [{ flag: 'power' }] },
];
// Places that set a flag when walked into: [zone, x, z, radius, flag, condition]
export const TRIGGERS = [
  ['world', 0, 14, 26, 'in_village', {}],
  ['world', ...at('bridge', -14, 0), 24, 'crossed', { ch: 3, fn: 'west' }],
  ['world', ...at('hut', 2, 5), 9, 'safe', { ch: 3, flags: ['towers'] }],
  ['cave', 'e', 6, 'chasm', { ch: 4 }],
  ['world', ...at('settlement'), 36, 'in_set', { ch: 6 }],
  ['world', ...at('valley'), 48, 'in_valley', { ch: 9 }],
];
// Where people stand. First match wins. (Conditions as usual.)
export const SPOTS = {
  mara: [[{ flags: ['revealed'] }, 'inn', 'B'], [{}, 'inn', 'B']],
  elias: [[{ ch: 6, maxCh: 6, flags: ['escaped'] }, 'world', at('settlement', 4, -26)], [{}, 'world', at('clinic', 4.4, 5.6)]],
  rowan: [[{ ch: 9 }, 'world', at('valley', -4, -40)], [{ ch: 3, maxCh: 3 }, 'world', at('gate', 0, 2)], [{}, 'world', at('gate', 14, 6)]],
  silas: [[{}, 'office', 's']],
  hermit: [[{ ch: 5 }, 'mon', 'x']],
  watcher: [[{ ch: 10, flags: ['archive_on'] }, 'sanctuary', 'w']],
};
export const EXITS = { arch: [P.settlement[0] + 8, P.settlement[1] - 28], shelter: [P.valley[0] + 44, P.valley[1] - 3], inn: at('inn', 0, 5), office: at('office', -7, 0), house: at('house', -9.5, 0), cave: at('cave', 0, 3), monastery: at('monastery', 0, 14.5), tower: at('tower', 0, 7.5), ropeE: [-55, 24], ropeW: [-85, 24], clinic: at('clinic', 0, 6.4), school: [P.settlement[0] - 22, P.settlement[1] - 1], well: at('village', 0, 5.4), spare: [-10, 27.3] };
/** Things heavy enough to matter: [zone, x or anchor, z, size]. */
export const CRATES = [['school', 'q', 0, 1], ['world', P.village[0] + 13, P.village[1] + 7, 0.9], ['world', P.village[0] - 27, P.village[1] + 15, 1], ['world', P.settlement[0] - 14, P.settlement[1] + 6, 1.1], ['facility', 'q', 3.4, 1]];
