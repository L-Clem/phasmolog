# Moteur d’enquête

Le moteur s’exécute sous Node 24 ou dans le navigateur. Il utilise les modules métier du site et le codec de données de `rtc/protocol.js`. Aucun import Svelte, DOM, WebRTC natif, stockage ou horloge système n’est nécessaire. Le contrôleur passe par `src/ui/investigation.js` pour calculer le diagnostic, le guide, les actions disponibles, les fiches du wiki, les pièces, le journal et les paramètres de contrat. L’application fournit un traducteur et un séparateur décimal. Un changement de langue reconstruit les libellés sans modifier les choix partagés.

## Essayer et vérifier

Depuis la racine, lancer `node --test test/dag.test.js test/engine.test.js test/drift.test.js test/hunts.test.js test/investigation-view.test.js`. La suite complète `npm test` vérifie aussi les traductions et la compilation Vite.

Les résultats de référence des observations sont consignés dans `test/fixtures/observations.js`. Ils fixent le comportement du profil Professionnel avec une seule observation. Une modification volontaire des règles demande de vérifier les différences et de mettre à jour uniquement les cas concernés, avec leur justification. Les tests ne régénèrent jamais ces valeurs à partir du moteur.

La suite `test/drift.test.js` vérifie aussi des interactions entre règles, compare le cache à un calcul neuf après chaque action et son annulation, puis simule les six ordres de réception des modifications de trois invités. Elle détecte les écarts avec les références locales. Les mises à jour du jeu et du wiki nécessitent une nouvelle vérification documentaire.

Dans `node --input-type=module` avec le code suivant sur l’entrée standard, ou dans un module à la racine du dépôt, essayer un déplacement spontané.

```js
import { createEngine, newRound } from './src/domain/rules/engine.js';

const engine = createEngine(newRound('Professionnel'));
const state = engine.snapshot();
state.observations.move = true;
const recalculated = engine.replace(state);
console.log(recalculated);
console.log(engine.read('ghost.Goryo'));
// { possible: false, eliminatedBy: 'roomPool' }
console.log(engine.explain('observation.Goryo.visible').map(n => n.id));
console.table(engine.read('ranking').map(({ name, score }) => ({ name, score })));
```

`describe()` donne les dépendances et les consommateurs en ordre topologique. `explain(id)` ajoute les valeurs des ancêtres et du nœud demandé. Ces traces peuvent contenir le journal des joueurs. Elles restent locales. Les lectures sont des copies. Les clés des messages et les noms internes du catalogue sont stables quelle que soit la langue du client.

## Calcul

```mermaid
flowchart TD
  options --> contract --> settings
  settings --> proofs
  proof --> proofs --> activeProof --> evidencePool
  observations --> context
  activeProof --> context
  evidencePool --> roomPool --> signPool
  observations --> roomPool
  context --> signPool
  signPool --> timeline
  journal --> timeline
  timeline --> candidates
  exclusions --> candidates
  candidates --> ranking --> guide
  candidates --> scopes --> visibility
  local --> visibility
  local --> guide
  signPool --> roomRules --> roomOrder
  rooms --> roomOrder
```

Le schéma résume les étapes centrales. Le graphe réel est construit dans `engine.js`. Les entrées sont regroupées par section de l’état partagé. Un changement du journal peut recalculer tous les critères de chasse. Une mise à jour du chronomètre seul ne recalcule aucun résultat métier.

- `createDag(inputs, definitions)` compile une liste de règles `{ id, deps, compute }`. Les fonctions reçoivent leurs paramètres dans l’ordre des dépendances. Les doublons, références absentes et cycles sont rejetés avant le premier calcul.
- `update(patch)` met à jour le cache en une transaction. Une exception annule le calcul. Une valeur primitive inchangée arrête la propagation. Les objets recalculés sont considérés comme nouveaux.
- `resolve(defaultValue, decisions)` arbitre les décisions booléennes par priorité décroissante. À priorité égale, deux valeurs opposées signalent un conflit et rendent la valeur de repli. Le test A/B/C/D/F/G/M dans `test/dag.test.js` donne un exemple complet.
- `observation.<id>.checked`, `.active`, `.enabled`, `.scope` et `.visible` distinguent la sélection, la participation au calcul, la possibilité de modification, la pertinence et la visibilité. Le filtre expert local prime sur les modes `all` et `picked`. Une observation cochée reste décochable. La recherche textuelle et les catégories de présentation restent dans la vue.
- `evidence.<clé>.selected`, `.paused`, `.visible`, `.confirmable` et `.excludable` décrivent les actions possibles. `progress` distingue les orbes bonus du Mimic. Les clés sont e (EMF 5), u (UV), o (orbes), s (Spirit Box), w (écriture), f (gel), d (DOTS).
- `ghost.<nom>` indique la première étape éliminatoire. `diagnosis` regroupe les incompatibilités. Une contradiction qui viderait toutes les pistes au stade du journal conserve les pistes précédentes et signale `incompatibleJournal`. Le classement, les tolérances de mesure, les poids, le guide, le barème personnalisé et le classement des pièces proviennent du site. Ils constituent des aides au diagnostic.
- `huntConditions` fournit les durées nominales par taille de carte en secondes, hors délai de grâce, et les prolongations séparées. `traits({ age, movedObjects, sinceDoor, temperature, sanity })` accepte des mesures facultatives. L’âge est le nombre de vieillissements, le temps part de la première ouverture de la porte en secondes, la température est en °C et la santé en pourcentage. Les vitesses de base sont en m/s à 100 %. `speedFactor` applique le contrat et la lune de sang.

