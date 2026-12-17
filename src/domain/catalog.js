const E = {
  e: 'EMF 5',
  u: 'Ultraviolet',
  o: 'Orbes',
  s: 'Spirit Box',
  w: 'Écriture',
  f: 'Températures glaciales',
  d: 'DOTS',
};
const data = `Aswang|wfd|En cachette libre : arrête la chasse sans mort si tu étais déjà repéré.
Banshee|uod|Cri aigu typique au micro parabolique.
Cauchemar|sow|Éteint la lumière juste après que tu l’allumes, souvent.
Dayan|eos|Près de toi : plus vite quand tu bouges, plus lent à l’arrêt.
Deildegast|ewd|Ralentit après que l’équipe a beaucoup manipulé le décor.
Démon|uwf|Nouvelle chasse naturelle entre 60 s incluses et 90 s exclues après un seul encens réussi.
Deogen|swd|Te trouve même caché, très lent tout près.|s
Djinn|euf|Courant actif, sans appareil proche, accélère au loin en te voyant et ralentit près de toi. Effet absent sans courant.
Esprit|esw|Pas de chasse naturelle pendant 3 min après un encens réussi.
Fantôme|sud|Disparaît à la capture, photo validée sans silhouette ni interférence, manifestation toujours audible.
Gallu|eus|Après sel, encens ou crucifix : une chasse rapide puis une lente.
Goryo|eud|Pièce vide, même passage DOTS visible à la caméra et invisible à l’œil nu en simultané.|d
Hantu|uof|À visibilité constante et appareils éteints, vitesse accrue au froid et réduite au chaud, températures vérifiées.|f
Kormos|suo|Entend les pas de loin ; ignore quelqu’un immobile, silencieux, sans appareil.
Les Jumeaux|esf|Deux interactions quasi en même temps, loin ; vitesses de départ un peu différentes.
Le Mimic|suf|Comportement très différent d’une chasse à l’autre.
Moroï|swf|Ralentit après des médicaments qui remontent la sanité.|s
Myling|euw|Même étage : les pas n’apparaissent qu’au clignotement de ta lampe.
Obake|euo|Main à six doigts visible aux UV.|u
Obambo|uwd|Calme puis agressif par cycles de 2 min ; vitesse qui change d’un coup.
Ombre|ewf|Peu actif quand tu es là ; plus actif quand la pièce est vide.
Oni|efd|En chasse, reste longtemps visible entre deux clignotements.
Onryo|sof|Tente de chasser après la 3e flamme soufflée, sans autre flamme proche.
Poltergeist|suw|Lance plusieurs objets d’un même tas en même temps, hors chasse.
Raiju|eod|Accélère et ralentit avec l’activation puis l’arrêt des appareils, à température et visibilité constantes.
Revenant|owf|Marche lentement, puis sprint dès qu’il te détecte.
Spectre|esd|Sel intact après plusieurs traversées confirmées par capteur.
Thayé|owd|Ralentit avec le temps passé près de lui, sans forcément bouger des objets.
Yokaï|sod|En chasse, n’entend voix et appareils qu’à très courte distance.
Yurei|ofd|Fermeture complète d’une porte hors manifestation et perte simultanée de 15 points de santé à proximité.`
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
  Banshee: [50, '50 % de la cible'],
  Cauchemar: [60, '40 % lumière allumée, 60 % éteinte'],
  Dayan: [65, '45 % à l’arrêt, 65 % en mouvement à proximité, 50 % au loin'],
  Deogen: [40],
  Démon: [100, '70 % ou pouvoir à toute santé'],
  Gallu: [60, '40 à 60 %'],
  Kormos: [70, '50 %, 70 % si sprint dans la pièce'],
  Obambo: [65, '10 ou 65 %'],
  Ombre: [35],
  Onryo: [100, '60 %, 40 % près du feu ou pouvoir des flammes'],
  Raiju: [65, '50 %, 65 % près des appareils actifs'],
  Thayé: [75, '15 à 75 % selon son âge'],
  Yokaï: [80, '50 %, 80 % si voix dans la pièce'],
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
const extras =
  `near|Déplacements|h|0|Spectre,Fantôme,Banshee,Les Jumeaux|Chasse qui commence devant moi, loin de la pièce favorite, sans objet maudit.
tele|Déplacements||11|Spectre|Hors chasse : apparition soudaine près de moi, EMF 2 ou 5 aux pieds, sans objet touché.
telehunt|Déplacements|h|10|Spectre|EMF inexpliqué aux pieds, puis chasse qui part de là-bas, loin de la pièce favorite.
roam|Déplacements||3|Fantôme,Banshee|Capteurs : marche depuis la pièce favorite vers un joueur loin.
head|Déplacements||7|Fantôme|EMF 2 à hauteur de tête après une marche vers un joueur, sans objet manipulé.
stalk|Déplacements||6|Banshee|Rejoint souvent le même joueur à pied, sans EMF à l’arrivée.
focus|Déplacements|h|9|Banshee|Multijoueur : ignore les autres et poursuit la même cible à l’intérieur.
return|Cachettes et chasse|hc|11|Aswang|Après une chasse finie en cachette, revient vers ta nouvelle position au début de la suivante.
grace|Cachettes et chasse|hcg|8|Aswang|Après cet arrêt en cachette, capteur actif pendant la grâce suivante.
burst|Cachettes et chasse|h|4|Aswang|Départ un peu lent, accélération rapide dès qu’il te voit.
hidekill|Cachettes et chasse|hc|-9|Aswang|Tu as été tué dans une cachette officielle libre.
breath|Voix et sons|s|11|Deogen|Spirit Box très proche : respiration lourde typique.
seeks|Cachettes et chasse|h|5|Deogen|Rejoint plusieurs joueurs cachés, silencieux, appareils éteints.
turn|Cachettes et chasse|h|7|Revenant|Après avoir perdu la cible, sprint jusqu’à sa dernière position, puis ralentit.
step|Cachettes et chasse|h|6|Dayan|À moins de 10 m : rythme des pas change quand le joueur le plus proche repart.
blind|Cachettes et chasse|h|5|Kormos|Suit un sprint entendu de loin, perd un joueur immobile et silencieux de près.
resetSpeed|Cachettes et chasse|h|8|Deildegast|Chasse très lente puis très rapide si personne ne touche au décor entre les deux.
twins|Déplacements||4|Les Jumeaux|Deux interactions quasi en même temps, zones éloignées, sans lancers groupés.
dual|Cachettes et chasse|h|5|Les Jumeaux|Deux vitesses de départ différentes selon la chasse, avant détection.
change|Cachettes et chasse|h|5|Obambo|Vitesse qui change d’un coup en pleine chasse, sans changer de pièce ni de cible.
salt|Sel et UV||-10|Spectre|Sel perturbé (empreinte UV ou non).
saltCycle|Sel et UV||7|Gallu|Certains tas de sel touchés, d’autres traversés sans contact, même trajet.
manySteps|Sel et UV||8|Gallu|Plus de quatre pas distincts juste après un seul tas de sel.
shape|Sel et UV|h|11|Obake|Modèle qui change un instant pendant un clignotement en chasse.
oddUV|Sel et UV|u|10|Obake|Deux empreintes UV sur un interrupteur ou cinq doigts sur un clavier.
blackout|Électricité et froid||-7|Djinn|Coupure directe du disjoncteur, sans surcharge.
powerOn|Électricité et froid||-7|Hantu|Disjoncteur rallumé sans joueur au tableau.
switch|Électricité et froid||-7|Cauchemar|Allume la lumière principale au switch, courant déjà actif.
drain|Électricité et froid||8|Djinn|Courant actif : environ −25 % de sanité et EMF au tableau.
fog|Électricité et froid|h|10|Hantu|Courant coupé : buée qui sort de sa tête en chasse.
range|Électricité et froid|h|4|Raiju|Appareils qui brouillent de plus loin qu’à l’habitude.
fastHunt|Électricité et froid|hn|4|Raiju|Chasse naturelle vers 50–65 % près d’appareils actifs.
quick|Encens et flammes|hn|9|Démon|Nouvelle tentative naturelle entre 20 s incluses et 25 s exclues après la fin de la chasse.
early|Encens et flammes|hn|-9|Esprit|Tentative naturelle avant 3 min après un encens réussi, sans maudit.
candle|Encens et flammes|hn|7|Onryo|Flamme soufflée avant que le crucifix dessous soit consommé, souvent.
lit|Encens et flammes||-6|Onryo|Rallume une flamme sans joueur.
curse|Voix et sons||6|Moroï|Après son paranormal ou Spirit Box, sanité qui chute vite en pleine lumière.
quiet|Voix et sons||3|Myling|Beaucoup de sons paranormaux au micro parabolique.
voice|Voix et sons|hn|5|Yokaï|Chasse naturelle vers 50–80 % pendant que des joueurs parlent dans la pièce.
sing|Voix et sons||3|Banshee|Chants d’événement répétés autour du même joueur.
blink|Manifestations|h|8|Fantôme|En chasse : longues phases invisibles entre clignotements.
mist|Manifestations||-7|Oni,Kormos|Boule de brume vers un joueur, finit par un souffle, pas de corps.
loss|Manifestations||5|Oni|Événement corporel : environ −20 % de sanité.
draw|Manifestations|d|-8|Goryo|Silhouette DOTS vue à l’œil nu, hors chasse.
move|Déplacements|r|-7|Goryo|Changement spontané et durable de pièce favorite, sans vœu de la Patte de singe.
shade|Cachettes et chasse|hn|-7|Ombre|Chasse naturelle qui commence dans la même pièce qu’un joueur, positions confirmées.
throw|Manifestations||4|Poltergeist|Lancers loin et souvent, hors chasse.
age|Manifestations|o|10|Thayé|Deuxième âge Ouija plus élevé sur le même contrat.
door|Manifestations||9|Yurei|Porte de sortie manipulée par l’entité, hors chasse et manifestation.
locked|Encens et flammes||4|Yurei|Après encens : reste ~90 s dans la pièce alors qu’elle bougeait beaucoup avant.
copy|Manifestations||6|Le Mimic|Deux signes très différents sur le même contrat, orbes toujours là.`
    .split('\n')
    .map((l) => {
      let [id, cat, flags, w, types, label] = l.split('|');
      return { id, cat, flags, w: +w, types: types.split(','), label };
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
const checks = [
  ...extras.slice(0, 9),
  ...data.map(([name, , label]) => ({
    id: name,
    cat: huntOnly.has(name) ? 'Chasse et rythme' : 'Autres signatures',
    label,
    flags: flagsByName[name] ?? (huntOnly.has(name) ? 'h' : ''),
    types: [name],
    w: { Spectre: 7, Ombre: 4, Esprit: 5, Myling: 6, 'Le Mimic': 5, Cauchemar: 6 }[name] || 10,
  })),
  ...extras.slice(9),
];
const lookup = new Map(checks.map((x) => [x.id, x]));
const promptsByCheck = new Map(
  `near|N|La chasse a-t-elle commencé juste devant toi, loin de la pièce favorite et sans objet maudit ?
tele|E|Hors manifestation, as-tu détecté un EMF 2 ou 5 à tes pieds sans interaction à proximité ?
telehunt|E|Une chasse a-t-elle commencé près de toi juste après un signal EMF inexpliqué à tes pieds, loin de la pièce favorite ?
roam|E|Plusieurs capteurs ont-ils retracé une marche depuis la pièce favorite jusqu’à un joueur éloigné ?
head|E|Après une approche à pied, as-tu localisé un EMF 2 à hauteur de tête sans interaction proche ?
stalk|E|L’entité rejoint-elle plusieurs fois le même joueur à pied sans signal EMF à l’arrivée ?
focus|N|Pendant plusieurs chasses, l’entité a-t-elle ignoré les autres joueurs à sa portée pour poursuivre la même personne restée à l’intérieur ?
return|E|Après un arrêt en cachette officielle, la chasse suivante a-t-elle commencé par un trajet direct vers la nouvelle position du même joueur ?
grace|E|Après l’arrêt en cachette, un capteur a-t-il détecté l’entité pendant le délai de grâce de la chasse suivante ?
Aswang|N|La chasse a-t-elle pris fin sans décès dès que l’entité a rejoint un joueur repéré dans une cachette officielle ?
Banshee|N|As-tu entendu un long cri aigu distinct des murmures au micro parabolique ?
Cauchemar|N|La lumière s’est-elle éteinte plusieurs fois juste après que tu l’as allumée ?
Dayan|N|À proximité, l’entité accélère-t-elle quand tu marches et ralentit-elle dès que tu t’arrêtes ?
Deildegast|E|Une chasse est-elle devenue nettement plus lente après la manipulation de nombreux objets distincts du décor ?
Démon|E|Une chasse naturelle a-t-elle commencé au moins 60 s mais moins de 90 s après un seul encens efficace ?
Deogen|N|L’entité te trouve-t-elle même caché avant de devenir très lente près de toi ?
Djinn|E|Sans appareil proche, l’accélération brusque à vue au loin suivie du ralentissement près de toi disparaît-elle quand tu coupes le courant ?
Esprit|E|À faible santé mentale, as-tu constaté plusieurs fois au moins trois minutes sans chasse après l’encens ?
Fantôme|N|L’entité a-t-elle disparu à la capture, avec une photo validée sans silhouette ni interférence, alors que la manifestation continuait ?
Gallu|E|Après l’utilisation du sel, de l’encens ou du crucifix, une chasse rapide a-t-elle été suivie d’une chasse plus lente ?
Goryo|N|Dans une pièce vide, la silhouette DOTS était-elle visible à la caméra mais invisible à l’œil nu au même moment ?
Hantu|E|À visibilité constante et appareils éteints, as-tu confirmé au thermomètre que les pas accélèrent dans le froid et ralentissent dans la chaleur ?
Kormos|E|L’entité suit-elle les pas à distance mais passe-t-elle près d’un joueur immobile, silencieux et sans appareil actif ?
Les Jumeaux|E|En plus d’interactions éloignées presque simultanées, as-tu relevé deux vitesses de départ différentes entre les chasses ?
Le Mimic|E|À conditions semblables, les comportements changent-ils radicalement d’une chasse à l’autre ?
Moroï|E|Les pas ont-ils ralenti après une remontée effective de la santé mentale grâce aux médicaments ?
Myling|E|Au même étage, les pas deviennent-ils audibles seulement quand la lampe commence à clignoter ?
Obake|N|As-tu vu une empreinte nette à six doigts aux UV ?
Obambo|E|As-tu chronométré une alternance calme et agressive toutes les deux minutes environ ?
Ombre|N|L’activité reprend-elle régulièrement quand tout le monde quitte la pièce ?
Oni|E|Sur plusieurs clignotements en chasse, le corps reste-t-il visible bien plus longtemps qu’il ne disparaît ?
Onryo|E|Une chasse a-t-elle été tentée après la troisième flamme soufflée, sans autre flamme à proximité ?
Poltergeist|N|Plusieurs objets d’un même tas ont-ils été projetés en même temps hors chasse ?
Raiju|N|À température et visibilité constantes, as-tu reproduit l’accélération en allumant les appareils puis le ralentissement en les coupant ?
Revenant|N|Les pas très lents deviennent-ils immédiatement un sprint quand l’entité repère un joueur ?
Spectre|N|Le sel est-il resté intact après plusieurs traversées confirmées par un capteur ?
Thayé|E|Les chasses deviennent-elles durablement plus lentes quand tu passes du temps près de l’entité sans déplacer d’objets ?
Yokaï|E|Hors de sa vue, l’entité ignore-t-elle les voix et appareils actifs jusqu’à très courte distance ?
Yurei|E|Hors manifestation, as-tu vérifié la fermeture complète d’une porte et une perte simultanée de 15 points de santé à proximité ?
burst|E|Malgré des pas légèrement lents au départ, l’entité atteint-elle sa vitesse maximale très vite en vue continue ?
hidekill|N|Un joueur entièrement caché dans une cachette officielle disponible a-t-il été tué à l’intérieur ?
breath|N|As-tu entendu une respiration lourde sortir de la Spirit Box à très courte distance ?
seeks|N|L’entité a-t-elle rejoint directement plusieurs joueurs cachés, silencieux et sans appareil actif ?
turn|E|Après la perte de vue, l’entité sprinte-t-elle jusqu’à la dernière position connue avant de ralentir ?
step|E|À moins de dix mètres, la cadence suit-elle les arrêts du joueur le plus proche même hors de vue ?
blind|E|L’entité détecte-t-elle un sprint de loin mais perd-elle un joueur proche, immobile et silencieux ?
resetSpeed|E|Après une chasse très lente, la suivante est-elle redevenue rapide sans nouvelle interaction avec le décor ?
twins|N|Deux objets éloignés ont-ils été manipulés presque simultanément dans des zones distinctes ?
dual|E|As-tu relevé deux cadences initiales légèrement différentes entre plusieurs chasses avant détection ?
change|E|La vitesse a-t-elle changé brutalement en pleine chasse à pièce, cible et matériel constants ?
salt|N|L’entité a-t-elle laissé un creux dans le sel ?
saltCycle|E|Sur un trajet vérifié, l’entité perturbe-t-elle certains tas de sel puis en traverse-t-elle d’autres sans les toucher ?
manySteps|E|As-tu compté plus de quatre pas distincts juste après le passage dans un seul tas de sel ?
shape|E|Le modèle de l’entité a-t-il changé pendant un seul clignotement en chasse ?
oddUV|E|As-tu repéré une double marque sur un interrupteur ou cinq doigts sur un clavier sous UV ?
blackout|E|As-tu confirmé que l’entité a coupé directement le disjoncteur sans surcharge ?
powerOn|N|Le courant général a-t-il été rétabli sans intervention d’un joueur ?
switch|N|L’entité a-t-elle allumé elle-même la lumière principale sans retour du courant ?
drain|E|Courant actif, une perte d’environ 25 points de santé a-t-elle coïncidé avec un signal EMF au tableau ?
fog|N|Courant coupé ou cassé, as-tu vu de la buée sortir de la tête de l’entité en chasse ?
range|E|À étage et distance comparables, les appareils se brouillent-ils de plus loin que d’habitude ?
fastHunt|E|Une chasse naturelle a-t-elle débuté entre 50 et 65 % de santé moyenne près d’appareils actifs ?
quick|E|As-tu mesuré de 20 à moins de 25 secondes entre la fin d’une chasse et la tentative naturelle suivante ?
early|E|Une tentative naturelle a-t-elle eu lieu moins de 180 secondes après un encens confirmé ?
candle|E|À plusieurs reprises, la flamme a-t-elle été soufflée avant que le crucifix placé dessous ne soit consommé ?
lit|N|L’entité a-t-elle rallumé une flamme sans l’aide d’un joueur ?
curse|E|Après un son paranormal au micro parabolique, la santé du joueur chute-t-elle rapidement en pleine lumière ?
quiet|E|À durée et portée comparables, les sons paranormaux au micro sont-ils particulièrement fréquents ?
voice|E|Une chasse naturelle a-t-elle commencé entre 50 et 80 % pendant que des joueurs parlaient dans la pièce ?
sing|N|Les manifestations chantées se répètent-elles autour du même joueur ?
blink|E|Sur plusieurs clignotements en chasse, les phases invisibles sont-elles particulièrement longues ?
mist|N|As-tu vu une boule de brume foncer vers un joueur et finir par un souffle sans silhouette humaine ?
loss|E|Une manifestation corporelle a-t-elle coûté environ 20 points de santé au même joueur ?
draw|N|As-tu vu la silhouette DOTS directement à l’œil nu, hors chasse et manifestation ?
move|E|La pièce favorite a-t-elle changé durablement, sans simple excursion ni vœu de santé mentale de la Patte de singe ?
shade|E|La chasse naturelle a-t-elle débuté dans la même pièce qu’un joueur, les deux positions étant confirmées ?
throw|N|Hors chasse, l’entité projette-t-elle souvent des objets très loin ?
age|N|La planche Ouija a-t-elle donné un âge plus élevé à la deuxième mesure dans la même partie ?
door|N|L’entité a-t-elle manipulé la porte de sortie hors chasse et hors manifestation ?
locked|E|Après l’encens, l’entité est-elle restée environ 90 secondes dans la même pièce alors qu’elle sortait souvent avant ?
copy|E|As-tu observé deux signatures incompatibles à des moments différents, avec des orbes persistants ?`
    .split('\n')
    .map((l) => {
      let [id, level, q] = l.split('|');
      return [id, { expert: level === 'E', q }];
    }),
);
for (let x of checks) Object.assign(x, promptsByCheck.get(x.id));
const distinctive = new Set(
  'Aswang return Banshee Dayan Démon Deogen Djinn Fantôme Goryo Hantu Obake Obambo Poltergeist Raiju Revenant Spectre Yurei breath manySteps shape oddUV drain fog quick age door hidekill salt blackout powerOn switch early lit mist draw shade'.split(
    ' ',
  ),
);
lookup.get('Spectre').types = ['Spectre', 'Gallu'];
const book = Object.fromEntries(
  `Aswang|La cachette interrompt la chasse|Sa vitesse initiale est légèrement inférieure à la normale. En vue continue, il atteint sa vitesse maximale plus tôt. Quand la chasse se termine ainsi, il rejoint la position que le joueur occupe au début de la chasse suivante, même pendant le délai de grâce. Il se déplace à pied.|Note si la chasse finit précisément quand il atteint une cachette officielle occupée par un joueur déjà repéré. Surveille ensuite les capteurs pendant le délai de grâce.|Un coin derrière un meuble ou une cachette bloquée ne protège pas. Une fin de chasse ordinaire peut coïncider avec la cachette. Le Deogen continue à poursuivre un joueur caché et ralentit à son contact.|Deogen,Les Jumeaux
Banshee|Une seule cible à la fois|Elle choisit un joueur et peut le rejoindre à pied sans laisser de signal EMF à l’arrivée. Quand sa cible est à l’intérieur, sa santé mentale individuelle gouverne le seuil de chasse. Elle peut ignorer les autres joueurs durant la poursuite.|Cherche son cri distinctif au micro parabolique et compare les trajets de plusieurs chasses. En solo, le ciblage ne permet pas de trancher.|Le Dayan est aussi féminin. Il réagit au mouvement du joueur proche. Une Banshee peut changer de comportement si sa cible sort.|Dayan,Spectre
Cauchemar|L’obscurité favorise la chasse|Le seuil dépend de la lumière de la pièce où se trouve l’entité. Elle peut éteindre immédiatement un interrupteur actionné par un joueur et ne peut pas allumer elle-même l’éclairage principal.|Répète le test sur plusieurs interrupteurs et observe le sens du changement. Distingue l’allumage d’une lampe du simple retour du courant.|Une extinction isolée arrive avec beaucoup d’entités. Le Djinn profite du courant, même dans une pièce éteinte. L’Onryo réagit aux flammes.|Djinn,Onryo
Dayan|Les mouvements proches modifient sa vitesse|À moins de 10 m environ, le joueur le plus proche détermine son rythme. À 100 %, elle passe de 1,20 m/s à l’arrêt à 2,25 m/s en mouvement. Plus loin, sa base revient à 1,70 m/s.|Compare le rythme des pas au moment où le joueur le plus proche s’arrête puis repart. Vérifie la position des coéquipiers.|Le Deogen ralentit avec la distance qui se réduit, même si tu bouges. Le Kormos peut détecter un sprint de beaucoup plus loin.|Deogen,Kormos,Banshee
Deildegast|Les interactions ralentissent la chasse suivante|À 100 %, il commence à 3 m/s et perd 0,10 m/s par objet distinct manipulé par un joueur, jusqu’à 0,40 m/s. La vitesse se fixe au début de la chasse. Le compteur repart après une tentative.|Entre deux tentatives, touche 26 éléments différents comme des objets du décor, interrupteurs et robinets. Compare ensuite les pas sur tout le trajet.|Manipuler le même objet plusieurs fois ne suffit pas. Le Thayé vieillit durablement. Le Deogen ralentit seulement en approchant sa cible.|Thayé,Deogen
Démon|Une nouvelle chasse peut survenir très tôt|Son pouvoir peut déclencher une chasse à toute santé mentale. Il peut repartir après 20 secondes de repos et le crucifix agit à une portée supérieure de moitié.|Après un encens efficace hors chasse, chronomètre la prochaine tentative naturelle. Entre 60 et 90 secondes, le Démon est une piste forte.|L’Onryo peut aussi chasser très tôt après des flammes soufflées. Une chasse maudite ou un encens manqué invalide le chronométrage.|Onryo,Esprit
Deogen|Il sait où tu te caches|Il connaît la position des joueurs. Très rapide à distance, il tombe à environ 0,40 m/s à proximité immédiate. Il ne gagne pas progressivement de vitesse à vue.|Observe la transition entre le sprint lointain et les pas très lents à proximité. Une respiration lourde très proche à la Spirit Box est un autre indice.|Un Revenant accélère après détection. Le Dayan ralentit si le joueur proche arrête de bouger. Une cachette ne protège pas du Deogen.|Revenant,Dayan,Deildegast
Djinn|Accélération à distance sous tension|Quand le disjoncteur fonctionne et qu’il voit une cible à plus de 3 m, il peut passer directement à 2,50 m/s à vitesse normale. Son pouvoir peut aussi faire perdre de la santé mentale.|Compare deux trajets similaires avec puis sans courant, en éloignant les appareils actifs. Écoute si le surcroît de vitesse cesse au contact.|Le Raiju réagit aux appareils même sans courant général. Une surcharge électrique peut couper le disjoncteur sans intervention directe du Djinn.|Raiju,Hantu
Esprit|Longue protection après l’encens|Après un encens efficace, il ne peut normalement pas initier de chasse naturelle pendant 180 secondes. Son rythme et son seuil habituels sont standards.|Chronomètre à faible santé mentale, hors chasse, avec une seule application. Une tentative naturelle avant trois minutes contredit cette piste.|L’Ombre peut attendre parce qu’un joueur reste dans sa pièce. Un long silence isolé ne confirme rien. Le Démon peut repartir après une minute.|Ombre,Démon
Fantôme|Une silhouette qui disparaît à la capture|Il peut marcher vers un joueur et laisser un signal EMF 2 à hauteur de tête en arrivant. En chasse, ses phases invisibles sont longues. Photographier une manifestation peut faire disparaître son corps tandis que le son et les autres effets continuent.|Vérifie que le journal reconnaît réellement la capture de l’entité alors que la silhouette manque sur l’image.|Un cliché raté ou la fin de la manifestation ne suffit pas. L’Oni reste visible plus longtemps. L’Obake change brièvement de modèle.|Oni,Obake
Gallu|Trois états liés aux protections|À l’état normal, le sel, l’encens ou un crucifix consommé peuvent le mettre en colère. Il devient rapide et peut ignorer le sel. Après cette chasse, il s’affaiblit avant de revenir à la normale.|Compare les passages sur le sel et le rythme avant puis après la chasse rapide. Un retour à des pas lents avec du sel perturbé est instructif.|Un Spectre ne perturbe jamais le sel. Le changement de l’Obambo dépend du temps, indépendamment de tes protections.|Spectre,Obambo
Goryo|Les DOTS passent par la caméra|Sa silhouette DOTS apparaît à la caméra quand aucun joueur ne se trouve dans sa pièce au déclenchement. Il reste près de sa pièce favorite et ne la change pas spontanément.|Depuis la pièce voisine, compare à la fois l’écran vidéo et la vue directe du même projecteur. Demande à tous les joueurs de sortir de la zone.|Voir les DOTS sur un écran seul ne suffit pas. L’Oni peut aussi apparaître à la caméra. Une brève excursion hors de la pièce ne prouve pas un déménagement.|Oni,Spectre
Hantu|Le froid accélère ses pas|Son allure suit la température locale. À 100 %, elle va de 1,40 m/s au-dessus de 15 °C à 2,70 m/s sous 0 °C, par paliers. Il ne gagne pas progressivement de vitesse en voyant un joueur. Il ne peut pas rallumer le disjoncteur. Courant coupé, son souffle peut être visible pendant la chasse.|Mesure la température de deux pièces et écoute les transitions sur le même trajet. Vérifie que le souffle vient de la tête de l’entité.|Le Djinn a besoin du courant pour son accélération spéciale. Le Raiju accélère près du matériel actif, souvent concentré dans la pièce froide.|Djinn,Raiju
Kormos|Il repère surtout les déplacements|Sa vision est limitée. Les pas peuvent le guider à distance, surtout le sprint. Une voix ou un appareil tenu actif reste détectable même si le joueur cesse de bouger.|Compare ses réactions aux pas et à l’immobilité, sans micro ouvert ni appareil actif. Vérifie si le changement commence avant le contact visuel.|Le Yokaï détecte mal le son et l’électronique à distance. Le Dayan change de vitesse surtout dans la zone proche.|Yokaï,Dayan
Les Jumeaux|Deux zones d’interaction, une seule entité|L’entité agit à courte portée et dans une zone étendue. Selon l’origine de la chasse, elle part à environ 1,50 ou 1,90 m/s à 100 %, puis accélère à vue.|Repère deux interactions rapprochées dans des zones distinctes. Compare ensuite la vitesse initiale de plusieurs chasses avant détection.|Une cassure sur le graphe d’activité ne suffit pas. Le Poltergeist projette plusieurs objets ensemble. L’Obambo peut changer de rythme en pleine chasse.|Poltergeist,Obambo
Le Mimic|Une imitation et des orbes bonus|Il peut changer d’imitation toutes les 30 à 120 secondes hors chasse, sans copier les preuves de l’entité imitée. Ses vraies preuves restent les UV, le gel et la Spirit Box. Ses orbes s’ajoutent au quota, même à zéro preuve.|Retourne filmer la pièce favorite après un déplacement. À trois preuves, cherche la quatrième observation au lieu de compter les orbes dans le quota.|Orbes, gel et UV évoquent le Hantu. Orbes, gel et Spirit Box évoquent l’Onryo. Orbes, UV et Spirit Box évoquent le Kormos. À quota réduit, une vraie preuve peut rester masquée.|Hantu,Onryo,Kormos
Moroï|La santé mentale pilote sa vitesse|Il accélère quand la santé mentale moyenne baisse et peut encore accélérer à vue. Une réponse à la Spirit Box ou certains sons paranormaux peuvent maudire le joueur qui les entend. La vitesse de base va de 1,50 m/s à partir de 45 % à 2,25 m/s sous 5 % à vitesse normale.|Compare les pas hors ligne de vue avant et après une restauration significative de santé mentale. Vérifie que le médicament a déjà agi.|Le Thayé ralentit en vieillissant, indépendamment des médicaments. Le Hantu répond à la température. Une variation de pièce peut brouiller le test.|Thayé,Hantu
Myling|Des pas audibles tardivement|Pendant la chasse, ses sons et ses pas portent moins loin que ceux de la plupart des entités. Hors chasse, ses sons paranormaux peuvent être fréquents.|Pose une lampe allumée près de toi au même étage. Compare le moment où elle clignote avec celui où les pas deviennent audibles, puis avec leur disparition.|Le Raiju perturbe les appareils de plus loin. Les étages, les obstacles et le mixage audio peuvent aussi fausser cette comparaison.|Raiju,Yokaï
Obake|Des empreintes et une apparence atypiques|Certaines interactions ne laissent aucune trace UV. D’autres produisent une empreinte inhabituelle, notamment une main à six doigts. Sa silhouette peut changer pendant un clignotement en chasse.|Inspecte plusieurs surfaces juste après leur manipulation. Sur une vidéo de chasse, compare le modèle avant et après chaque clignotement.|La probabilité UV personnalisée peut expliquer une trace absente. Le Fantôme disparaît longtemps sans forcément changer de modèle. Le Mimic peut reproduire cette signature.|Fantôme,Le Mimic
Obambo|Un cycle de deux minutes|Il alterne entre calme et agressivité. Son seuil passe de 10 à 65 % et sa vitesse de 1,45 à 1,96 m/s à 100 %. La transition peut tomber en pleine chasse.|Note l’heure de chaque changement brutal. Une chasse commencée en phase agressive peut aussi durer moins longtemps.|Les Jumeaux changent de vitesse initiale entre les chasses. Le Gallu change d’état en réaction au matériel de protection.|Les Jumeaux,Gallu
Ombre|La présence humaine la freine|Elle devient discrète à proximité des joueurs. Elle ne démarre pas de chasse naturelle si elle partage la pièce d’un joueur. Son seuil habituel est de 35 %.|Place des capteurs aux passages et compare la pièce occupée puis vide. Vérifie la position réelle de l’entité au départ de la chasse.|Une chasse depuis la pièce voisine reste possible. L’Esprit attend après l’encens. Le Goryo exige une pièce vide pour ses DOTS, pas pour chasser.|Esprit,Goryo
Oni|Très visible pendant les chasses|Il passe une grande partie de chaque cycle de clignotement à découvert. Il se manifeste volontiers près des joueurs et ne produit pas la boule de brume qui file vers un joueur avec un souffle.|Observe plusieurs clignotements sur un trajet dégagé. Distingue la boule de brume d’une manifestation corporelle qui se termine aussi par un souffle.|Le Fantôme reste invisible plus longtemps. Une simple silhouette de brume ou de la buée froide ne permet pas d’écarter l’Oni.|Fantôme,Ombre
Onryo|Le feu protège et déclenche|Une flamme proche peut bloquer une tentative à la place du crucifix. Après trois flammes soufflées, il peut tenter de chasser quelle que soit la santé mentale.|Compte les extinctions dues à l’entité, puis vérifie la consommation d’un crucifix après la troisième. Tiens compte des autres flammes et de l’encens.|Un délai de repos peut retarder la tentative. Le Démon peut aussi chasser tôt. Une flamme éteinte faute de combustible ne compte pas.|Démon,Le Mimic
Poltergeist|Une projection groupée|Son pouvoir peut déplacer plusieurs objets proches en une fois et faire perdre de la santé mentale aux joueurs voisins. Une pièce vide réduit les occasions de l’observer.|Rassemble des objets légers dans sa zone et surveille le tas à la caméra hors chasse. Cherche un départ simultané dans plusieurs directions.|Les Jumeaux agissent souvent en deux endroits différents. En chasse, le Poltergeist peut interagir sans lancer. D’autres entités peuvent aussi enchaîner des lancers rapides.|Les Jumeaux,Oni
Raiju|L’électronique accélère sa chasse|Près du matériel actif des joueurs, il peut atteindre directement 2,50 m/s à 100 % et chasser plus tôt. Son rayon de perturbation des appareils est étendu.|Compare deux portions du trajet avec et sans appareils actifs. Éloigne aussi les équipements posés au sol lors du second essai.|Le Djinn dépend du disjoncteur et de la vue. Un clignotement précoce peut donner l’impression que le Raiju a les pas discrets du Myling.|Djinn,Myling
Revenant|La détection déclenche un sprint|À 100 %, il patrouille à 1 m/s puis passe à 3 m/s dès qu’il détecte un joueur. Il garde cette vitesse jusqu’à la dernière position connue avant de ralentir.|Écoute le rythme avant la détection, pendant le sprint puis après la perte de la cible. Une voix ou un appareil peut déclencher le changement sans contact visuel.|Le Deogen ralentit au contact. Le Djinn accélère en vue avec le courant. Un Revenant déjà alerté peut sembler rapide dès le départ.|Deogen,Djinn
Spectre|Le sel reste intact|Il ne perturbe jamais les tas de sel. Hors chasse et manifestation, il peut se téléporter près d’un joueur et produire un EMF 2 ou 5 au niveau des pieds. Si les conditions sont réunies, il peut ensuite chasser depuis cet endroit. La téléportation ne déclenche pas automatiquement la chasse.|Couvre un passage étroit avec du sel et un capteur de mouvement. Confirme plusieurs traversées au même endroit et vérifie directement les tas.|Le Fantôme et la Banshee peuvent rejoindre un joueur à pied. Un départ de chasse éloigné de la pièce favorite ne prouve donc pas une téléportation. Un tas perturbé écarte le Spectre, avec ou sans trace UV. Le tas seul ne valide pas les UV. Le Gallu en colère peut temporairement traverser le sel sans le toucher.|Gallu,Banshee,Fantôme
Thayé|Il vieillit près des joueurs|Jeune, il est rapide, actif et capable de chasser tôt. Le temps passé près des joueurs peut le faire vieillir par étapes. Son activité, son seuil et sa vitesse diminuent durablement.|Compare des chasses espacées après être resté dans sa pièce. Avec une planche Ouija disponible, deux réponses d’âge différentes peuvent appuyer la piste.|Le Deildegast récupère après une tentative. Le Moroï réagit aux variations de santé mentale. Le Thayé ne reprend pas sa vitesse de jeunesse.|Deildegast,Moroï
Yokaï|La parole favorise une chasse précoce|Parler dans sa pièce peut relever son seuil à 80 %. Pendant la chasse, la portée à laquelle il détecte les voix et appareils actifs est très réduite. Sa vue reste fonctionnelle.|Observe ses réactions à des sons hors de sa ligne de vue. Vérifie le micro et le mode de communication avant d’interpréter une absence de réaction.|Le Myling est difficile à entendre, alors que le Yokaï peine à entendre les joueurs. Le Kormos peut suivre des déplacements à grande distance.|Myling,Kormos
Yurei|Une fermeture de porte coûteuse|Son pouvoir peut fermer une porte et retirer 15 points de santé mentale aux joueurs proches. Après un encens efficace, il reste dans sa pièce actuelle pendant environ 90 secondes.|Observe les portes hors manifestation et hors chasse. Une interaction avec la porte de sortie dans ces conditions est particulièrement révélatrice. Vérifie la santé mentale autour de l’événement.|Le Yurei peut aussi ouvrir et fermer rapidement les portes pendant une chasse. Une manifestation ordinaire peut aussi fermer des portes. Le Cauchemar agit surtout sur les lumières. Le Goryo reste souvent dans sa pièce même sans encens.|Cauchemar,Goryo`
    .split('\n')
    .map((l) => {
      let [name, title, how, test, trap, links] = l.split('|');
      return [name, { title, how, test, trap, links: links.split(',') }];
    }),
);
const lessons = new Map(
  `near|Chasse loin de la pièce favorite|Capteurs de mouvement|Compare les dernières détections avant la fermeture de la sortie et l’origine des premiers pas. Repère les déplacements qui précèdent la chasse.|Une manifestation près de toi ou une entité en excursion ne prouve pas une téléportation. Le lieu de départ seul ne rapporte aucun point.
tele|Téléportation au niveau des pieds|EMF et capteurs|Place un lecteur près d’un joueur loin des objets interactifs. Hors manifestation, repère un EMF 2 ou 5 au sol sans passage préalable aux capteurs.|Une porte, un lancer ou une manifestation proche peut produire un signal. Le Fantôme peut rejoindre le joueur à pied.
telehunt|Téléportation suivie d’une chasse|EMF et chronologie|Note le signal inexpliqué aux pieds avant le brouillage des appareils. Vérifie que les premiers pas de chasse partent ensuite de cette zone.|Le signal doit précéder la chasse. Les interférences pendant celle-ci ne sont pas une preuve EMF.
roam|Approche à pied|Deux capteurs|Aligne les capteurs entre la pièce favorite et le joueur éloigné. Un déclenchement dans l’ordre indique un trajet à pied plausible.|Les coéquipiers peuvent déclencher les capteurs. Une seule traversée ne révèle pas la cible.
head|Signal EMF à hauteur de tête|EMF et capteurs|Confirme le trajet à pied puis localise le signal EMF 2 près de la tête du joueur à l’arrivée.|Un interrupteur voisin brouille la lecture. Compare avec le signal au sol du Spectre.
stalk|Pistage silencieux|Capteurs et EMF|Fais varier la position du même joueur sur un étage. Repère les trajets répétés vers lui sans interaction EMF à l’arrivée.|Un passage fréquent dans un couloir commun peut donner une fausse impression de ciblage.
focus|Cible unique en multijoueur|Observations de l’équipe|Compare plusieurs chasses où la cible présumée est à l’intérieur. Note les joueurs dépassés et le joueur réellement poursuivi.|Si la cible est dehors, le comportement change. Un seul joueur ignoré ne suffit pas.
return|Retour vers le joueur caché|Capteurs de mouvement|Après un arrêt en cachette officielle, note où se trouve ce joueur au début de la chasse suivante. Compare les premiers déplacements avec cette nouvelle position.|L’entité rejoint une position à pied. Un départ près de la cachette précédente ne valide pas ce test.
grace|Mouvement pendant le délai de grâce|Chronomètre et capteurs|Après un arrêt en cachette, compare le premier déclenchement au délai de grâce du contrat suivant le début de la nouvelle chasse.|Un délai nul empêche la mesure. Écarte un passage de joueur ou une chasse maudite au délai différent.
Aswang|Arrêt en cachette officielle|Cachette disponible et chronomètre|Vérifie que le joueur a été repéré et que l’entité atteint réellement son placard ou casier disponible. La chasse doit finir à cet instant sans décès.|Une cachette improvisée ne convient pas. Si la durée normale arrivait à son terme, répète l’observation.
Banshee|Cri au micro parabolique|Micro parabolique ou enregistreur|Écoute plusieurs sons paranormaux et cherche un cri aigu prolongé, distinct du murmure ordinaire.|Un chant de manifestation ou les bruits de chasse ne sont pas ce cri. Son absence ne permet pas de trancher.
Cauchemar|Extinction réflexe|Interrupteurs et éclairage|Allume une lampe de pièce lorsque l’entité est proche et observe le retour immédiat de l’interrupteur. Compare plusieurs lampes.|Une ampoule brisée, une surcharge ou une extinction simultanée par un coéquipier invalide le test.
Dayan|Vitesse liée au mouvement proche|Son des pas et positions|Synchronise les arrêts du joueur le plus proche avec les variations de cadence dans un rayon d’environ 10 m.|Un autre joueur plus proche prend la priorité. Le Deogen ralentit selon la distance, même si tu marches.
Deildegast|Ralentissement par objets distincts|Objets du décor et compteur|Entre deux tentatives, manipule des objets différents. À 100 %, chaque élément compté retire 0,10 m/s jusqu’à 0,40 m/s après 26 éléments.|Une répétition sur le même objet ne compte pas. Les objets déplacés par l’entité ne participent pas au compteur.
Démon|Chasse après une minute d’encens|Encens et chronomètre|Déclenche un seul encens à portée de l’entité, hors chasse. Chronomètre jusqu’à une tentative naturelle entre 60 secondes incluses et 90 exclues.|Une chasse maudite ou un encens trop éloigné rend le résultat inexploitable.
Deogen|Ralentissement au contact|Son des pas|Compare une longue approche rapide et les derniers mètres très lents, même si la cible continue de bouger.|Une entité qui ralentit seulement quand le joueur s’arrête évoque aussi le Dayan.
Djinn|Accélération sous tension|Disjoncteur et ligne de vue|Compare les passages à plus de 3 m en vue du joueur, avec puis sans courant. À 100 %, le bonus fixe atteint 2,50 m/s.|Le Raiju atteint aussi cette vitesse près des appareils actifs. Éloigne-les pour comparer.
Esprit|Protection de trois minutes|Encens et chronomètre|À faible santé mentale, note les tentatives après un encens confirmé. Cherche un délai proche de 180 secondes sur plusieurs essais.|Un long silence peut venir d’une Ombre, d’une santé trop élevée ou du hasard.
Fantôme|Disparition sur une capture|Appareil photo et journal|Pendant une manifestation, compare le cliché reconnu par le journal à la scène réelle. Les sons peuvent continuer après la disparition.|Une image vide qui ne valide pas l’entité ne compte pas. Vérifie que la manifestation ne finissait pas déjà.
Gallu|Cycle des protections|Sel, encens ou crucifix|Note quelle protection a agi, puis compare la première chasse rapide à la suivante, plus lente. Observe aussi si le sel est de nouveau perturbé.|Une variation sans lien temporel avec le matériel peut venir du cycle de l’Obambo.
Goryo|DOTS visibles seulement en vidéo|Projecteur DOTS et caméra|Vide la pièce et observe le même passage depuis le seuil, simultanément à l’œil nu et à la caméra. Cherche une silhouette limitée à l’écran.|Une vidéo prise sans observateur direct ne prouve pas la différence. Les orbes ne dessinent pas de corps.
Hantu|Cadence liée au froid|Thermomètre et pas|Mesure deux pièces reliées. Vérifie si les pas accélèrent en entrant dans la pièce froide et ralentissent dans la zone chaude.|Le matériel actif est souvent concentré dans la pièce froide. Déplace-le pour distinguer le Raiju.
Kormos|Détection du déplacement|Son et caméra|Compare les trajectoires lorsque le joueur marche puis reste immobile sans parler et sans équipement actif tenu en main.|L’entité peut rejoindre la dernière position détectée. Un croisement fortuit ne confirme rien.
Les Jumeaux|Deux zones et deux cadences|Capteurs et son|Relève des interactions presque simultanées dans deux zones puis compare les premiers pas avant détection sur plusieurs chasses.|Une cassure sur le moniteur seule est insuffisante. Il n’y a qu’une entité active.
Le Mimic|Changements de signature|Caméra et carnet|Compare plusieurs chasses dans des conditions similaires. Recherche des signatures incompatibles et retourne vérifier les orbes dans la pièce favorite.|Le Gallu, l’Obambo et les Jumeaux peuvent varier sans imitation. Les orbes seuls ne suffisent normalement pas.
Moroï|Ralentissement après médicament|Médicaments et santé mentale|À faible santé moyenne, compare la cadence hors ligne de vue avant puis après une remontée effective de santé de l’équipe.|Un médicament sans effet ou une variation trop faible ne change pas forcément le palier.
Myling|Pas audibles à courte portée|Lampe posée et écoute|Au même étage, compare le premier clignotement de la lampe avec le moment où les pas deviennent audibles. Vérifie aussi l’éloignement.|Les étages et les réglages audio faussent le test. Le Raiju brouille les appareils de plus loin.
Obake|Main à six doigts|Lampe UV|Inspecte rapidement une porte ou une fenêtre manipulée. Compte les doigts sur une seule empreinte nette.|Deux empreintes superposées peuvent tromper. Le Mimic peut reproduire cette marque s’il révèle les UV.
Obambo|Alternance calme et agressive|Chronomètre et audio|Compare l’heure des changements de cadence sur plusieurs chasses. Recherche un rythme proche de deux minutes, indépendant des protections.|Un seul changement de vitesse peut venir de la vue, de la température ou des appareils.
Ombre|Activité sensible à la présence|Capteurs et caméra|Compare plusieurs périodes avec et sans joueur dans la pièce réellement occupée par l’entité. Observe les interactions à distance.|Une activité réglée sur faible ou un changement de pièce peut produire le même silence.
Oni|Longues apparitions en chasse|Vidéo de chasse|Observe plusieurs cycles sur un couloir dégagé. Compare le temps visible au temps invisible entre deux clignotements.|Une seule image ou un obstacle ne donne pas la cadence. Le Fantôme présente la tendance inverse.
Onryo|Troisième flamme soufflée|Flamme, crucifix et compteur|Compte les extinctions dues à l’entité. Après la troisième, vérifie si le crucifix est utilisé ou si une chasse est tentée en l’absence d’autre flamme.|Une flamme épuisée ne compte pas. L’encens, le délai de repos et les autres flammes peuvent différer ou empêcher la tentative.
Poltergeist|Projection groupée|Objets légers et caméra|Dispose plusieurs objets proches et filme hors chasse. Cherche un départ simultané dans plusieurs directions.|Des lancers successifs ou une collision entre objets ne prouvent pas une projection groupée.
Raiju|Accélération près de l’électronique|Équipements électroniques|Compare deux portions du même trajet, l’une avec des appareils actifs, l’autre sans. Répète après avoir déplacé les appareils.|Le Djinn dépend de la vue et du courant général. Le Hantu répond au froid.
Revenant|Sprint à la détection|Audio et positions|Repère la transition brutale entre les pas lents hors détection et le sprint dès qu’un joueur est localisé.|Un appareil allumé ou une voix peut révéler le joueur avant le contact visuel.
Spectre|Traversée du sel intact|Sel et capteur de mouvement|Couvre la largeur du passage et confirme plusieurs traversées par l’entité. Examine directement le relief des tas.|L’absence de traces UV ne signifie pas que le sel est intact. Un Gallu en colère peut également le traverser.
Thayé|Vieillissement durable|Chronomètre et pas|Compare les vitesses de départ après plusieurs périodes de présence près de l’entité. Observe aussi le déclin de l’activité.|Le Deildegast récupère après une tentative. Le Moroï réagit à la santé mentale.
Yokaï|Faible détection des voix|Micro et équipement actif|Hors ligne de vue, compare la réaction à une voix ou un appareil tenu à distance puis à proximité, sans changer les autres paramètres.|Vérifie le micro et le mode de communication. La vue de l’entité reste efficace.
Yurei|Porte fermée et perte de santé|Porte et écran de santé|Note le mouvement complet de la porte hors chasse et manifestation. Compare la santé des joueurs proches avant et après.|Une porte qui se ferme seule pendant une manifestation est banale. Vérifie les actions des coéquipiers.
burst|Accélération précoce|Vidéo et cadence|Mesure le temps pour atteindre la vitesse maximale en vue continue. Cherche une montée proche de 9 secondes au lieu d’environ 13.|Une ligne de vue déjà engagée ou une accélération fixe fausse la mesure.
hidekill|Décès dans une cachette officielle|Témoin et emplacement|Confirme que le joueur était entièrement à l’intérieur d’une cachette disponible au moment du décès.|Un pas au-dehors ou une cachette improvisée ne contredit pas l’Aswang.
breath|Respiration dans la Spirit Box|Spirit Box|Écoute une réponse respiratoire lourde au lieu d’un mot, à environ un mètre de l’entité, lumière éteinte.|Un souffle de manifestation entendu dans la pièce ne vient pas du haut-parleur. Le Mimic peut copier cette réponse.
seeks|Recherche des joueurs cachés|Positions de l’équipe|Compare les trajets vers plusieurs joueurs cachés et silencieux sans électronique active. Vérifie le ralentissement final.|Une cible vue en entrant dans sa cachette est déjà repérée par de nombreuses entités.
turn|Course vers la dernière position|Audio et angle de couloir|Note où la vue se coupe. Vérifie que le sprint continue jusque-là puis que le rythme redescend progressivement.|Un micro ou un appareil encore actif peut maintenir la détection.
step|Arrêt et reprise hors de vue|Écoute et distance|À distance comparable, note si la cadence suit le mouvement du joueur le plus proche même derrière un angle.|Un autre joueur plus proche ou une variation de distance peut modifier la réponse.
blind|Sprint détecté de loin|Audio et observation d’équipe|Compare un déplacement rapide à distance avec l’immobilité à proximité. Isole la voix et les appareils actifs.|Une perte de vue ordinaire peut expliquer un seul changement de direction.
resetSpeed|Réinitialisation après tentative|Carnet des interactions|Compare une chasse précédée de nombreux objets manipulés à la suivante sans nouvelle interaction. Observe la vitesse dès les premiers pas.|Les coéquipiers, même morts, peuvent modifier le compteur sans que tu le voies.
twins|Deux interactions éloignées|Deux observateurs|Horodate les deux interactions et vérifie que les zones sont réellement séparées. Recherche une répétition.|Une pile d’objets projetée au même endroit évoque plutôt le Poltergeist.
dual|Deux vitesses de départ|Enregistrement des pas|Compare plusieurs débuts de chasse avant toute détection. À 100 %, cherche deux groupes autour de 1,50 et 1,90 m/s.|Une accélération au milieu du même trajet ne correspond pas à ce test.
change|Bascule en pleine chasse|Chronomètre|Repère un changement net à environnement constant puis cherche la même alternance environ deux minutes plus tard.|Un changement de cible ou de ligne de vue peut modifier brutalement les pas.
salt|Sel perturbé sans trace UV|Sel|Inspecte directement le tas déformé après le passage. La perturbation suffit à contredire le Spectre.|Cette observation seule ne valide pas les UV. Il faut une véritable empreinte lumineuse.
saltCycle|Sel parfois ignoré|Plusieurs tas et capteurs|Sur une même trajectoire, observe si le premier tas est touché et les suivants restent intacts après quelques secondes. Compare après la chasse.|Un détour ou un espace entre les tas peut simuler ce changement.
manySteps|Longue série de pas après le sel|Un tas et écoute|Isole un seul tas hors chasse et compte les pas audibles qui suivent immédiatement la perturbation.|Deux tas déclenchés presque ensemble ou des pas de joueurs faussent le compte.
shape|Changement de modèle en chasse|Vidéo|Compare les vêtements et la silhouette juste avant et après un clignotement. Cherche un autre modèle qui ne dure qu’un instant.|Une posture différente du même modèle ou une ombre ne suffit pas. Le Mimic peut imiter ce changement.
oddUV|Autres empreintes atypiques|Lampe UV|Inspecte plusieurs interrupteurs et claviers. Cherche deux marques sur un interrupteur ou cinq doigts sur un clavier.|La forme dépend du support. Une simple absence d’UV n’identifie pas l’Obake.
blackout|Coupure directe du disjoncteur|Tableau électrique|Vérifie que peu de lampes étaient allumées et qu’aucun joueur n’a touché au tableau. Cherche une interaction locale.|Une surcharge n’est pas une coupure directe et ne contredit pas le Djinn.
powerOn|Courant rétabli par l’entité|Tableau électrique|Confirme le retour de l’alimentation générale sans intervention d’un joueur au tableau.|Une lampe rallumée dans une seule pièce ne prouve pas le rétablissement du courant.
switch|Éclairage principal allumé|Interrupteur|Observe un passage de la position éteinte à allumée avec le courant déjà actif et aucun joueur sur l’interrupteur.|Un détecteur automatique ou un éclair de manifestation ne compte pas.
drain|Perte soudaine sous tension|EMF au tableau et écran de santé|Compare une chute voisine de 25 points chez un joueur proche de l’entité avec un signal simultané au tableau alimenté.|Écarte les objets maudits et les manifestations. La moyenne du groupe peut masquer la perte individuelle.
fog|Souffle de l’entité en chasse|Vidéo et disjoncteur|Courant coupé ou cassé, repère une bouffée de vapeur qui suit la tête de l’entité pendant une chasse.|La respiration du joueur au premier plan et le froid de la pièce ne suffisent pas.
range|Brouillage à grande distance|Lampe et repères au sol|Sur un même étage, repère la distance à laquelle l’électronique se brouille. Vérifie sa vitesse près du matériel actif.|Des pas tardifs du Myling donnent aussi l’impression que le brouillage commence tôt.
fastHunt|Chasse près du matériel actif|Écran de santé et appareils|Note la santé moyenne juste avant la tentative naturelle et l’emplacement des appareils actifs par rapport à l’entité.|Une autre capacité de chasse précoce peut coïncider avec la présence du matériel.
quick|Reprise en moins de 25 secondes|Chronomètre|Démarre à la fin réelle de la chasse et arrête au début de la tentative naturelle suivante. Cherche un délai de 20 à moins de 25 secondes.|Une manifestation ou une chasse déclenchée par un objet maudit invalide la mesure.
early|Tentative avant trois minutes|Encens et chronomètre|Confirme une application à portée puis note toute tentative naturelle avant 180 secondes, même bloquée par un crucifix.|Si l’encens a raté l’entité ou que la chasse est maudite, ne conclus rien.
candle|Priorité de la flamme|Flamme et crucifix|Place les deux au même endroit. Vérifie sur plusieurs tentatives si la flamme est soufflée avant toute consommation du crucifix.|La portée du crucifix peut dépasser celle de la flamme. Une extinction ordinaire est possible.
lit|Flamme rallumée|Bougie ou lanterne|Observe une flamme précédemment éteinte redevenir active sans joueur ni autre source d’allumage.|Vérifie que c’est bien la flamme et non l’éclairage électrique de la pièce.
curse|Perte de santé en pleine lumière|Micro parabolique ou Spirit Box|Après une réponse ou un son paranormal, surveille la santé du joueur concerné dans une pièce correctement éclairée.|Une manifestation ou une pièce insuffisamment éclairée peut expliquer la perte. La moyenne seule est peu informative.
quiet|Sons paranormaux fréquents|Micro parabolique|Compare le nombre de sons distincts pendant plusieurs intervalles de même durée, à portée et orientation constantes.|Un cri unique de Banshee est un autre phénomène. Une courte série peut être aléatoire.
voice|Chasse précoce après des voix|Micro et santé moyenne|Relève une conversation dans la pièce occupée par l’entité et la santé juste avant une chasse naturelle.|Une voix dans une autre pièce ne suffit pas. Plusieurs entités peuvent chasser tôt.
sing|Manifestations chantées|Audio et positions|Note les chants de manifestation et le joueur concerné à chaque événement. Cherche une répétition autour de la même personne.|Le chant pendant une chasse est différent. Le chant seul ne confirme pas la Banshee.
blink|Longues périodes invisibles|Vidéo de chasse|Observe plusieurs clignotements au même endroit. La silhouette apparaît brièvement puis disparaît longtemps.|Une caméra brouillée ou un meuble qui coupe la vue raccourcit artificiellement les apparitions.
mist|Boule de brume avec souffle|Observation directe|Identifie une petite masse de brume qui se dirige vers un joueur et disparaît avec un souffle sans silhouette humaine.|Un corps translucide qui marche puis souffle ne correspond pas à ce phénomène.
loss|Forte perte pendant une manifestation|Écran de santé|Compare la valeur individuelle avant et après le contact avec une manifestation corporelle, sans autre événement simultané.|Le drain passif et les pouvoirs de plusieurs entités peuvent s’ajouter. Ne te fie pas à une mesure isolée.
draw|DOTS visibles à l’œil nu|Projecteur DOTS|Sans regarder à travers la caméra, identifie une silhouette formée par les points qui traverse le faisceau hors manifestation.|Un joueur dans le faisceau ou un corps de manifestation éclairé en vert ne valide pas les DOTS.
move|Déménagement de pièce favorite|Thermomètre et caméra|Confirme un refroidissement durable dans une autre pièce et le réchauffement de l’ancienne. Si les orbes sont visibles, vérifie leur déplacement.|Une excursion, une interaction éloignée ou une chasse ailleurs ne suffit pas. Le vœu de santé mentale de la Patte de singe peut forcer le Goryo à changer de pièce.
shade|Départ dans une pièce occupée|Capteurs et positions|Confirme simultanément que l’entité et le joueur se trouvaient dans la même pièce au début de la chasse naturelle.|Une porte ouverte ne fusionne pas deux pièces. Les premiers pas peuvent venir de la pièce voisine.
throw|Lancers puissants et répétés|Objets du décor et caméra|Observe plusieurs lancers hors chasse en comparant leur distance sur une surface dégagée.|Une collision ou un objet qui roule peut exagérer la distance. La projection groupée est plus distinctive.
age|Âge qui augmente|Planche Ouija|Compare deux réponses à la question sur l’âge sur le même contrat, espacées par du temps passé près de l’entité.|Ne confonds pas son âge et le temps écoulé depuis sa mort. Les deux questions ont des réponses différentes.
door|Manipulation de la sortie|Vue directe ou caméra|Observe la porte d’entrée hors chasse et manifestation. Vérifie que personne ne touche la porte au même moment.|Le verrouillage de chasse et les fermetures provoquées par un événement ne comptent pas.
locked|Pièce confinée après encens|Encens et capteurs|Surveille toutes les sorties de la pièce où l’encens a réellement touché l’entité pendant environ 90 secondes.|Un Goryo ou une faible fréquence de déplacement peut donner le même résultat. Une absence de mouvement est un indice faible.
copy|Signatures incompatibles|Caméra et journal des événements|Note deux capacités distinctives observées à des moments différents. Vérifie les orbes et les vraies preuves possibles du Mimic.|Une vitesse variable ne suffit pas. Le Mimic conserve ses propres preuves même en changeant d’imitation.`
    .split('\n')
    .map((l) => {
      let [id, title, kit, test, trap] = l.split('|');
      return [id, { title, kit, test, trap }];
    }),
);
const roomKinds = [
  ['orb', 'Orbes localisés', 'Même pièce confirmée sous plusieurs angles en vision nocturne.'],
  ['mirror', 'Miroir hanté reconnu', 'Le décor montre clairement cette pièce.'],
  ['cold', 'Froid persistant', 'Plus froide que ses voisines sur plusieurs passages.'],
  ['activity', 'Interactions répétées', 'Plusieurs objets ou portes manipulés ici à des moments distincts.'],
  ['returns', 'Retours réguliers', 'Les capteurs montrent des retours dans la pièce, hors chasse.'],
  ['single', 'Présence ponctuelle', 'Un bruit, un EMF isolé, du sel perturbé ou une manifestation.'],
  ['ouija', 'Réponse de la planche Ouija', 'Indique la position à cet instant.'],
  ['hunt', 'Départ de chasse', 'Premiers pas repérés ici. Ce départ peut être loin de la pièce favorite.'],
];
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
