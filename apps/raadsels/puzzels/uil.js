// Raadsels – de uil leest een raadsel voor, het kind tikt op het goede plaatje (typen hoeft niet).
// Zelf geschreven raadsels, 3 per level, van makkelijk naar moeilijk. Het antwoord en de hint staan alleen
// hier op de server; de browser krijgt de tekst en vier plaatjes met willekeurige id's.
// Per raadsel: tekst, goed: [emoji, naam], fout: [[emoji, naam] x3], hint.
'use strict';
const { rng, keuzes } = require('./hulp');

const LEVELS = [
  [
    { tekst: 'Ik ben geel en krom. Apen eten mij graag. Wat ben ik?', goed: ['🍌', 'banaan'], fout: [['🍎', 'appel'], ['🥕', 'wortel'], ['🍓', 'aardbei']], hint: 'Je moet mij eerst pellen.' },
    { tekst: 'Ik zeg miauw, en ik spin als je me aait. Wie ben ik?', goed: ['🐱', 'kat'], fout: [['🐶', 'hond'], ['🐮', 'koe'], ['🐸', 'kikker']], hint: 'Ik vang graag muizen.' },
    { tekst: 'Ik ben heel groot en grijs. Mijn neus is een lange slurf. Wie ben ik?', goed: ['🐘', 'olifant'], fout: [['🦒', 'giraf'], ['🐭', 'muis'], ['🐻', 'beer']], hint: 'Met mijn neus kan ik water spuiten.' },
  ],
  [
    { tekst: 'Ik sta buiten. Ik heb een stam en heel veel blaadjes. Wat ben ik?', goed: ['🌳', 'boom'], fout: [['🌻', 'zonnebloem'], ['🏠', 'huis'], ['🍄', 'paddenstoel']], hint: 'Vogels bouwen een nest in mij.' },
    { tekst: 'Overdag sta ik aan de hemel. Ik geef licht en maak het warm. Wat ben ik?', goed: ['☀️', 'zon'], fout: [['🌙', 'maan'], ['⭐', 'ster'], ['☁️', 'wolk']], hint: 'In de nacht zie je mij niet.' },
    { tekst: 'Ik heb twee wielen en twee trappers. Als jij trapt, ga ik rijden. Wat ben ik?', goed: ['🚲', 'fiets'], fout: [['🛴', 'step'], ['🚗', 'auto'], ['🛹', 'skateboard']], hint: 'Ik heb ook een bel: tring tring!' },
  ],
  [
    { tekst: 'Overdag slaap ik. In de nacht word ik wakker en roep ik oehoe. Wie ben ik?', goed: ['🦉', 'uil'], fout: [['🐓', 'haan'], ['🦇', 'vleermuis'], ['🐦', 'merel']], hint: 'Ik heb grote ronde ogen. Ken je mij misschien al?' },
    { tekst: 'Ik heb een gezicht en twee wijzers, maar ik kan niet lachen. Ik tik de hele dag. Wat ben ik?', goed: ['⏰', 'klok'], fout: [['🧤', 'handschoenen'], ['🤖', 'robot'], ['🐶', 'hond']], hint: 'Ik vertel je hoe laat het is.' },
    { tekst: 'Ik heb vier poten, maar ik kan niet lopen. Je kunt op mij zitten. Wat ben ik?', goed: ['🪑', 'stoel'], fout: [['🐴', 'paard'], ['🐢', 'schildpad'], ['🚲', 'fiets']], hint: 'Ik sta vaak bij de tafel.' },
  ],
  [
    { tekst: 'In een boom zitten vier vogels. Er vliegt er één weg. Hoeveel vogels zitten er nog in de boom?', goed: ['3', 'drie'], fout: [['4', 'vier'], ['5', 'vijf'], ['2', 'twee']], hint: 'Tel maar op je vingers: vier, en dan één eraf.' },
    { tekst: 'Ik draag mijn huisje op mijn rug. Ik ga heel langzaam en ik laat een glimmend spoor achter. Wie ben ik?', goed: ['🐌', 'slak'], fout: [['🐛', 'rups'], ['🐞', 'lieveheersbeestje'], ['🐜', 'mier']], hint: 'Na de regen zie je mij vaak in de tuin.' },
    { tekst: 'Ik val zachtjes uit de lucht. Ik ben wit en koud. Wat ben ik?', goed: ['❄️', 'sneeuw'], fout: [['🌧️', 'regen'], ['🍂', 'blaadje'], ['⭐', 'ster']], hint: 'In de winter kun je met mij een pop maken.' },
  ],
  [
    { tekst: 'Ik heb heel veel blaadjes, maar ik ben geen boom. Je kunt in mij lezen. Wat ben ik?', goed: ['📖', 'boek'], fout: [['🌳', 'boom'], ['🌿', 'plantje'], ['🖍️', 'krijtje']], hint: 'Je vindt mij in de bibliotheek.' },
    { tekst: 'Ik zit vol gaatjes, en toch kan ik water vasthouden. Wat ben ik?', goed: ['🧽', 'spons'], fout: [['🧀', 'kaas'], ['🧺', 'mand'], ['🍩', 'donut']], hint: 'Je gebruikt mij in bad, of bij de afwas.' },
    { tekst: 'Ik heb een staart, maar ik ben geen dier. Ik vlieg hoog in de lucht aan een lang touw. Wat ben ik?', goed: ['🪁', 'vlieger'], fout: [['🐦', 'vogel'], ['🚀', 'raket'], ['☁️', 'wolk']], hint: 'Zonder wind kun je niet met mij spelen.' },
  ],
  [
    { tekst: 'Ik heb een hoed, maar geen hoofd. Ik heb één been, maar geen voet. Je vindt mij in het bos. Wat ben ik?', goed: ['🍄', 'paddenstoel'], fout: [['🌳', 'boom'], ['🎩', 'hoge hoed'], ['🌻', 'zonnebloem']], hint: 'Soms ben ik rood met witte stippen. Niet opeten!' },
    { tekst: 'Ik heb geen ogen, en toch kan ik huilen. Als ik huil, wordt alles nat. Wat ben ik?', goed: ['🌧️', 'regenwolk'], fout: [['👶', 'baby'], ['🌈', 'regenboog'], ['🌊', 'golf']], hint: 'Ik drijf hoog in de lucht.' },
    { tekst: 'Er lopen twee eenden. Hoeveel poten hebben ze samen?', goed: ['4', 'vier'], fout: [['2', 'twee'], ['6', 'zes'], ['8', 'acht']], hint: 'Eén eend heeft twee poten.' },
  ],
  [
    { tekst: 'Als ik nieuw ben, ben ik lang. Hoe langer ik licht geef, hoe korter ik word. Wat ben ik?', goed: ['🕯️', 'kaars'], fout: [['✏️', 'potlood'], ['💡', 'lamp'], ['🌳', 'boom']], hint: 'Op een verjaardagstaart blaas je mij uit.' },
    { tekst: 'Ik heb een hals, maar geen hoofd. Wat ben ik?', goed: ['🍾', 'fles'], fout: [['🦒', 'giraf'], ['🐍', 'slang'], ['🍌', 'banaan']], hint: 'Er zit vaak drinken in mij.' },
    { tekst: 'Ik heb toetsen, maar ik ben geen piano. Je typt letters op mij. Wat ben ik?', goed: ['⌨️', 'toetsenbord'], fout: [['🎹', 'piano'], ['📺', 'televisie'], ['📚', 'boeken']], hint: 'Ik hoor bij een computer.' },
  ],
  [
    { tekst: 'Ik ben zwart en ik maak nooit geluid. Op een zonnige dag loop ik overal met je mee. Wat ben ik?', goed: ['👤', 'schaduw'], fout: [['🐈‍⬛', 'zwarte kat'], ['🎈', 'ballon'], ['☀️', 'zon']], hint: 'Als het donker is, ben ik weg.' },
    { tekst: 'Wat is zwaarder: een kilo veren of een kilo stenen?', goed: ['⚖️', 'even zwaar'], fout: [['🧱', 'de stenen'], ['🐦', 'de veren']], hint: 'Kijk goed: hoeveel kilo is het allebei?' },
    { tekst: 'Ik heb een wortel als neus en kolen als ogen. Als de zon gaat schijnen, ben ik weg. Wie ben ik?', goed: ['⛄', 'sneeuwpop'], fout: [['🐰', 'konijn'], ['🍦', 'ijsje'], ['🤡', 'clown']], hint: 'Je maakt mij in de winter, buiten.' },
  ],
  [
    { tekst: 'Hoe meer je van mij weghaalt, hoe groter ik word. Wat ben ik?', goed: ['🕳️', 'gat'], fout: [['🎈', 'ballon'], ['🍰', 'taart'], ['🏔️', 'berg']], hint: 'Je graaft mij met een schep.' },
    { tekst: 'Als je mijn naam zegt, ben ik meteen kapot. Wat ben ik?', goed: ['🤫', 'stilte'], fout: [['🥚', 'ei'], ['🍪', 'koekje'], ['🔔', 'bel']], hint: 'Sssst!' },
    { tekst: 'Een haan legt een ei, precies boven op het dak. Naar welke kant rolt het ei?', goed: ['🐓', 'een haan legt geen eieren'], fout: [['⬅️', 'naar links'], ['➡️', 'naar rechts'], ['⬇️', 'naar beneden']], hint: 'Wie legt er eigenlijk eieren: de haan of de kip?' },
  ],
  [
    { tekst: 'Een mama heeft drie dochters. Elke dochter heeft één broer. Hoeveel kinderen heeft de mama?', goed: ['4', 'vier'], fout: [['6', 'zes'], ['3', 'drie'], ['7', 'zeven']], hint: 'Is het voor elke dochter dezelfde broer?' },
    { tekst: 'Welke kant van een kat heeft het meeste haar?', goed: ['🐈', 'de buitenkant'], fout: [['⬅️', 'links'], ['➡️', 'rechts'], ['⬆️', 'boven']], hint: 'Denk niet aan links of rechts. Waar zit al het haar van een kat?' },
    { tekst: 'Het is van jou, maar andere mensen gebruiken het veel vaker dan jij. Wat is het?', goed: ['🏷️', 'je naam'], fout: [['🧸', 'je knuffel'], ['👟', 'je schoenen'], ['🦷', 'je tanden']], hint: 'Als iemand je roept, zegt hij het.' },
  ],
];
const MEESTER = [
  { tekst: 'Wat wordt natter, hoe meer het droogt?', goed: ['🧻', 'handdoek'], fout: [['☀️', 'zon'], ['🌬️', 'wind'], ['🧽', 'spons']], hint: 'Je pakt mij na het douchen.' },
  { tekst: 'Je gooit mij weg als je mij wilt gebruiken, en je haalt mij binnen als je klaar bent. Wat ben ik?', goed: ['⚓', 'anker'], fout: [['🎣', 'hengel'], ['🪁', 'vlieger'], ['🗑️', 'vuilnisbak']], hint: 'Ik hoor bij een boot.' },
  { tekst: 'Hoe vaak kun je tien afhalen van honderd?', goed: ['1', 'één keer'], fout: [['10', 'tien keer'], ['100', 'honderd keer'], ['9', 'negen keer']], hint: 'Na de eerste keer is het geen honderd meer.' },
];

function maak(level, seed, { meester = false, volgnummer = 0 } = {}) {
  const r = rng(seed);
  const lijst = meester ? MEESTER : LEVELS[(Math.max(level, 1) - 1) % LEVELS.length];
  // volgnummer (van de server) kiest het raadsel; na twee keer fout komt het volgende raadsel van dit level.
  const nr = Math.abs(Math.floor(volgnummer)) % lijst.length;
  const q = lijst[nr];
  const { opties, goedId } = keuzes(r, { e: q.goed[0], naam: q.goed[1] }, q.fout.map(([e, naam]) => ({ e, naam })));
  return {
    publiek: { soort: 'uil', tekst: q.tekst, opties },
    geheim: { goedId, ids: opties.map(o => o.id), hintTekst: q.hint, uitleg: null, raadsel: nr },
  };
}

function hint(geheim, nr) {
  if (nr === 0) return { tekst: geheim.hintTekst };
  return { sleutel: 'weg', weg: geheim.ids.filter(id => id !== geheim.goedId).slice(0, 1) };
}

module.exports = { soort: 'uil', maak, controleer: (g, a) => a === g.goedId, hint, maxHints: 2, varianten: true, LEVELS, MEESTER };
