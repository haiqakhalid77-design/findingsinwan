// Authored dialogue. This is canon: the game is fully playable with only this.
// truth: 'true' | 'partial' | 'lie' (used by the journal after the ending and by tests)
// critical topics are always spoken word for word, never rephrased by the model.
export const GREET = {
  mara: [
    [{ flags: ['revealed'] }, 'There you are. ...There you are.'],
    [{ flags: ['mara_confronted'] }, 'I won\'t pour unless you want me to.'],
    [{ flags: ['met_mara', 'hard_mara'], maxCh: 3 }, 'Come to tell me what I know? Sit down first, {name}. You\'re letting the warm out.'],
    [{ flags: ['met_mara'] }, 'Still up, {name}? I can put the kettle on.'],
    [{}, 'You\'re looking for a room?'],
  ],
  elias: [
    [{ flags: ['elias_echo'] }, 'I expected you sooner. Then I hoped you wouldn\'t come.'],
    [{ flags: ['w_elias', 'hard_elias'], maxCh: 5 }, 'Ah. The one who knows when I\'m lying. Are you sleeping?'],
    [{ flags: ['w_elias'] }, 'Are you sleeping? You don\'t look as though you\'re sleeping.'],
    [{}, 'Clinic\'s open. You don\'t appear to be bleeding.'],
  ],
  rowan: [
    [{ ch: 9 }, 'Didn\'t think you\'d get this far. Didn\'t think you\'d stop, either.'],
    [{ ch: 3, flags: ['rowan_forest'] }, 'Keep your light up and your voice down.'],
    [{ ch: 3 }, 'So you came. Trail starts here.'],
    [{ flags: ['w_rowan', 'soft_rowan'] }, '{name}. Saved you some tea. It\'s terrible.'],
    [{ flags: ['w_rowan'] }, '{name}. Weather\'s turning.'],
    [{}, 'You walked in off the south road. Most people drive.'],
  ],
  silas: [
    [{ flags: ['silas_admits'] }, 'I have started writing it down again. Correctly, this time.'],
    [{ flags: ['w_silas', 'soft_silas'] }, 'They\'re steadier today, {name}. The hands. I thought you might like to know.'],
    [{ flags: ['w_silas'] }, '{name}, isn\'t it. I wrote that down. Please don\'t lean on the ledgers.'],
    [{}, 'Records are available on request. Requests are to be made in writing. ...Very well. Ask.'],
  ],
  hermit: [
    [{ flags: ['hermit_opened'] }, 'Sit. The bell won\'t ring for a while yet.'],
    [{ flags: ['hermit_met'] }, 'You\'re still here. That\'s new.'],
    [{}, 'No. No visitors. ...Say something else. Say anything.'],
  ],
  watcher: [[{}, 'You found the door. I wondered which of you would.']],
};

const T = (id, label, keys, say, x = {}) => ({ id, label, keys: keys.split(' '), say, truth: 'partial', ...x });

