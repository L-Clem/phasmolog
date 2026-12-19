import { tr } from './messages.ts';
const E = {
  get e() {
    return tr('evidence.e');
  },
  get u() {
    return tr('evidence.u');
  },
  get o() {
    return tr('evidence.o');
  },
  get s() {
    return tr('evidence.s');
  },
  get w() {
    return tr('evidence.w');
  },
  get f() {
    return tr('evidence.f');
  },
  get d() {
    return tr('evidence.d');
  },
};
const data = `Aswang|wfd
Banshee|uod
Cauchemar|sow
Dayan|eos
Deildegast|ewd
Démon|uwf
Deogen|swd|s
Djinn|euf
Esprit|esw
Fantôme|sud
Gallu|eus
Goryo|eud|d
Hantu|uof|f
Kormos|suo
Les Jumeaux|esf
Le Mimic|suf
Moroï|swf|s
Myling|euw
Obake|euo|u
Obambo|uwd
Ombre|ewf
Oni|efd
Onryo|sof
Poltergeist|suw
Raiju|eod
Revenant|owf
Spectre|esd
Thayé|owd
Yokaï|sod
Yurei|ofd`
  .split('\n')
  .map((l) => l.split('|'));
const female = ['Banshee', 'Dayan'];
const speeds = {
  Aswang: [1.53],
  Dayan: [1.2, 1.7, 2.25],
  Deildegast: [0.4, 3],
  Deogen: [0.4, 3],
  Djinn: [1.7, 2.5],
  Gallu: [1.36, 1.7, 1.955],
  Hantu: [1.4, 2.7],
  Kormos: [1.7, 2.21],
  'Les Jumeaux': [1.5, 1.9],
  Moroï: [1.5, 2.25],
  Obambo: [1.445, 1.955],
  Raiju: [1.7, 2.5],
  Revenant: [1, 3],
  Thayé: [1, 2.75],
};
const ranges = ['Deildegast', 'Deogen', 'Hantu', 'Moroï', 'Thayé'],
  fixed = ['Deildegast', 'Deogen', 'Hantu', 'Revenant', 'Thayé'];
