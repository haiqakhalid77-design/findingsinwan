// ============================================================================
//  STORY BIBLE — DEVELOPERS ONLY. MAJOR SPOILERS.
//  The authoritative source of truth. Every clue, line, puzzle and ending must
//  agree with this file. Nothing here is shown to players before the ending,
//  and `truth` / `secret` fields are never sent to the language model.
// ============================================================================

export const BIBLE = {
  title: 'Wild Frontier: The Mystery of Sinwan',
  truth: {
    identity: 'The protagonist is Sinwan. There is no missing stranger.',
    reason: 'Sinwan was subject ECHO-01 of Project Echo, a memory-reconstruction programme under the Frontier. Sinwan exposed it on 17 October 1974. In the fire that followed records burned and several people were left with conflicting memories. The administrator had Sinwan\'s memories deliberately fragmented, gave Sinwan a new identity and sent Sinwan away.',
    returns: 'Sinwan has come back before. Each time the memories surfaced too fast and collapsed, and Elias walked Sinwan back to the road. After the last failure Sinwan recorded messages and laid a trail, with the Hermit\'s help, so the next attempt would arrive at the truth slowly enough to survive it.',
    whyTheyLied: 'Mara, Elias and Silas each helped with the cover-up. They tell themselves they are protecting Sinwan. They are also protecting themselves.',
  },
  timeline: [
    { date: '3 March 1971', event: 'Project Echo begins beneath the Frontier.' },
    { date: 'June 1973', event: 'The experiment encounters problems: subjects begin remembering events that were only suggested to them.' },
    { date: '17 October 1974', event: 'Sinwan opens the doors and exposes the programme. Fire. The incident.' },
    { date: '19 October 1974', event: 'Silas alters the public records. Witnesses are interviewed until they agree.' },
    { date: '2 November 1974', event: 'Elias discharges the subject; the protagonist leaves the facility under a new identity.' },
    { date: '9 November 1974', event: 'The name Sinwan is removed from every official file.' },
    { date: 'Autumn 1981', event: 'The protagonist returns to Ashwood, looking for someone called Sinwan.' },
  ],
  playerName: 'The player chooses the investigator\'s name. In the story it is the false identity the administrator issued on 2 November 1974. Nobody may hint at that before the Chapter 10 reveal.',
  mysteries: {
    'The blank notice': 'Mara posted it after an earlier visit. There was never a photograph: she could not bring herself to add the face.',
    'The note at the door': 'Written by the protagonist on an earlier visit. Mara kept it, and delivered it.',
    'The two cups': 'Mara and the protagonist. Mara sat with the protagonist in the house on earlier visits; now the protagonist sleepwalks there.',
    'The wet footprint': 'The protagonist, sleepwalking to the house that used to be theirs.',
    'The unknown voice': 'The protagonist\'s own voice on worn tape.',
    'The figure in the trees': 'The Watcher, making sure the trail is being followed.',
    'The symbol': 'Project Echo\'s site mark: an open ring and three arcs, a sound returning.',
    'The spinning compass': 'The facility\'s reconstruction magnets, still faintly live.',
    'The Custodian': 'The last guard on the Watcher\'s payroll, still following a six-year-old order.',
    'The wandering landscape of the valley': 'Staged environments built by Project Echo to anchor suggested memories.',
  },
  finalRevelation: 'The person who has been searching for Sinwan is the person everyone has been describing.',
  endings: {
    A: { title: 'Remember Everything', rule: 'Always available. With 24 or more pieces of evidence the exposure holds up in public; with fewer it is doubted, but Sinwan is whole.' },
    B: { title: 'Leave the Past Behind', rule: 'Always available.' },
    C: { title: 'The Last Secret', rule: 'At least 5 hidden clues AND the "again" connection (H5 + H6) on the board.' },
  },
  canonNames: ['Sinwan', 'Mara', 'Venn', 'Elias', 'Rook', 'Rowan', 'Hale', 'Silas', 'Hermit', 'Watcher', 'Ashwood', 'Blackpine', 'Hollow', 'Mountain', 'Forgotten', 'Settlement', 'Silent', 'Valley', 'Frontier', 'Project', 'Echo', 'Forest', 'Village', 'October', 'November', 'March', 'June', 'I', 'Custodian', 'Sanctuary', 'Monastery', 'Watchtower', 'Doctor', 'Tam', 'Ines', 'Pell', 'Room', 'Four', 'God', 'ECHO'],
};

