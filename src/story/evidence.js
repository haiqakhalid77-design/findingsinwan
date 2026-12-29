// Complete evidence list. `truth` is only displayed after the ending.
// rel: reliability high | medium | low.   cat: physical | document | audio | testimony | environment | personal
const e = (id, ch, cat, title, loc, source, rel, links, desc, truth, extra = {}) =>
  ({ id, ch, cat, title, loc, source, rel, links, desc, truth, ...extra });

export const EVIDENCE = Object.fromEntries([
  e('E01', 1, 'document', 'Torn missing-person notice', 'Ashwood noticeboard', 'Reassembled fragments', 'medium', ['E25'], 'MISSING: SINWAN. The date has been cut away. Where a photograph should be, the paper is clean. Nothing was ever glued there.', 'Mara made it after your last visit and could not bring herself to add your face.'),
  e('E02', 1, 'environment', 'Unusual symbol', 'Behind the inn', 'Own observation', 'high', ['E18', 'E20'], 'An open ring crossed by three arcs, cut into the stone at shoulder height. The edges are sharp.', 'Project Echo\'s site mark. You cut this one yourself, at your own shoulder height.'),
  e('E03', 1, 'testimony', 'Three witness statements', 'Ashwood Village', 'Elias, Rowan, Silas', 'low', ['E21'], 'The doctor says nobody is missing. The ranger found tracks and will not say where they ended. The archivist has the name in his index and no page behind it.', 'All three knew exactly who was asking.'),
  e('E04', 1, 'document', 'Unusual travel record', 'Village office', 'Road ledger', 'medium', ['E26'], 'Arrivals and departures on the Frontier road. One traveller is entered as arriving four times. There is no matching departure, and the name column has been scraped thin.', 'Four arrivals. All of them yours.'),
  e('E05', 1, 'document', 'Folded note', 'Outside your room', 'Unknown', 'low', ['E07'], '"Stop asking where Sinwan went. Ask why you came back."', 'Your handwriting, from the last time.'),

  e('E06', 2, 'physical', 'Two cups', 'Abandoned house', 'Own observation', 'high', ['H1'], 'Two cups on the table of an empty house. No dust in either. One was set down by someone left-handed.', 'Mara sat across from you here, on every return. You are left-handed.'),
  e('E07', 2, 'document', 'Journal with missing pages', 'Abandoned house', 'Sinwan (attributed)', 'medium', ['E05', 'E10'], 'Eleven pages cut out cleanly. What is left is weather, headaches, and one line repeated: "The room is not the room."', 'Your journal. You cut the pages out so you would not read them too soon.'),
  e('E08', 2, 'physical', 'Damaged photograph', 'Abandoned house', 'Unknown', 'medium', ['E27'], 'Six people in front of a concrete wall. One face has been burned away with something small and patient, like a cigarette.', 'The burned face is yours.'),
  e('E09', 2, 'audio', 'Tape from the locked box', 'Hidden storage room', 'Unknown voice', 'medium', ['E16'], '"If you hear this, don\'t trust the version of the story they give you." Then, under the hiss, someone breathing.', 'Your voice. Your breathing.'),
  e('E10', 2, 'physical', 'Child\'s drawing', 'Abandoned house', 'Unknown', 'medium', ['E18'], 'A house beneath two suns, in crayon. On the back: two notches and "for my birthday, the 8th".', 'Yours, from before. Echo used it as an anchor image.'),
  e('E11', 2, 'physical', 'Covered mirror', 'Abandoned house', 'Own observation', 'high', ['H7'], 'A cloth is nailed over the bedroom mirror, from the inside of the room. The glass beneath has a crack shaped like a river with one branch.', 'You covered it. On the third return, your own face was what broke you.'),
  e('E12', 2, 'physical', 'Wet footprint', 'Your room at the inn', 'Own observation', 'high', ['E13'], 'One wet print on the floorboards, pointing in. The tread matches the boots you are wearing.', 'You had been sleepwalking to the house.'),

  e('E13', 3, 'physical', 'Tracks that double back', 'Blackpine Forest', 'Own observation', 'high', ['E12'], 'Someone walked this trail, turned round, and walked it again. And again. Different weeks, the same stride.', 'Every one of your returns.'),
  e('E14', 3, 'physical', 'Broken compass', 'Blackpine campsite', 'Own observation', 'high', [], 'The needle is not stuck. It turns slowly, always settling on Hollow Mountain rather than north.', 'The facility\'s magnets are still live.'),
  e('E15', 3, 'environment', 'Warm campfire', 'Blackpine campsite', 'Own observation', 'high', ['E06'], 'Embers under wet ash. One bedroll, two places to sit.', 'The Watcher waited here for you to arrive.'),
  e('E16', 3, 'audio', 'Forest recording', 'Blackpine campsite', 'Unknown voice', 'medium', ['E09'], '"You said you would remember this time." A click. The same sentence again, and the second voice is yours.', 'Both voices are yours.'),
  e('E17', 3, 'document', 'Marked map', 'Blackpine campsite', 'Unknown', 'medium', [], 'A walker\'s map with one route inked to Hollow Mountain. The ink has been gone over many times.', 'Your route.'),

  e('E18', 4, 'environment', 'Wall of dates', 'Hollow Mountain cave', 'Own observation', 'high', ['E02'], 'Dates painted in a column. The oldest is 1971. The last is 17 OCT 1974, and after it the paint simply stops.', 'The project\'s sessions. The last is the day you opened the doors.'),
  e('E19', 4, 'personal', 'Wooden bird', 'Hollow Mountain cave', 'Own memory', 'low', ['H3'], 'A thumb-sized carved bird. You turned the left wing before you knew it turned. It opens. It is empty.', 'You carved it during the second year.'),
  e('E20', 4, 'document', 'Project Echo document', 'Sealed chamber', 'Official file', 'high', ['E02', 'E32'], 'PROJECT ECHO. Almost everything is burned. One sentence survives: "The reconstruction subject must not be allowed to recover the original sequence."', 'The administrator\'s order concerning you.'),

  e('E21', 5, 'testimony', 'Four testimonies', 'Mountain monastery', 'Former residents', 'low', ['E22', 'E03'], 'Four accounts of one night. Four different fires, four different doors. One date.', 'Four people who saw you open the doors.'),
  e('E22', 5, 'document', 'Interviewer\'s note', 'Mountain monastery', 'Unknown', 'high', ['E21'], '"Witness 3 reinterviewed (ninth session). Recollection now satisfactorily reconstructed."', 'Silas\'s sessions, run on the villagers after the incident.'),
  e('E23', 5, 'document', 'Map to the settlement', 'Mountain monastery', 'The Hermit', 'medium', [], 'An old survey sheet. A settlement east of here has been painted over in green, as if it were forest.', 'Where the staff and their families lived.'),
  e('E24', 5, 'physical', 'The Hermit\'s key', 'Mountain monastery', 'The Hermit', 'high', [], 'A heavy archive key. The tag was cut off years ago; the string has been kept.', 'His own staff key.'),

  e('E25', 6, 'document', 'School register', 'Forgotten Settlement', 'Settlement school', 'high', ['E01'], 'Every name in a neat hand. One line has been cut out with a blade, through eleven consecutive pages.', 'Your name.'),
  e('E26', 6, 'document', 'Incident record', 'Settlement archive', 'Reconstructed file', 'high', ['E04', 'E20'], 'Rebuilt in order: a programme to reconstruct memories; subjects in distress; an incident on 17 October 1974; then eleven days of paperwork explaining that nothing happened.', 'The cover-up, in its own words.'),
  e('E27', 6, 'physical', 'Group photograph', 'Settlement archive', 'Unknown', 'medium', ['E08', 'H4'], 'Staff outside a concrete door. One person faces away from the camera. When you touch the paper your hand knows how cold that wall was.', 'You, facing the door.'),

  e('E28', 7, 'audio', 'Hidden transmission', 'The Watchtower', 'Two voices', 'high', ['N:mara'], 'Under two layers of noise: "...asked about the house today. I gave them the room with the good window." The Watcher answers: "Keep them warm. Keep them slow."', 'Mara\'s nightly report.'),
  e('E29', 7, 'document', 'Placement log', 'The Watchtower', 'The Watcher', 'high', [], 'A list of objects and the places they were left: compass, campsite. Map, campsite. Beside three entries, in another ink: "NOT OURS. Leave it."', 'The Watcher planted some clues. The rest were yours.'),
  e('E30', 7, 'document', 'Room Four ledger', 'Ashwood inn', 'Mara Venn', 'high', ['E28'], 'Four years of dates. "Came back. Did not know me." "Came back. Took sugar this time." "Came back." The guest\'s name is left blank each time.', 'Every return, kept by someone who missed you.'),
  e('E31', 7, 'physical', 'Access key', 'Ashwood inn', 'Mara Venn', 'high', [], 'A steel key stamped with the open ring.', 'Kept by Mara since the night of the fire.'),

  e('E32', 8, 'document', 'Subject record ECHO-01', 'Underground facility', 'Official file', 'high', ['E34', 'E20'], '"Subject displays strong resistance to identity reconstruction." Below it: "Do not allow the subject to remember the name." Status: RELEASED. LIVING.', 'Your file.'),
  e('E33', 8, 'audio', 'Experiment recording', 'Underground facility', 'Unknown voice', 'medium', ['E16'], 'Five fragments in order: a photograph held up, a name spoken, a light breaking, a door closing, someone leaving. "If you\'re hearing this, then the process failed."', 'Your last session.'),
  e('E34', 8, 'document', 'Medical record', 'Underground facility', 'Dr E. Rook', 'high', ['E32'], 'Discharge, 2 November 1974. "Patient is calm. Patient does not ask about the name." The patient\'s own name is a blank rectangle.', 'Elias signed you out.'),

  e('E35', 9, 'document', 'Message on the shelter wall', 'Silent Valley', 'Sinwan', 'medium', ['E05'], '"I left because staying meant forgetting twice. If they say I was taken, they are being kind. I walked. I left the door open behind me."', 'You wrote this on your last visit.'),
  e('E36', 9, 'audio', 'Final recording', 'Silent Valley', 'Recorded voice', 'medium', ['E16', 'E33'], '"You keep searching for me. You keep asking everyone who I was. But if you have reached this place, you already know the answer."', 'You, to yourself.'),
  e('E37', 9, 'document', 'Complete timeline', 'Silent Valley', 'Assembled from evidence', 'high', ['E26'], 'Seven events in order, from the first session to a return. The last line has no name beside it, only the word "returns".', 'Yours.'),
  e('E38', 10, 'audio', 'Original recording', 'Hidden Sanctuary', 'Project Echo archive', 'high', [], '"My name is Sinwan."', 'My name is Sinwan.', { spoiler: true }),

  e('H1', 3, 'physical', 'Fingerprint on the second cup', 'Abandoned house', 'Own observation', 'high', ['E06'], 'A fresh print on the glaze. You press your thumb beside it to compare the size. The whorls agree.', 'You drank from it last night.', { hidden: true }),
  e('H2', 3, 'audio', 'Sentence you never said', 'Blackpine Forest', 'Your own voice', 'medium', ['E16'], 'A second recorder, wedged in a pine. Your voice: "Turn the left wing first." You have never said that.', 'You had forgotten saying it.', { hidden: true }),
  e('H3', 5, 'testimony', 'A familiar phrase', 'Mountain monastery', 'The Hermit', 'low', ['E19'], 'The Hermit said "I\'m looking for someone" with exactly your pause in the middle.', 'He was quoting you.', { hidden: true }),
  e('H4', 6, 'physical', 'Reflection in a photograph', 'Forgotten Settlement', 'Own observation', 'low', ['E27'], 'A cracked picture of a shop window. Whoever took it is reflected in the glass: no face, but an ochre scarf like the one you are wearing.', 'You were holding the camera.', { hidden: true }),
  e('H5', 7, 'audio', 'The word "again"', 'The Watchtower', 'The Watcher', 'medium', ['H6'], 'The end of the tape, past the point most people would stop listening. The Watcher, tired: "They\'re on the road again."', 'Again, because it was the fourth time.', { hidden: true }),
  e('H6', 8, 'document', 'File ECHO_01', 'Underground facility', 'Unindexed file', 'high', ['H5'], 'Behind the drawer rather than in it. A list of four return dates, and a note: "Sealed section remains powered. Not our decision. See ECHO-00."', 'Someone above the Watcher kept part of the project running.', { hidden: true }),
  e('H7', 10, 'physical', 'The same crack', 'Hidden Sanctuary', 'Own observation', 'high', ['E11'], 'The sanctuary mirror is cracked like a river with one branch. It is the same crack as the mirror in the house, reversed.', 'The house\'s bedroom was a copy of this room, or this room of it. Echo built stages.', { hidden: true }),
].map(x => [x.id, x]));

export const HIDDEN = Object.values(EVIDENCE).filter(x => x.hidden).map(x => x.id);
export const CATS = { physical: 'Physical', document: 'Document', audio: 'Audio', testimony: 'Testimony', environment: 'Environment', personal: 'Personal' };