## Échanges multijoueurs

`createEngine(snapshot, round)` accepte la structure actuelle de `peerSnapshot()`. Les options gardent les valeurs françaises du protocole. Les quatre dictionnaires `proof`, `observations`, `exclusions` et `journal` fusionnent par clé. Les groupes `rooms`, `options` et `clock` fusionnent en bloc.

```js
const baseline = engine.snapshot();
const guest = createEngine(baseline, engine.round);
const next = guest.snapshot();
next.observations.tele = true;
guest.replace(next);
const result = engine.merge(guest.diff(baseline), guest.round);
guest.replace(engine.snapshot(), engine.round);
console.log(result.conflict);
```

- Une modification concurrente incompatible conserve la valeur de l’hôte pour la clé concernée. Les autres modifications valides sont appliquées. Une manche différente est rejetée. Utiliser `replace(snapshot, round)` pour ouvrir une manche plus récente. Une nouvelle session avec une numérotation réinitialisée utilise une nouvelle instance.
- `snapshot()` conserve les intentions reçues, dont les preuves ±1 et les choix suspendus ±2. Le nœud `proofs` tente de rétablir les choix compatibles à chaque recalcul, dans l’ordre du catalogue à priorité égale. La vue doit lire les choix effectifs dans le graphe. Les valeurs dérivées ne sont jamais envoyées.
- `preferences({ hideExpert, scope, skip })` reste local. Le changement de manche vide les questions ignorées. L’horloge reste dans le référentiel de l’hôte. Le décalage, les acquittements, le renvoi des éditions en attente et les connexions restent gérés par `rtc/session.js`.
- Les tests simulent les échanges de données entre instances, sans ouvrir de connexion réseau.

## Sources et limites

Révision documentaire du 18 décembre 2026. La [mise à jour officielle 0.21.0.0](https://kineticgames.co.uk/news/phasmophobia-v02100-december-update-patch-notes) sert de repère de version. Les règles documentées du jeu priment sur les raccourcis du site.

| Domaine | Sources et vérification |
| --- | --- |
| Catalogue | [Preuves](https://phasmophobia.wattle.wiki/wiki/Evidence), [Deildegast](https://phasmophobia.wattle.wiki/wiki/Deildegast), [preuves forcées](https://bloxodes.com/wiki/phasmophobia/ghosts). Le test indépendant reconstruit les ensembles autorisés pour les 30 entités et quatre quotas. Un second test couvre les 8 748 combinaisons ternaires. |
| Exceptions | [Mimic](https://phasmophobia.wattle.wiki/wiki/The_Mimic), [Goryo](https://phasmophobia.wattle.wiki/wiki/Goryo), [Banshee](https://phasmophobia.wattle.wiki/wiki/Banshee), [Dayan](https://phasmophobia.wattle.wiki/wiki/Dayan). Orbes supplémentaires, déplacement spontané, sexe et santé de la cible. |
| Chronologie | [Chasse](https://phasmophobia.wattle.wiki/wiki/Hunt), [chasse maudite](https://phasmophobia.wattle.wiki/wiki/Cursed_hunt), [encens](https://phasmophobia.wattle.wiki/wiki/Guides/Surviving_a_hunt), [Démon](https://phasmophobia.wattle.wiki/wiki/Demon). Le DAG suit les délais par type, y compris les applications répétées. Pour le Mimic il conserve plusieurs hypothèses de durée. Une chasse naturelle impossible signale un conflit. |
| Mesures | [Hantu](https://phasmophobia.wattle.wiki/wiki/Hantu), [Moroï](https://phasmophobia.wattle.wiki/wiki/Moroi), [Obambo](https://phasmophobia.wattle.wiki/wiki/Obambo), [Jumeaux](https://phasmophobia.wattle.wiki/wiki/The_Twins), [météo](https://phasmophobia.wattle.wiki/wiki/Blood_moon). Aux bornes communes des intervalles de température, les deux vitesses restent admises. |
| Site | Comparaison des 81 observations une par une avec le modèle historique. Vérification du classement, des actions sur les preuves, des profils, des pièces et des échanges WebRTC sur des scénarios représentatifs. |

Le journal actuel ne transmet notamment ni le nombre d’objets distincts déplacés, ni le vieillissement, ni l’instant d’ouverture de la porte, ni la taille de carte. Le moteur expose les calculs correspondants séparément. Il ne déduit pas ces données du temps de connexion. Les probabilités internes, les interactions physiques et les exceptions non représentées dans le catalogue ou le journal ne sont pas simulées. Les comparaisons au site ne constituent pas une validation indépendante de chacun des comportements en jeu.