const limits = {
  Banshee: [50, 'threshold.50_de_la_cible'],
  Cauchemar: [60, 'threshold.40_lumiere_allumee_60_eteinte'],
  Dayan: [65, 'threshold.45_a_l_arret_65_en'],
  Deogen: [40],
  Démon: [100, 'threshold.70_ou_pouvoir_a_toute_sante'],
  Gallu: [60, 'threshold.40_a_60'],
  Kormos: [70, 'threshold.50_70_si_sprint_dans_la'],
  Obambo: [65, 'threshold.10_ou_65'],
  Ombre: [35],
  Onryo: [100, 'threshold.60_40_pres_du_feu_ou'],
  Raiju: [65, 'threshold.50_65_pres_des_appareils_actifs'],
  Thayé: [75, 'threshold.15_a_75_selon_son_age'],
  Yokaï: [80, 'threshold.50_80_si_voix_dans_la'],
};
const huntOnly = new Set([
  'Aswang',
  'Dayan',
  'Deildegast',
  'Démon',
  'Deogen',
  'Djinn',
  'Esprit',
  'Gallu',
  'Hantu',
  'Kormos',
  'Les Jumeaux',
  'Le Mimic',
  'Moroï',
  'Myling',
  'Obambo',
  'Oni',
  'Onryo',
  'Raiju',
  'Revenant',
  'Thayé',
  'Yokaï',
]);
const extras = `near|Déplacements|h|0|Spectre,Fantôme,Banshee,Les Jumeaux
tele|Déplacements||11|Spectre
telehunt|Déplacements|h|10|Spectre
roam|Déplacements||3|Fantôme,Banshee
head|Déplacements||7|Fantôme
stalk|Déplacements||6|Banshee
focus|Déplacements|h|9|Banshee
return|Cachettes et chasse|hc|11|Aswang
grace|Cachettes et chasse|hcg|8|Aswang
burst|Cachettes et chasse|h|4|Aswang
hidekill|Cachettes et chasse|hc|-9|Aswang
breath|Voix et sons|s|11|Deogen
seeks|Cachettes et chasse|h|5|Deogen
turn|Cachettes et chasse|h|7|Revenant
step|Cachettes et chasse|h|6|Dayan
blind|Cachettes et chasse|h|5|Kormos
resetSpeed|Cachettes et chasse|h|8|Deildegast
twins|Déplacements||4|Les Jumeaux
dual|Cachettes et chasse|h|5|Les Jumeaux
change|Cachettes et chasse|h|5|Obambo
salt|Sel et UV||-10|Spectre
saltCycle|Sel et UV||7|Gallu
manySteps|Sel et UV||8|Gallu
shape|Sel et UV|h|11|Obake
oddUV|Sel et UV|u|10|Obake
blackout|Électricité et froid||-7|Djinn
powerOn|Électricité et froid||-7|Hantu
switch|Électricité et froid||-7|Cauchemar
drain|Électricité et froid||8|Djinn
fog|Électricité et froid|h|10|Hantu
range|Électricité et froid|h|4|Raiju
fastHunt|Électricité et froid|hn|4|Raiju
quick|Encens et flammes|hn|9|Démon
early|Encens et flammes|hn|-9|Esprit
candle|Encens et flammes|hn|7|Onryo
lit|Encens et flammes||-6|Onryo,Poltergeist
curse|Voix et sons||6|Moroï
quiet|Voix et sons||3|Myling
voice|Voix et sons|hn|5|Yokaï
sing|Voix et sons||3|Banshee
blink|Manifestations|h|8|Fantôme
mist|Manifestations||-7|Oni,Kormos
loss|Manifestations||5|Oni
draw|Manifestations|d|-8|Goryo
move|Déplacements|r|-7|Goryo
shade|Cachettes et chasse|hn|-7|Ombre
throw|Manifestations||4|Poltergeist
age|Manifestations|o|10|Thayé
door|Manifestations||9|Yurei
locked|Encens et flammes||4|Yurei
copy|Manifestations||6|Le Mimic`
  .split('\n')
  .map((l) => {
    let [id, cat, flags, w, types] = l.split('|');
    return { id, cat, flags, w: +w, types: types.split(',') };
  });