export const TOPICS = {
  mara: [
    T('m_who', 'I\'m looking for someone.', 'looking someone find search missing sinwan name who', '"Then you\'ve come to the wrong place."\n\nYou tell her the name is Sinwan. Mara stops moving.\n\n"Where did you hear that name?"', {
      critical: true, when: { not: ['met_mara'] }, do: [{ flag: 'met_mara' }],
      choices: [
        { label: 'I don\'t remember where.', say: '"No," she says, very gently. "People often don\'t. Your room is at the end of the hall. It\'s made up already."', do: [{ trust: ['mara', 1] }, { flag: 'soft_mara' }] },
        { label: 'Does it matter?', say: '"It might, to someone." She wipes a clean glass. "Room at the end of the hall. It\'s made up already."', do: [] },
        { label: 'You know something.', say: '"I know a great many things, love. Mostly about soup." The smile takes a moment too long. "End of the hall."', do: [{ trust: ['mara', -1] }, { flag: 'hard_mara' }] },
      ] }),
    T('m_stay', 'Did Sinwan stay here?', 'stay stayed inn guest room sinwan here when date', '"Once. A while ago. I couldn\'t tell you the date." She looks at the calendar as if it might help, and it doesn\'t. "People come through this village all the time. Some leave. Some are remembered. Some are easier not to remember."', { when: { flags: ['met_mara'], noev: ['E08'] }, do: [{ flag: 'said_once' }] }),
    T('m_stay2', 'Did Sinwan stay here?', 'stay stayed inn guest room sinwan here when date', '"Here? No, love. Nobody by that name."\n\nShe says it easily. Then her eyes go to your coat, to the pocket with the photograph in it.\n\nYou haven\'t shown it to anybody.', { truth: 'lie', when: { flags: ['met_mara'], ev: ['E08'], not: ['shown_photo', 'said_never', 'mara_confronted'] }, do: [{ flag: 'said_never' }] }),
    T('m_stay3', 'Did Sinwan stay here?', 'stay stayed inn guest room sinwan here when date', '"Here? No, love. Nobody by that name." She says it easily, the way you say a thing you have been practising since breakfast.', { truth: 'lie', when: { flags: ['met_mara', 'shown_photo'], not: ['said_never', 'mara_confronted'] }, do: [{ flag: 'said_never' }] }),
    T('m_changed', 'That isn\'t what you told me before.', 'before told said once changed different story earlier contradict', '"Isn\'t it?" says Mara. "What did I say?"\n\nShe really does seem to want to know.', { when: { flags: ['said_once', 'said_never'], not: ['mara_confronted'] }, choices: [
        { label: 'You said "once, a while ago".', say: '"Then that\'s what I said." She turns a cup so that its handle faces you. It is on your left. "You\'ve a good memory," she says, and looks as if she wishes she hadn\'t.', do: [{ trust: ['mara', -1] }] },
        { label: 'Never mind. Perhaps I misheard.', say: '"Perhaps you did," she says, so gratefully that it is worse than if she had argued.', do: [{ trust: ['mara', 1] }] },
      ] }),
    T('m_met', 'Have we met before?', 'met before know me recognise seen familiar', '"I\'d have remembered," says Mara. She has put two sugars in your tea and pushed it across.\n\nYou didn\'t tell her you take sugar.', { truth: 'lie', when: { flags: ['met_mara'], not: ['mara_confronted'] } }),
    T('m_look', 'What did Sinwan look like?', 'look looked like face describe appearance tall young old', '"Oh, you know. Tired." She thinks about it. "Everyone who comes up that road looks tired."', { when: { flags: ['met_mara'] } }),
    T('m_room4', 'What\'s in Room Four?', 'four locked door room upstairs closed', '"Damp." Then, brightly: "Have you eaten?"', { truth: 'lie', when: { flags: ['met_mara'], not: ['mara_confronted'] } }),
    T('m_house', 'Someone has been inside that house.', 'house inside cups table abandoned two someone old', '"Old houses make noises."\n\nYou tell her about the two cups.\n\n"Then perhaps someone had company."\n\nWho?\n\n"You seem determined to find a person nobody can describe."', { critical: true, when: { ev: ['E06'] }, do: [{ flag: 'mara_house' }] }),
    T('m_hand', 'The note and the journal are in the same hand.', 'note handwriting journal hand wrote writing', 'She reads the note without needing to unfold it all the way. "Then whoever wrote it knew the house, didn\'t they? I\'d keep it somewhere dry."', { when: { links: ['I_hand'], not: ['mara_note'] } }),
    T('m_cups', 'Those are your cups, Mara.', 'cups yours tea sitting sugar drink', '"Yes." No smile, for once. "Somebody ought to sit with a person. Even if in the morning they don\'t remember being sat with."', { truth: 'true', when: { links: ['I_cups'] }, do: [{ trust: ['mara', 1] }, { flag: 'mara_cups' }] }),
    T('m_silas', 'Silas is your brother?', 'silas brother archivist records family', '"Older by a year, and he\'ll tell you the hour as well. He likes things written down. I like them to be over."', { truth: 'true', when: { flags: ['met_mara', 'w_silas'] } }),
    T('m_confront', 'I heard you on the radio, Mara.', 'radio transmission reported betrayed lie lied watcher told why heard you', 'She puts the cloth down and squares its corners.\n\n"Every night, at ten. Where you went. What you\'d found. Whether you were eating." A breath. "I told you Sinwan was last seen on the forest road because I was asked to. It was the long way round. The long way was meant to be kinder."\n\n"I kept the note, too. I was only supposed to burn it."', {
      critical: true, truth: 'true', when: { links: ['I_mara'], ev: ['E30'], not: ['mara_confronted'] }, do: [{ flag: 'mara_note' }],
      choices: [
        { label: 'I believe you meant to be kind.', say: '"Meaning to is the easy part." She takes a steel key from the string round her neck. It is warm. "This is what I should have given you the first night."', do: [{ flag: 'mara_confronted' }, { flag: 'mara_forgiven' }, { trust: ['mara', 2] }, { ev: 'E31' }] },
        { label: 'I don\'t trust you. Give me what you\'re hiding.', say: 'She nods as though you have quoted a price and it is fair. The key is on a string round her neck. She holds it out by the string, so that you won\'t have to touch her hand.', do: [{ flag: 'mara_confronted' }, { flag: 'mara_condemned' }, { trust: ['mara', -2] }, { ev: 'E31' }] },
        { label: 'Then keep reporting. Tell him what I want him to hear.', say: 'For the first time she looks frightened, and then, underneath it, delighted. "Ten o\'clock, then. I\'ll say you\'re in bed with a cold." She presses a key into your palm. "And this never happened."', do: [{ flag: 'mara_confronted' }, { flag: 'mara_turned' }, { trust: ['mara', 1] }, { ev: 'E31' }] },
      ] }),
    T('m_others', 'Who do you trust here?', 'trust friend others elias rowan people', '"Elias, with a fever. Rowan, with a door that sticks. My brother with anything at all, so long as it\'s written down." She folds a cloth. "I\'m not sure who I\'d want them to trust."', { truth: 'true', when: { flags: ['met_mara', 'w_silas'] } }),
    T('m_after', 'Who is the Watcher?', 'watcher who voice man radio', '"Somebody who used to sign the letters. He\'s never raised his voice to me. I\'d have stopped sooner if he had."', { truth: 'true', when: { flags: ['mara_confronted'] } }),
  ],
  elias: [
    T('e_missing', 'I\'m asking about a disappearance.', 'missing disappeared disappearance sinwan report know name', '"There is no missing-person report. I would have countersigned it." He caps his pen. "I heard the name. That\'s all. Somebody left. People are permitted to leave."', { truth: 'lie', when: {}, do: [{ flag: 'w_elias' }], choices: [
        { label: 'Of course. Sorry to have bothered you.', say: 'He seems almost disappointed. "Not at all," he says. "Mind the step."', do: [{ trust: ['elias', 1] }, { flag: 'soft_elias' }] },
        { label: 'You\'re lying, Doctor.', say: '"I am being careful," says Elias. "I can see how it might look the same from there."', do: [{ trust: ['elias', -1] }, { flag: 'hard_elias' }] },
        { label: 'What would persuade you to tell me more?', say: 'He thinks about it honestly, which surprises both of you. "Finding it out yourself," he says at last. "Then I wouldn\'t have told you."', do: [] },
      ] }),
    T('e_silas', 'How do you get on with Silas?', 'silas archivist get on friend like', '"He once did me a kindness by not mentioning something. I have been paying it off ever since, and I believe he thinks we are friends."', { truth: 'true', when: { flags: ['w_elias', 'w_silas'] } }),
    T('e_cabinet', 'Your cabinet has been forced.', 'cabinet forced broken prints fingerprints file missing', '"Yes." He doesn\'t turn round to look at it. "I was awake. I thought that if I pretended to be asleep it would be only one of us who had done something wrong."', { truth: 'true', when: { flags: ['prints'] }, do: [{ trust: ['elias', 1] }] }),
    T('e_met', 'You never met Sinwan?', 'met never meet knew remember them', '"Not that I remember."', { truth: 'lie', when: { flags: ['w_elias'], noev: ['E08'], not: ['elias_patient'] } }),
    T('e_met2', 'You never met Sinwan?', 'met never meet knew remember them photograph', '"Once, perhaps. In a corridor."\n\nHe hears himself say it. The clinic has no corridor.\n\n"I told you I didn\'t remember," says Elias, with great care. "I would like to go on having said that."', { truth: 'partial', when: { flags: ['w_elias'], ev: ['E08'], not: ['elias_patient'] } }),
    T('e_know', 'Do you know me, Doctor?', 'know me recognise before met seen familiar', '"I see a great many people." He has already taken a card from the drawer, without looking for it. He looks at it now, and puts it back.\n\n"What did you say you were called?"', { truth: 'lie', when: { flags: ['w_elias'], not: ['elias_patient'] } }),
    T('e_memory', 'Why does nobody agree about Sinwan?', 'agree memory remember different why describe everyone', '"Memory is not a recording. It changes. It fills gaps. Sometimes it invents things to protect us."', { truth: 'true', when: { flags: ['w_elias'] } }),
    T('e_sleep', 'I\'ve been having headaches.', 'headache headaches sleep tired dream sick ill deja', '"Since you arrived, or since before?" He writes down your answer before you give it, notices, and crosses it out.', { when: { ch: 2 } }),
    T('e_echo', 'You knew about Project Echo.', 'echo project knew programme facility research', '"I knew what they called it."\n\nWhat did they do?\n\n"They believed a person could be understood by collecting enough pieces."\n\nAnd were they right?\n\n"They were wrong about what those pieces would become."', { critical: true, truth: 'true', when: { ev: ['E26'], flags: ['escaped'] }, do: [{ flag: 'elias_echo' }] }),
    T('e_coached', 'The witnesses were rehearsed.', 'witnesses rehearsed coached testimonies interviews nine sessions', '"Repetition. Nine sessions, twelve sessions. By the end they were not lying. I want you to understand that. They were the most honest people I have ever spoken to, and nothing they said was so."', { truth: 'true', when: { links: ['I_coached'] } }),
    T('e_patient', 'You signed ECHO-01\'s discharge.', 'patient discharge signed record medical treated treat echo-01 doctor', '"I treated someone."\n\nHe looks at your hands, not your face.\n\n"They walked out of my door alive. It is the one thing in that building I am not ashamed of, and I have never been certain I was right."', { critical: true, truth: 'true', when: { ev: ['E34'] }, do: [{ flag: 'elias_patient' }],
      choices: [
        { label: 'You could have said so at the start.', say: '"Yes," he says. "I was hoping you wouldn\'t need me to."', do: [{ trust: ['elias', -1] }] },
        { label: 'Thank you for getting them out.', say: 'He takes off his glasses and is a long time cleaning them.', do: [{ trust: ['elias', 2] }] },
      ] }),
  ],
  rowan: [
    T('r_prints', 'What have you seen out there?', 'seen forest tracks footprints prints woods out saw sinwan disappearance', '"Prints. Leaving the village, heading west. One person, not running." A pause. "I followed them."\n\nWhere did they end?\n\n"Ask me something else."', { when: {}, do: [{ flag: 'w_rowan' }], choices: [
        { label: 'Keep it, then. Tell me when you\'re ready.', say: 'His shoulders come down an inch. "Huh," says Rowan. "All right. I might."', do: [{ trust: ['rowan', 1] }, { flag: 'soft_rowan' }] },
        { label: 'Where did they end, Rowan?', say: '"At my hut," he says, after a while. "Facing the door. Then they went away again. Happy?"', do: [{ trust: ['rowan', -1] }, { flag: 'hard_rowan' }] },
      ] }),
    T('r_folk', 'What do you make of the others here?', 'others people village mara elias silas think', '"Mara feeds me. Elias cheats at draughts and still loses. Silas..." He looks at the sky. "I came here after whatever it was. They all stop talking when I come in, very politely. You get used to it. No you don\'t."', { truth: 'true', when: { flags: ['w_rowan'] } }),
    T('r_watch', 'Do you think someone is watching the village?', 'watching watched watch someone village tower light', '"I know someone is. Light in the old tower some nights. By the time I climb up there, the kettle\'s warm and nobody\'s home."', { truth: 'true', when: { flags: ['w_rowan'] } }),
    T('r_forest', 'Show me where the trail starts.', 'trail start show forest blackpine follow begin go', '"I know these woods. But lately I keep finding tracks that don\'t make sense." He nods west. "Bridge is out in the middle, so take it at a run. Stay low if you hear wolves. If the weather breaks, get back over to my hut and don\'t stop for anything that looks like a person."', { critical: true, truth: 'true', when: { ch: 3, not: ['rowan_forest'] }, do: [{ flag: 'rowan_forest' }] }),
    T('r_towers', 'What are the three towers?', 'towers tower signal three old sound', '"Signal masts. Older hands say survey equipment. They\'re not old enough for that. Each one has its own call. Play them wrong and they answer back."', { truth: 'true', when: { ch: 3 } }),
    T('r_boots', 'The same boots made all of those tracks.', 'boots same tracks print my mine', 'He looks down at your feet and then, with some effort, back up.\n\n"Four autumns running. Same tread, same stride, same bad left heel. I kept thinking I\'d find whoever it was." He shakes his head. "I don\'t know what to tell you. I\'m telling you anyway."', { truth: 'true', when: { links: ['I_boots'] }, do: [{ flag: 'rowan_boots' }, { trust: ['rowan', 1] }] }),
    T('r_valley', 'What is this valley?', 'valley place here silent what', '"Off my maps. I came because the wolves won\'t." He points with his chin. "There\'s a tree I know from Blackpine. There\'s a house I know from Ashwood. They shouldn\'t be here. The fog\'s bad for you, too. Stay near the lanterns. Light the ones that are out."', { critical: true, truth: 'true', when: { ch: 9 }, do: [{ flag: 'rowan_valley' }] }),
    T('r_last', 'Did you ever see Sinwan?', 'ever see saw sinwan last face', '"Saw somebody. Last autumn, middle of the valley, sitting quite still and talking into a tape recorder." He thinks. "Never saw the face. I remember being glad about that, and I couldn\'t tell you why."', { truth: 'true', when: { ch: 9, flags: ['rowan_valley'] } }),
  ],
  silas: [
    T('s_records', 'Do you have a record of Sinwan?', 'record records sinwan file name index disappearance missing', '"The name is in my index. The page it refers to is not in my volume. Damp." He aligns a pencil with the edge of the desk. "A record is only useful if you know who wrote it, and why."', { truth: 'lie', when: {}, do: [{ flag: 'w_silas' }], choices: [
        { label: 'Are you all right? Your hands are shaking.', say: 'He puts them under the desk. "It\'s the cold," says Silas. Then: "Thank you. Nobody asks."', do: [{ trust: ['silas', 1] }, { flag: 'soft_silas' }] },
        { label: 'Say nothing, and run a finger down the empty page.', say: 'It comes away clean. No mould, no stain. He watches your finger the whole way down.', do: [{ trust: ['silas', -1] }, { flag: 'hard_silas' }] },
      ] }),
    T('s_mara', 'You and Mara are close?', 'mara sister close innkeeper family', '"We finish one another\'s sentences. It saves either of us from having to say the end of one."', { truth: 'true', when: { flags: ['w_silas', 'met_mara'] } }),
    T('s_prints', 'Your fingerprints are on the doctor\'s cabinet.', 'fingerprints prints cabinet doctor clinic stole took file', '"I took one folder. I meant to correct it and put it back." He is quiet. "One can\'t, of course. Put it back. The space has closed."', { truth: 'true', when: { flags: ['prints'] }, do: [{ flag: 'silas_file' }] }),
    T('s_tunnel', 'M. and S. were here.', 'tunnel wall dug handprints child', 'For a second he is about nine. "She did the digging," says Silas. "I kept the list of who had been told. It had two names on it."', { truth: 'true', when: { flags: ['tunnel_note'] }, do: [{ trust: ['silas', 1] }] }),
    T('s_met', 'Have we met before?', 'met before know me recognise seen familiar', '"No," says Silas, to the ledger. He has entered the date, the hour and the weather. In the space for a visitor he has begun a letter.\n\nHe sees you looking, and turns it into a full stop.', { truth: 'lie', when: { flags: ['w_silas'], not: ['silas_admits'] } }),
    T('s_ledger', 'May I see the travel ledger?', 'travel ledger road arrivals see book', '"On the shelf in the back. Do not correct anything."', { truth: 'true', when: { flags: ['w_silas'] } }),
    T('s_photo', 'Who are the people in this photograph?', 'photograph photo people picture group who', '"Seasonal workers, I should think." He has not looked at it. "Compare it with the staff prints on the back wall, if you must."', { truth: 'lie', when: { ev: ['E08'] } }),
    T('s_dates', 'You altered the public record.', 'altered changed dates ink forged scraped lied ledger record', '"I moved a date. One date, by two days. Then I had to move everything that leaned on it." His hands are perfectly still. "I thought of it as grammar. I have not had a night\'s sleep in seven years."', { truth: 'true', when: { links: ['I_silas'] }, do: [{ flag: 'silas_admits' }],
      choices: [
        { label: 'Then write it down properly.', say: '"In ink," he says at once, as if he has been waiting for someone to give the instruction.', do: [{ trust: ['silas', 2] }, { flag: 'silas_testifies' }] },
        { label: 'You erased a person.', say: '"Yes," says Silas. "With a very small knife."', do: [{ trust: ['silas', -1] }] },
      ] }),
  ],
  hermit: [
    T('h_know', 'Did you know Sinwan?', 'know knew sinwan name', '"I knew the name."\n\nWhat did Sinwan look like?\n\n"That\'s the trouble. Everyone remembers something different."\n\nWhat do you remember?\n\n"A voice. A promise. A terrible mistake."', { critical: true, truth: 'true', when: { not: ['hermit_met'] }, do: [{ flag: 'hermit_met' }],
      choices: [
        { label: 'Take your time. I\'ll wait.', say: 'He laughs, and it turns into something else. "You always..." He stops. "People don\'t, usually."', do: [{ trust: ['hermit', 1] }] },
        { label: 'I haven\'t come all this way for riddles.', say: '"Then go home," he says. "If you know which way that is."', do: [{ trust: ['hermit', -1] }] },
      ] }),
    T('h_alone', 'Why do you live up here?', 'live here alone why monastery', '"It\'s far from anywhere with a tape machine."', { truth: 'true', when: { flags: ['hermit_met'] } }),
    T('h_seen', 'Did Sinwan come here?', 'come came here seen saw visit', '"Tall. Or not tall. In the spring. It was snowing." He presses his palms to his eyes. "You keep asking me about someone you already know."', { when: { flags: ['hermit_met'] } }),
    T('h_voice', 'Whose voice is on these tapes?', 'voice tape tapes recording whose', '"Someone who was very tired and very stubborn, and who asked me to hold the microphone."', { truth: 'true', when: { links: ['I_voice'], flags: ['hermit_met'] }, do: [{ trust: ['hermit', 1] }] }),
    T('h_phrase', 'You said that the way I say it.', 'phrase said say way familiar looking someone', 'You hadn\'t meant to notice. He\'d muttered it to the candle: "I\'m looking for someone." The same words, the same pause.\n\n"Did I?" says the Hermit. "One picks things up."', { when: { flags: ['hermit_met'], ev: ['E19'] }, do: [{ ev: 'H3' }] }),
    T('h_echo', 'You worked on Project Echo.', 'worked echo project researcher design built you', '"I drew the first diagram. On a napkin. I was so pleased with it." He won\'t look at you. "We thought memory was a room, and that we were tidying. Read the testimonies. There are four of them in this place. They all describe one night. Find the only thing that\'s true in all of them, and I\'ll tell you where Sinwan was going."', { critical: true, truth: 'true', when: { flags: ['hermit_met'], trust: { hermit: 2 }, not: ['hermit_opened'] }, do: [{ flag: 'hermit_opened' }] }),
    T('h_route', 'The seventeenth of October. Where was Sinwan going?', 'where going route settlement date october seventeenth forgotten', '"To the place the staff lived. The Forgotten Settlement. It wasn\'t forgotten, you understand. It was instructed."\n\nHe gives you a painted-over map, and then, after a struggle with himself, a key.\n\n"If you find what you\'re looking for, you may wish you had never remembered it."', { critical: true, truth: 'true', when: { flags: ['testimony_solved', 'hermit_opened'], not: ['route'] }, do: [{ ev: 'E23' }, { ev: 'E24' }, { flag: 'route' }] }),
    T('h_elias', 'Did you know the doctor?', 'elias doctor rook know friend', '"We shared a house. He cooked. I explained to him, over his very good soup, why it would all be worth it." He looks at the candle. "He stopped cooking first."', { truth: 'true', when: { flags: ['hermit_opened'] } }),
    T('h_after', 'What should I do now?', 'now do should next advice', '"Eat something. Then east." He considers. "Turn back if you like. I\'d think no less of you. I did."', { truth: 'true', when: { flags: ['route'] } }),
  ],
  watcher: [
    T('w_who', 'Who are you?', 'who are you name', '"Someone who remembers the beginning."', { truth: 'true', when: {} }),
    T('w_knew', 'You knew all along.', 'knew know along all', '"Yes."\n\nYou knew who Sinwan was.\n\n"I knew what happened."\n\nThen tell me.\n\n"I cannot give you a memory. I can only show you what you left behind. Put your evidence in order. The archive will only open to someone who can say what they are looking for, and why."', { critical: true, truth: 'true', when: { not: ['watcher_talked'] }, do: [{ flag: 'watcher_talked' }] }),
    T('w_why', 'Why lead me here?', 'why lead led here guide help', '"I didn\'t lead you. I tidied the path. The path was somebody else\'s idea."', { truth: 'true', when: { flags: ['watcher_talked'] } }),
    T('w_sealed', 'Part of this place is still powered.', 'sealed powered still running section again echo-00', 'It is the first thing you have said that he was not ready for.\n\n"I was told it had been shut down," says the Watcher. "I was told."', { truth: 'true', when: { links: ['I_again'] }, do: [{ flag: 'watcher_sealed' }] }),
  ],
};