// Characters. `secret` is documentation. `persona` and `facts` (once their
// condition is met) are the only things the dialogue model is ever told.
export const NPCS = {
  mara: {
    name: 'Mara Venn', role: 'Innkeeper', relation: 'Sat with Sinwan on every earlier return.',
    secret: 'Helped conceal records after the incident, and reports the protagonist\'s movements to the Watcher by radio.',
    persona: 'Warm village innkeeper. Gentle, indirect, changes the subject when a question gets close. Never cruel. Sister of Silas the archivist.',
    voice: { pitch: 1.1, rate: 0.92 },
    facts: [
      { text: 'You say Sinwan once stayed at the inn, but you cannot give a date.' },
      { text: 'You avoid discussing Room Four.' },
      { text: 'You have admitted using the radio to report where the investigator goes.', when: { flags: ['mara_confronted'] } },
    ],
  },
  elias: {
    name: 'Elias Rook', role: 'Village doctor', relation: 'Treated Sinwan after the incident, and after each failed return.',
    secret: 'Treated the protagonist after the old incident and signed the discharge.',
    persona: 'Village doctor. Clinical, precise, defensive. Retreats into general statements about memory.',
    voice: { pitch: 0.9, rate: 1 },
    facts: [
      { text: 'You maintain that somebody simply left, and that no missing-person report exists.' },
      { text: 'You have admitted knowing of Project Echo.', when: { flags: ['elias_echo'] } },
      { text: 'You have admitted treating a patient after the incident.', when: { flags: ['elias_patient'] } },
    ],
  },
  rowan: {
    name: 'Rowan Hale', role: 'Forest ranger', relation: 'Never met Sinwan knowingly; has tracked every return.',
    secret: 'Has repeatedly found the protagonist\'s tracks in places they supposedly never visited.',
    persona: 'Forest ranger. Blunt, cautious, practical. Short sentences. Trusts tracks more than people.',
    voice: { pitch: 0.75, rate: 1.02 },
    facts: [
      { text: 'You found footprints leaving the village and will not say where they ended.' },
      { text: 'You think someone is watching the village.' },
      { text: 'You have admitted the tracks were always made by the same boots, year after year.', when: { flags: ['rowan_boots'] } },
    ],
  },
  silas: {
    name: 'Silas Venn', role: 'Archivist', relation: 'Erased Sinwan from the public record.',
    secret: 'Altered the public timeline of the disappearance to hide the facility.',
    persona: 'Village archivist. Formal, careful, obsessed with dates and who wrote what. Brother of Mara.',
    voice: { pitch: 0.85, rate: 0.88 },
    facts: [
      { text: 'Some pages of the village record are missing and you say damp took them.' },
      { text: 'You have admitted altering dates in the public record.', when: { flags: ['silas_admits'] } },
    ],
  },
  hermit: {
    name: 'The Hermit', role: 'Unidentified witness', relation: 'Designed the process used on Sinwan; later helped Sinwan lay the trail.',
    secret: 'A former researcher who helped design Project Echo.',
    persona: 'Elderly recluse in the ruined monastery. Cryptic, fragmented, emotionally intense. Ashamed of something old.',
    voice: { pitch: 0.65, rate: 0.8 },
    facts: [
      { text: 'You knew the name Sinwan. Your descriptions never agree with each other.' },
      { text: 'You have admitted that you once worked on Project Echo.', when: { flags: ['hermit_opened'] } },
    ],
  },
  watcher: {
    name: 'The Watcher', role: 'Unknown', relation: 'Administrator who ordered Sinwan\'s memories fragmented.',
    secret: 'Former Project Echo administrator. Wants the protagonist to remember enough to understand, and fears what follows.',
    persona: 'Controlled, unsettling, personal. Speaks as if this conversation has happened before.',
    voice: { pitch: 0.55, rate: 0.85 },
    facts: [{ text: 'You have watched the investigation from the start.' }],
  },
};
