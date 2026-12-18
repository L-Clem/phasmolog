// Référence figée en Professionnel, une seule observation et aucune preuve.
// Les scores absents valent zéro. Ne pas importer le catalogue ou le solveur ici.
const scores = {
  near: {}, tele: { Spectre: 11 }, telehunt: { Spectre: 10 },
  roam: { Banshee: 3, Fantôme: 3 }, head: { Fantôme: 7 }, stalk: { Banshee: 6 },
  focus: { Banshee: 9 }, grace: { Aswang: 8 }, burst: { Aswang: 4 },
  seeks: { Deogen: 5 }, turn: { Revenant: 7 }, step: { Dayan: 6 },
  blind: { Kormos: 5 }, resetSpeed: { Deildegast: 8 },
  twins: { 'Les Jumeaux': 4 }, dual: { 'Les Jumeaux': 5 }, change: { Obambo: 5 },
  saltCycle: { Gallu: 7 }, range: { Raiju: 4 }, fastHunt: { Raiju: 4 },
  candle: { Onryo: 7 }, curse: { Moroï: 6 }, quiet: { Myling: 3 },
  voice: { Yokaï: 5 }, sing: { Banshee: 3 }, blink: { Fantôme: 8 },
  loss: { Oni: 5 }, throw: { Poltergeist: 4 }, locked: { Yurei: 4 }, copy: { 'Le Mimic': 6 },
  Cauchemar: { Cauchemar: 6 }, Deildegast: { Deildegast: 10 }, Esprit: { Esprit: 5 },
  Gallu: { Gallu: 10 }, Kormos: { Kormos: 10 }, 'Les Jumeaux': { 'Les Jumeaux': 10 },
  'Le Mimic': { 'Le Mimic': 5 }, Moroï: { Moroï: 10 }, Myling: { Myling: 6 },
  Ombre: { Ombre: 4 }, Oni: { Oni: 10 }, Onryo: { Onryo: 10 },
  Thayé: { Thayé: 10 }, Yokaï: { Yokaï: 10 },
};

const exclusions = {
  hidekill: ['Aswang'], salt: ['Spectre'], blackout: ['Djinn'], powerOn: ['Hantu'],
  switch: ['Cauchemar'], early: ['Esprit'], lit: ['Onryo', 'Poltergeist'], mist: ['Kormos', 'Oni'],
  move: ['Goryo'], shade: ['Ombre'],
};

const imitable = {
  return: { Aswang: 11 }, breath: { Deogen: 11 }, manySteps: { Gallu: 8 },
  shape: { Obake: 11 }, oddUV: { Obake: 10 }, drain: { Djinn: 8 },
  fog: { Hantu: 10 }, quick: { Démon: 9 }, age: { Thayé: 10 }, door: { Yurei: 9 },
  Spectre: { Gallu: 7, Spectre: 7 },
};
for (const name of [
  'Aswang', 'Banshee', 'Dayan', 'Démon', 'Deogen', 'Djinn', 'Fantôme', 'Hantu',
  'Obake', 'Obambo', 'Poltergeist', 'Raiju', 'Revenant', 'Yurei',
]) imitable[name] = { [name]: 10 };

export function observationCases(ghosts) {
  const cases = {
    Goryo: { candidates: ['Goryo'], scores: { Goryo: 10 } },
    draw: {
      candidates: ['Aswang', 'Banshee', 'Deildegast', 'Deogen', 'Fantôme', 'Obambo',
        'Oni', 'Raiju', 'Spectre', 'Thayé', 'Yokaï', 'Yurei'],
      scores: {},
    },
  };
  for (const [id, points] of Object.entries(scores))
    cases[id] = { candidates: ghosts, scores: points };
  for (const [id, removed] of Object.entries(exclusions))
    cases[id] = { candidates: ghosts.filter(name => !removed.includes(name)), scores: {} };
  for (const [id, points] of Object.entries(imitable))
    cases[id] = { candidates: [...Object.keys(points), 'Le Mimic'], scores: points };
  return cases;
}