const flagsByName = {
  Aswang: 'hc',
  Démon: 'hn',
  Esprit: 'hn',
  Onryo: 'hn',
  Obake: 'u',
  Goryo: 'd',
  Djinn: 'hb',
  Myling: 'hl',
  Moroï: 'hm',
};
interface Check { id: string; cat: string; flags: string; types: string[]; w: number; expert?: boolean; readonly label?: string; readonly q?: string }
const checks: Check[] = [
  ...extras.slice(0, 9),
  ...data.map(([name]) => ({
    id: name,
    cat: huntOnly.has(name) ? 'Chasse et rythme' : 'Autres signatures',
    flags: flagsByName[name] ?? (huntOnly.has(name) ? 'h' : ''),
    types: [name],
    w: { Spectre: 7, Ombre: 4, Esprit: 5, Myling: 6, 'Le Mimic': 5, Cauchemar: 6 }[name] || 10,
  })),
  ...extras.slice(9),
];
const lookup = new Map(checks.map((x) => [x.id, x]));
const promptsByCheck = new Map(
  `near|N
tele|E
telehunt|E
roam|E
head|E
stalk|E
focus|N
return|E
grace|E
Aswang|N
Banshee|N
Cauchemar|N
Dayan|N
Deildegast|E
Démon|E
Deogen|N
Djinn|E
Esprit|E
Fantôme|N
Gallu|E
Goryo|N
Hantu|E
Kormos|E
Les Jumeaux|E
Le Mimic|E
Moroï|E
Myling|E
Obake|N
Obambo|E
Ombre|N
Oni|E
Onryo|E
Poltergeist|N
Raiju|N
Revenant|N
Spectre|N
Thayé|E
Yokaï|E
Yurei|E
burst|E
hidekill|N
breath|N
seeks|N
turn|E
step|E
blind|E
resetSpeed|E
twins|N
dual|E
change|E
salt|N
saltCycle|E
manySteps|E
shape|E
oddUV|E
blackout|E
powerOn|N
switch|N
drain|E
fog|N
range|E
fastHunt|E
quick|E
early|E
candle|E
lit|N
curse|E
quiet|E
voice|E
sing|N
blink|E
mist|N
loss|E
draw|N
move|E
shade|E
throw|N
age|N
door|N
locked|E
copy|E`
    .split('\n')
    .map((l) => {
      let [id, level] = l.split('|');
      return [id, { expert: level === 'E' }];
    }),
);
for (const x of checks) {
  Object.assign(x, promptsByCheck.get(x.id));
  Object.defineProperties(x, {
    label: { get: () => tr('sign.' + x.id) },
    q: { get: () => tr('question.' + x.id) },
  });
}
const distinctive = new Set(
  'Aswang return Banshee Dayan Démon Deogen Djinn Fantôme Goryo Hantu Obake Obambo Poltergeist Raiju Revenant Spectre Yurei breath manySteps shape oddUV drain fog quick age door hidekill salt blackout powerOn switch early lit mist draw shade'.split(
    ' ',
  ),
);
lookup.get('Spectre').types = ['Spectre', 'Gallu'];
const book = Object.fromEntries(
  `Aswang|Deogen,Les Jumeaux
Banshee|Dayan,Spectre
Cauchemar|Djinn,Onryo
Dayan|Deogen,Kormos,Banshee
Deildegast|Thayé,Deogen
Démon|Onryo,Esprit
Deogen|Revenant,Dayan,Deildegast
Djinn|Raiju,Hantu
Esprit|Ombre,Démon
Fantôme|Oni,Obake
Gallu|Spectre,Obambo
Goryo|Oni,Spectre
Hantu|Djinn,Raiju
Kormos|Yokaï,Dayan
Les Jumeaux|Poltergeist,Obambo
Le Mimic|Hantu,Onryo,Kormos
Moroï|Thayé,Hantu
Myling|Raiju,Yokaï
Obake|Fantôme,Le Mimic
Obambo|Les Jumeaux,Gallu
Ombre|Esprit,Goryo
Oni|Fantôme,Ombre
Onryo|Démon,Le Mimic
Poltergeist|Les Jumeaux,Oni
Raiju|Djinn,Myling
Revenant|Deogen,Djinn
Spectre|Gallu,Banshee,Fantôme
Thayé|Deildegast,Moroï
Yokaï|Myling,Kormos
Yurei|Cauchemar,Goryo`
    .split('\n')
    .map((l) => {
      let [name, links] = l.split('|');
      return [
        name,
        {
          get title() {
            return tr('book.' + name + '.title');
          },
          get how() {
            return tr('book.' + name + '.how');
          },
          get test() {
            return tr('book.' + name + '.test');
          },
          get trap() {
            return tr('book.' + name + '.trap');
          },
          links: links.split(','),
        },
      ];
    }),
);
const lessons = new Map(
  checks.map(({ id }) => [
    id,
    {
      get title() {
        return tr('wiki.' + id + '.title');
      },
      get kit() {
        return tr('wiki.' + id + '.kit');
      },
      get test() {
        return tr('wiki.' + id + '.test');
      },
      get trap() {
        return tr('wiki.' + id + '.trap');
      },
    },
  ]),
);
const roomKinds = ['orb', 'mirror', 'cold', 'activity', 'returns', 'single', 'ouija', 'hunt'].map((id) => [
  id,
  'rooms.' + id + '.label',
  'rooms.' + id + '.hint',
]);
export function requiresMonitor(id: string) {
  return ['drain', 'fastHunt', 'curse', 'voice', 'loss', 'Yurei'].includes(id);
}

const keys = Object.keys(E);
export {
  E,
  data,
  female,
  speeds,
  ranges,
  fixed,
  limits,
  checks,
  lookup,
  distinctive,
  book,
  lessons,
  roomKinds,
  keys,
};
