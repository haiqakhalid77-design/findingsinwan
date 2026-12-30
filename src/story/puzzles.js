// Puzzle data. Every solution can be deduced from what is on screen or in evidence.
export const PUZZLES = {
  notice: {
    type: 'arrange', title: 'The noticeboard', hint: 'Count the nail holes on each scrap, then match rust to rust. The oldest paper has the brownest nails.',
    intro: 'Notices have been pulled down in a hurry. The nail marks are still in the wood. Put each scrap back where it hung.',
    slots: [
      { id: 'a', label: 'Two nails, side by side. Heavy rust.' }, { id: 'b', label: 'One nail, top centre. Clean.' },
      { id: 'c', label: 'Four nails, one at each corner. Heavy rust.' }, { id: 'd', label: 'Three nails in a row. Light rust.' }, { id: 'e', label: 'Two nails, side by side. Clean.' },
    ],
    items: [
      { id: '1', label: 'Bake sale, 3 September', sub: 'One hole at the top. This month\'s.', slot: 'b' },
      { id: '2', label: '"MISSING:" (the rest is gone)', sub: 'Two holes. Brown stains.', slot: 'a' },
      { id: '3', label: 'A sheet with a clean blank square', sub: 'Four corner holes. Brown stains.', slot: 'c' },
      { id: '4', label: 'Road closed, spring thaw', sub: 'Three holes in a line.', slot: 'd' },
      { id: '5', label: '"SINWAN", in larger type', sub: 'Two holes. Bright metal flecks: re-hung recently.', slot: 'e' },
    ],
  },
  box: {
    type: 'dials', title: 'The locked memory box', solution: [3, 8, 1, 7], hint: 'Four clues are marked with one, two, three and four notches. Each gives a day of the month.',
    intro: 'Four number dials. Beside each dial somebody has filed notches: one, two, three, four.',
    clues: [
      { flag: 'c_calendar', text: 'Calendar (one notch): the 3rd of March, circled.' }, { flag: 'c_drawing', text: 'Child\'s drawing (two notches): "for my birthday, the 8th".' },
      { flag: 'c_scratch', text: 'Scratched on the wall (three notches): "in the dark since the 1st".' }, { flag: 'c_page', text: 'Torn journal page (four notches): "On the 7th they let me see the sky."' },
    ],
  },
  wall: {
    type: 'panels', title: 'The memory wall', hint: 'Village stone, box lid, forest signal, child\'s drawing. Each panel wants the thing you already found.',
    intro: 'Four stone panels turn on greased bearings. Stone this old is not usually greased.',
    panels: [
      { label: 'A mark', options: ['Closed ring, three arcs', 'Open ring, two arcs', 'Open ring, three arcs', 'Spiral'], answer: 2, clue: 'The symbol behind the inn (E02).' },
      { label: 'A date', options: ['3 MAR', '17 OCT', '2 NOV', '8 JUN'], answer: 1, clue: 'Stamped in the lid of the locked box, and last on the wall of dates.' },
      { label: 'A sound', options: ['long / rising / two short', 'two short / long / rising', 'two short / rising / long', 'rising / long / two short'], answer: 2, clue: 'The order in which the three towers answered.' },
      { label: 'A picture', options: ['House, one sun', 'House, two suns', 'Tree, two suns', 'House, no sun'], answer: 1, clue: 'The child\'s drawing (E10).' },
    ],
  },
  testimony: {
    type: 'testimony', title: 'The four testimonies', answer: 'date', hint: 'Doors, colours and weather all disagree. Look at the plainest detail.',
    intro: 'Four people describe one night. Which single detail do all four share?',
    texts: [
      { who: 'A baker', t: 'It was the seventeenth of October. It was raining hard. The fire was in the east hall, and the smoke was white. A man shouted. I left by the kitchen door.' },
      { who: 'A schoolteacher', t: 'The night was dry and very clear. I had marked the register for the 17th of October. The fire was in the roof, with black smoke. Nobody made a sound.' },
      { who: 'A driver', t: 'Snow, I think. Smoke, yellowish, out of the ground. A woman was singing. They told us to use the main gate. My logbook says 17.10.' },
      { who: 'A child, aged nine', t: 'It was the day after my birthday, and my birthday is the 16th of October. It was windy. There was no smoke at all. The lights went out and somebody opened every door.' },
    ],
    options: [{ id: 'weather', label: 'The weather' }, { id: 'smoke', label: 'The colour of the smoke' }, { id: 'date', label: 'The date' }, { id: 'voice', label: 'Who was heard' }, { id: 'exit', label: 'The way out' }],
  },
  archive: {
    type: 'arrange', title: 'Archive reconstruction', hint: 'Read the cross-references. Each page mentions the one before it.',
    intro: 'Scorched pages, no page numbers. Put them in order by date, signature and what each one refers to.',
    slots: ['First', 'Second', 'Third', 'Fourth', 'Fifth'].map((l, i) => ({ id: 's' + i, label: l })),
    items: [
      { id: '4', label: 'Notice to all residents', sub: '"Further to Mr V.\'s amendment, the date of the electrical fault is the 19th." Ink: black.', slot: 's3' },
      { id: '1', label: 'Charter', sub: '"A programme to reconstruct memory from testimony." Signed by all six. Ink: blue.', slot: 's0' },
      { id: '5', label: 'Closing memorandum', sub: '"Residents having accepted the notice, the settlement may be vacated."', slot: 's4' },
      { id: '3', label: 'Incident sheet, 17 October', sub: '"The distress noted in June has ended in the worst way. All doors found open."', slot: 's2' },
      { id: '2', label: 'Progress report, June', sub: '"Since the charter, subjects recall events we only described to them. Some distress."', slot: 's1' },
    ],
  },
  radio: {
    type: 'radio', title: 'The watchtower transmission', target: { freq: 62, time: 35 }, tol: 4, hint: 'Tune the frequency until the hiss thins, then shift the timing until the three waves lie on top of one another.',
    intro: 'Three recordings on one tape, each covering the others. Find the frequency, then line them up in time.',
  },
  prints: { type: 'prints', title: 'A print on the cabinet', hint: 'Look at the middle first: a spiral, a hairpin or a hill. Then count which way it leans.', intro: 'You breathe on the steel, and a print comes up for a moment. Four cards from the parish record of witnesses. Which one matches?', answer: 'silas', lifted: [2, 0.55, 7], cards: [{ id: 'elias', name: 'E. Rook', p: [0, 0.2, 6] }, { id: 'mara', name: 'M. Venn', p: [1, -0.5, 7] }, { id: 'silas', name: 'S. Venn', p: [2, 0.55, 7] }, { id: 'tam', name: 'T. Holloway', p: [2, -0.6, 5] }] },
  beam: { type: 'beam', title: 'The lens room', hint: 'Work backwards from the lit square on the right. Which mirror has to be feeding it?', intro: 'Turn the mirrors until the beam reaches the plate on the right.', size: [6, 5], source: [0, 1], target: [5, 0], mirrors: [[3, 1], [3, 3], [1, 3], [1, 0]], blocks: [[4, 1], [2, 2], [5, 3], [0, 3], [2, 4]] },
  gears: { type: 'gears', title: 'The gate', hint: 'Two wheels mesh when their sizes add up to the distance between their pegs.', intro: 'The crank turns a wheel of 3. The gate needs the wheel of 2 on the far side to turn. Two pegs in between are empty.', drive: 3, last: 2, gaps: [7, 5, 3], tray: [1, 2, 3, 4, 5] },
  lock: { type: 'lock', title: 'The strongbox', hint: 'Wait for each pin to cross the bright band, then set it. They get a little faster.', intro: 'Four pins. Set each one as it passes the shear line.' },
  sequence: {
    type: 'arrange', title: 'The memory sequence', hint: 'You need light to see a photograph. A door closes before you hear somebody walk away from it.',
    intro: 'The reconstruction machine holds five fragments and no order. Match each to what you already know, and set them running.',
    slots: ['First', 'Second', 'Third', 'Fourth', 'Fifth'].map((l, i) => ({ id: 's' + i, label: l })),
    items: [
      { id: 'c', label: 'A broken light', sub: 'It goes out in the middle of a word. Whoever was speaking had just reached a name.', slot: 's2' },
      { id: 'e', label: 'A person leaving a room', sub: 'Footsteps on the far side of a shut door. (See the tracks in Blackpine.)', slot: 's4' },
      { id: 'a', label: 'A hand holding a photograph', sub: 'The room is brightly lit. "Tell us who this is." (See the burned face.)', slot: 's0' },
      { id: 'd', label: 'A door closing', sub: 'Heard, not seen. It is already dark.', slot: 's3' },
      { id: 'b', label: 'A voice saying a name', sub: 'An answer to a question about a picture. The name itself has been wiped.', slot: 's1' },
    ],
  },
  timeline: {
    type: 'arrange', title: 'The final timeline', hint: 'Your archive reconstruction, the discharge date (2 November) and the travel ledger settle the order.',
    intro: 'Seven grooves in the sanctuary door. Seven things that happened.',
    slots: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].map((l, i) => ({ id: 's' + i, label: l })),
    items: [
      { id: '4', label: 'Records are altered', sub: 'Two days after the fire.', slot: 's3' },
      { id: '7', label: 'Someone returns to the Frontier', sub: 'Autumn. The road ledger.', slot: 's6' },
      { id: '1', label: 'Project Echo begins', sub: 'The charter.', slot: 's0' },
      { id: '6', label: 'The name Sinwan is removed from every file', sub: 'A week after the discharge.', slot: 's5' },
      { id: '3', label: 'The incident', sub: '17 October 1974.', slot: 's2' },
      { id: '5', label: 'The subject leaves the facility', sub: 'Discharged 2 November.', slot: 's4' },
      { id: '2', label: 'The experiment encounters problems', sub: 'June, the year before.', slot: 's1' },
    ],
  },
  proof: {
    type: 'proof', title: 'The complete evidence', hint: 'Look for the item that answers the question by itself: a status, a record of a cover-up, a pair of matching prints.',
    intro: 'The archive asks three questions. Answer each with a piece of evidence.',
    questions: [
      { q: 'Did Sinwan survive?', accept: ['E32', 'E34'], say: 'RELEASED. LIVING.' },
      { q: 'Who removed the name?', accept: ['E26', 'E30', 'E22', 'E29'], say: 'The people who were left behind.' },
      { q: 'Who walked back up the road?', accept: ['E12', 'E13', 'E04', 'H1', 'H6'], say: 'The same boots. Every time.' },
    ],
  },
};
// The three signal towers (in-world puzzle).
export const TOWERS = {
  order: ['B', 'C', 'A'],
  sounds: { A: { text: 'one long, low tone', notes: [[196, 1.1]] }, B: { text: 'two short, high tones', notes: [[784, 0.18], [784, 0.18]] }, C: { text: 'three rising tones', notes: [[330, 0.25], [440, 0.25], [587, 0.35]] } },
};
