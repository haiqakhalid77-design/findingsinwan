// Evidence board: people, places, valid connections and theories.
export const NODES = {
  'N:mara': 'Mara Venn', 'N:elias': 'Elias Rook', 'N:rowan': 'Rowan Hale', 'N:silas': 'Silas Venn', 'N:hermit': 'The Hermit', 'N:watcher': 'The Watcher',
  'P:village': 'Ashwood Village', 'P:house': 'Abandoned house', 'P:forest': 'Blackpine Forest', 'P:mountain': 'Hollow Mountain', 'P:settlement': 'Forgotten Settlement',
};
// Valid links. Anything else the player draws stays pinned as an unproven theory.
export const LINKS = [
  { id: 'I_hand', a: 'E05', b: 'E07', text: 'The note at my door and the journal are in the same handwriting.', opens: 'Ask Mara about the handwriting.' },
  { id: 'I_cups', a: 'E06', b: 'N:mara', text: 'The cups in the empty house are inn cups. Mara has been sitting there with someone.', opens: 'Ask Mara who she has tea with.' },
  { id: 'I_boots', a: 'E12', b: 'E13', text: 'The print in my room and the tracks in Blackpine were made by the same boots.', opens: 'Ask Rowan about the boots.' },
  { id: 'I_voice', a: 'E09', b: 'E16', text: 'The locked-box tape and the forest recording share a voice.', opens: 'Ask the Hermit about the voice.' },
  { id: 'I_symbol', a: 'E02', b: 'E20', text: 'The "ancient" symbol is a site mark. It belongs to Project Echo.', opens: 'Everything marked with the ring belongs to one organisation.' },
  { id: 'I_dates', a: 'E02', b: 'E18', text: 'The mark and the dates were painted within the same few years. Nothing about this is old.' },
  { id: 'I_magnet', a: 'E14', b: 'P:mountain', text: 'Something in or near Hollow Mountain is pulling compasses off north. It is still switched on.' },
  { id: 'I_silas', a: 'E04', b: 'E26', text: 'The scraped ledger and the cover-up paperwork use the same ink and the same careful hand.', opens: 'Ask Silas about the altered dates.' },
  { id: 'I_coached', a: 'E21', b: 'E22', text: 'The four witnesses did not misremember. They were rehearsed.', opens: 'Ask Elias about rehearsed memories.' },
  { id: 'I_blank', a: 'E01', b: 'E25', text: 'The blank on the notice and the hole in the register are the same absence. Somebody is removing one person, everywhere.' },
  { id: 'I_photos', a: 'E08', b: 'E27', text: 'The same wall and the same people in both photographs. The burned face and the turned back may be one person.' },
  { id: 'I_mara', a: 'E28', b: 'N:mara', text: 'The voice on the hidden transmission is Mara\'s. She has been reporting on me.', opens: 'Confront Mara.' },
  { id: 'I_patient', a: 'E32', b: 'E34', text: 'ECHO-01 was treated by Elias and walked out alive. Sinwan may still be living.', opens: 'Ask Elias about the patient.' },
  { id: 'I_phrase', a: 'E19', b: 'H2', text: '"Turn the left wing first." The recording was describing the wooden bird.' },
  { id: 'I_again', a: 'H5', b: 'H6', text: 'Four returns. "Again." And part of the project was still powered after everyone left.', opens: 'Something in the archive is sealed, and still running.' },
  { id: 'I_mirror', a: 'E11', b: 'H7', text: 'One crack, two mirrors. One of these rooms was built to imitate the other.' },
];
// First matching rule wins. status: confirmed | partial | unverified | contradicted
export const THEORIES = [
  { id: 'T1', text: 'Sinwan left the village.', when: { ch: 1 }, rules: [[{ ev: ['E34'] }, 'confirmed'], [{ ev: ['E13'] }, 'contradicted'], [{}, 'unverified']] },
  { id: 'T2', text: 'Sinwan went into the forest.', when: { ev: ['E03'] }, rules: [[{ ev: ['E13', 'E16'] }, 'partial'], [{}, 'unverified']] },
  { id: 'T3', text: 'Someone has been using the abandoned house.', when: { ev: ['E06'] }, rules: [[{ ev: ['H1'] }, 'confirmed'], [{ links: ['I_cups'] }, 'confirmed'], [{}, 'partial']] },
  { id: 'T4', text: 'The symbol is ancient.', when: { ev: ['E02'] }, rules: [[{ links: ['I_symbol'] }, 'contradicted'], [{ links: ['I_dates'] }, 'contradicted'], [{}, 'unverified']] },
  { id: 'T5', text: 'Sinwan knew me.', when: { ev: ['E05'] }, rules: [[{ ev: ['E36'] }, 'partial'], [{}, 'unverified']] },
  { id: 'T6', text: 'Sinwan was seen at the monastery.', when: { ch: 5 }, rules: [[{ ev: ['E21'] }, 'contradicted'], [{}, 'unverified']] },
  { id: 'T7', text: 'Sinwan is dead.', when: { ch: 4 }, rules: [[{ ev: ['E32'] }, 'contradicted'], [{}, 'unverified']] },
  { id: 'T8', text: 'The village is protecting someone.', when: { ev: ['E03'] }, rules: [[{ ev: ['E30'] }, 'partial'], [{}, 'unverified']] },
  { id: 'T9', text: 'The village is protecting itself.', when: { ch: 5 }, rules: [[{ ev: ['E26'] }, 'confirmed'], [{}, 'unverified']] },
  { id: 'T10', text: 'Every clue I found was planted.', when: { ev: ['E29'] }, rules: [[{ ev: ['E29'] }, 'contradicted']] },
];
// Open questions shown in the journal until answered.
export const QUESTIONS = [
  { text: 'Who was Sinwan?', when: { ch: 1 }, done: { flags: ['revealed'] } },
  { text: 'Why is the photograph on the notice blank?', when: { ev: ['E01'] }, done: { flags: ['revealed'] } },
  { text: 'Who left the note outside my room?', when: { ev: ['E05'] }, done: { flags: ['mara_note'] } },
  { text: 'Who drinks from the second cup?', when: { ev: ['E06'] }, done: { links: ['I_cups'] } },
  { text: 'Why did the footprint match my boots?', when: { ev: ['E12'] }, done: { flags: ['revealed'] } },
  { text: 'Whose voice is on the tapes?', when: { ev: ['E09'] }, done: { flags: ['revealed'] } },
  { text: 'What does the symbol mean?', when: { ev: ['E02'] }, done: { links: ['I_symbol'] } },
  { text: 'What was Project Echo?', when: { ev: ['E20'] }, done: { ev: ['E26'] } },
  { text: 'What happened on 17 October 1974?', when: { ev: ['E21'] }, done: { ev: ['E37'] } },
  { text: 'Who has been steering my investigation?', when: { ev: ['E26'] }, done: { links: ['I_mara'] } },
  { text: 'Is Sinwan alive?', when: { ev: ['E32'] }, done: { flags: ['revealed'] } },
  { text: 'Who is ECHO-00?', when: { ev: ['H6'] }, done: { flags: ['never'] } },
];
// Optional side investigations.
export const SIDE = [
  { id: 'S1', title: 'The second cup', text: 'Go back to the house after dark and look at the cups again.', when: { ch: 3, ev: ['E06'] }, done: { ev: ['H1'] } },
  { id: 'S2', title: 'The boots in Blackpine', text: 'Connect the two sets of prints, then ask Rowan about them.', when: { ev: ['E12', 'E13'] }, done: { flags: ['rowan_boots'] } },
  { id: 'S3', title: 'The archivist\'s ink', text: 'Compare the travel ledger with the incident record, then ask Silas.', when: { ev: ['E04', 'E26'] }, done: { flags: ['silas_admits'] } },
  { id: 'S5', title: 'The forced cabinet', text: 'Something was taken from the clinic years ago. The cabinet may still remember by whom.', when: { ch: 1, flags: ['w_elias'] }, done: { flags: ['prints'] } },
  { id: 'S6', title: 'A way under the clinic', text: 'Pell says there is a tunnel. Find where it goes, and who dug it.', when: { flags: ['clinic_cellar'] }, done: { flags: ['tunnel_note'] } },
  { id: 'S7', title: 'The lens room', text: 'There are steps down beside the settlement school. The teacher left something behind for a clever child.', when: { flags: ['in_set'] }, done: { flags: ['teacher_note'] } },
  { id: 'S8', title: 'After ten', text: 'The handset below the watchtower only speaks at night.', when: { ch: 7, flags: ['in_tower'] }, done: { flags: ['nightradio'] } },
  { id: 'S4', title: 'The end of the tape', text: 'The watchtower tape runs longer than the message on it.', when: { ev: ['E28'] }, done: { ev: ['H5'] } },
];