// Presenting evidence. `do` runs the first time only.
export const PRESENT = {
  mara: {
    E01: { say: '"What a sad thing." She touches the blank square, and takes her hand away. "You\'d think they\'d have found a picture."' },
    E05: { say: '"I don\'t know who\'d leave a thing like that." She has gone pale around the mouth.' },
    E08: { say: '"Put it away, love. Please."', do: [{ flag: 'shown_photo' }] },
    E16: { say: 'She listens to the end, and rewinds it for you without being asked. She knows the machine.' },
    E28: { say: 'She listens to her own voice, all of it. "I sound so reasonable," she says.' },
    E30: { say: '"You weren\'t meant to read that," she says. "I wasn\'t meant to write it."', when: { ev: ['E30'] } },
  },
  elias: {
    E02: { say: '"Graffiti." He doesn\'t ask where you found it.' },
    E09: { say: '"Respiration is regular. Slightly fast." Then he seems to hear himself.' },
    E20: { say: '"Where did you find this?"\n\nHollow Mountain.\n\n"Then you should leave."\n\nWhy?\n\n"Because some things were buried for a reason."', do: [{ flag: 'elias_shaken' }] },
    E22: { say: '"Not my handwriting. I would like that noted."' },
    E34: { say: 'He reads his own signature as if checking it for a pulse. "Ask me properly," he says. "Out loud."' },
  },
  rowan: {
    E12: { say: '"One print. Pointing in." He frowns. "Where\'s the one pointing out?"' },
    E13: { say: '"Same as I\'ve got. Don\'t ask me to like it."' },
    E14: { say: '"Every compass I own does that past the river. I use the sun."' },
    E17: { say: '"Good map. Someone\'s walked that line more than once."' },
  },
  silas: {
    E04: { say: '"Four arrivals. No departures. An error of transcription." He closes the ledger on his own fingers.' },
    E08: { say: '"Seasonal workers," he repeats.', do: [{ flag: 'shown_photo' }] },
    E25: { say: '"A clean cut," he says. And then, quieter: "I mean that it is a poor thing to do to a book."' },
    E26: { say: 'He reads it standing. "This is accurate," he says. It costs him something.' },
  },
  hermit: {
    E02: { say: '"An open ring. We argued for a week about whether to close it." He traces the gap. "It\'s where the sound gets out."', do: [{ trust: ['hermit', 1] }] },
    E16: { say: 'He plays it twice with his eyes shut. "That voice," he says. "Say something. No. Don\'t."', do: [{ trust: ['hermit', 1] }] },
    E19: { say: 'He opens the bird without looking. Left wing first. "There used to be a note in it."', do: [{ trust: ['hermit', 1] }] },
    E20: { say: '"Must not be allowed." He reads it aloud. "Such a tidy sentence. I remember nobody at the table spoke for a while, and then somebody passed the milk."', do: [{ trust: ['hermit', 1] }] },
  },
  watcher: {
    E29: { say: '"Four of those were mine. I never found out how you did the rest."' },
    E32: { say: '"I wrote that," he says. "The second line. I have never been able to unwrite it."' },
  },
};
export const DEFLECT = {
  mara: ['"I wouldn\'t know about that." She straightens a chair that was already straight.', '"You should sleep. It will look different in the morning. It always does."'],
  elias: ['"That is outside my competence."', '"I would be speculating, and I try not to."'],
  rowan: ['"Couldn\'t say."', '"Ask someone who sits indoors."'],
  silas: ['"I have no entry for that."', '"You would need to put that in writing."'],
  hermit: ['"No. Not that. Ask it another way."', 'He hums something with three notes and does not answer.'],
  watcher: ['"Then stop asking questions you aren\'t ready to answer."'],
};
// Villagers who only gossip. None agree.
export const VILLAGERS = [
  { id: 'v_tam', name: 'Old Tam', at: [10, 12], lines: ['"Sinwan? Left on the bus. Waved." He considers. "There\'s no bus."', '"Kept bees, Sinwan did. Or was stung by one."'] },
  { id: 'v_ines', name: 'Ines', at: [-12, 14], lines: ['"I sang at the funeral. It was a lovely funeral." She looks unsure. "Nobody had died."', '"Never heard the name." She is already closing her shutters.'] },
  { id: 'v_pell', name: 'Pell', at: [18, -2], lines: ['"My mother says don\'t say it after dark. The name. She won\'t say why. I don\'t think she knows why."', '"You were here at apple time," says Pell. "Weren\'t you? No. Somebody was."'] },
];
