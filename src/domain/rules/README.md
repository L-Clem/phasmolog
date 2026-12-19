# Moteur d’enquête

Le moteur s’exécute sous Deno 2.9 ou dans le navigateur. Il utilise les modules métier du site et le codec de données de `sync/protocol.ts`. Aucun import Svelte, DOM, WebSocket natif, stockage ou horloge système n’est nécessaire. Le contrôleur passe par `src/ui/investigation.ts` pour calculer le diagnostic, le guide, les actions disponibles, les fiches du wiki, les pièces, le journal et les paramètres de contrat. L’application fournit un traducteur et un séparateur décimal. Un changement de langue reconstruit les libellés sans modifier les choix partagés.

## Essayer et vérifier

Depuis la racine, lancer `deno test -A test/dag.test.ts test/engine.test.ts test/drift.test.ts test/hunts.test.ts test/investigation-view.test.ts`. La suite complète `deno task test` vérifie aussi les traductions et la compilation Vite.

Les résultats de référence des observations sont consignés dans `test/fixtures/observations.ts`. Ils fixent le comportement du profil Professionnel avec une seule observation. Une modification volontaire des règles demande de vérifier les différences et de mettre à jour uniquement les cas concernés, avec leur justification. Les tests ne régénèrent jamais ces valeurs à partir du moteur.

La suite `test/drift.test.ts` vérifie aussi des interactions entre règles, compare le cache à un calcul neuf après chaque action et son annulation, puis simule les six ordres de réception des modifications de trois invités. Elle détecte les écarts avec les références locales. Les mises à jour du jeu et du wiki nécessitent une nouvelle vérification documentaire.

Dans `deno run -` avec le code suivant sur l’entrée standard, ou dans un module à la racine du dépôt, essayer un déplacement spontané.

```js
import { createEngine, newRound } from './src/domain/rules/engine.ts';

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
  journal --> eventLog
  activeHunt --> eventLog
  eventLog --> playerState --> spatialContext --> ghostStates
  ghostStates --> huntConditions
  ghostStates --> timeline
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

Le schéma résume les étapes centrales. Le graphe réel est construit dans `engine.ts`. Les entrées sont regroupées par section de l’état partagé. Un changement du journal peut recalculer tous les critères de chasse. Une mise à jour du chronomètre seul ne recalcule aucun résultat métier.

- `createDag(inputs, definitions)` compile une liste de règles `{ id, deps, compute }`. Les fonctions reçoivent leurs paramètres dans l’ordre des dépendances. Les doublons, références absentes et cycles sont rejetés avant le premier calcul.
- `update(patch)` met à jour le cache en une transaction. Une exception annule le calcul. Une valeur primitive inchangée arrête la propagation. Les objets recalculés sont considérés comme nouveaux.
- `resolve(defaultValue, decisions)` arbitre les décisions booléennes par priorité décroissante. À priorité égale, deux valeurs opposées signalent un conflit et rendent la valeur de repli. Le test A/B/C/D/F/G/M dans `test/dag.test.ts` donne un exemple complet.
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
- `preferences({ hideExpert, scope, skip })` reste local. Le changement de manche vide les questions ignorées. L’horloge reste dans le référentiel de l’hôte. Le décalage, les acquittements, le renvoi des éditions en attente et les connexions restent gérés par `sync/session.ts`.
- Les tests simulent les échanges de données entre instances, sans ouvrir de connexion réseau.

## Rejeu et faits partagés

```js
import { createEngine } from './engine.ts'
const e = createEngine()
e.recordFact(1, 0, { type: 'door' })
e.recordFact(2, 10, { type: 'player', player: 2, status: 'alive', sanity: 60 }, 1)
console.log(e.replayAt(60).ghostStates.current.Obambo)
```

Le suivi des états utilise `replayAt` et la projection locale `ui/entity-states.ts`. Les fiches combinent les états et les joueurs du même instant. En mode historique, la clé de la chasse désigne le profil de départ. Le temps restant de la phase de l’Obambo provient de `traits` et les échéances sont exprimées en secondes de partie. Les projections ne sont jamais envoyées aux pairs.

L’historique de l’interface utilise `compareEvents` en sens inverse sur le journal brut. Il inclut les notes libres. La projection `eventLog` écarte ces notes, insère les fins virtuelles et regroupe les témoignages par signe et occurrence avec dédoublonnage des auteurs. Les filtres de consultation sont locaux.

`recordFact(id, seconde, fait, auteur?)` ajoute une note validée. Un doublon identique est sans effet. Réutiliser un identifiant avec un contenu différent est interdit lors de l’ajout. Corriger ou supprimer via `replace` ou `merge`. Le consommateur transmet les événements bruts. Le DAG reconstruit toutes les projections. L’horloge ne fait évoluer les états entre deux événements que sur requête explicite via `replayAt`. Ce rejeu renvoie les quatre projections temporelles, sans recalcul du diagnostic complet.

| Type de fait | Champs et conventions |
| --- | --- |
| roster, profile | Ordre d’arrivée en jeu `players` (1 à 4 identifiants distincts). Le profil `player, name, location` (unknown, inside, outside, truck) ne change ni les relevés ni les scènes. |
| player | `player, status, sanity?` (alive, dead, disconnected). Une valeur null efface le relevé. La moyenne exige des statuts connus et des mesures simultanées pour tous les vivants. Elle complète une chasse à la même seconde si sa moyenne manque. |
| target | Cible Banshee `player` ou null. Avec `confirmed: false`, la cible reste une hypothèse sans effet sur le diagnostic. Par compatibilité, omettre ce champ vaut confirmation. |
| map | `size` vaut small, medium ou large. La clé facultative `site` doit correspondre à cette taille dans [maps.ts](../maps.ts). Les anciennes entrées sans site restent valides. |
| scene | `complete, players, ghostRoom?, rooms?, target?, device?, power?`. Les libellés de pièces référencées sont conservés dans `rooms`. Dans chaque position, `player` est requis. Les champs room, distance, path, visible, moving et equipment sont facultatifs. Distances en mètres, trajet distinct de la distance directe. La cible de poursuite est propre à la scène. |
| door, age, object | Première ouverture, niveau observé `level` de 0 à 10, identifiant stable `object` de l’objet déplacé. |
| protection, gallu | `item` parmi salt, crucifix, blind. État de référence `state` parmi normal, enraged, weakened. |
| blowout, flameAttempt | Souffle avec `otherFlame?` puis résolution observée du cycle. |
| imitation, manifestation | Nom interne `ghost` et seconde absolue de fin `until` respectivement. |
| witness | Identifiant `occurrence` et clé `sign`. Auteur obligatoire. Les rapports regroupés restent consultables sans ajouter automatiquement une observation cochée. |

La scène est ponctuelle. En cas de scènes concurrentes à la même seconde, aucune n’est choisie pour filtrer. `device` mesure le plus proche appareil actif du même étage (null pour une absence confirmée). Les relevés influencent les profils du [Raiju](https://phasmophobia.wattle.wiki/wiki/Raiju), du [Djinn](https://phasmophobia.wattle.wiki/wiki/Jinn), du [Deogen](https://phasmophobia.wattle.wiki/wiki/Deogen), du Dayan et de l’Ombre. La durée estimée utilise les décès enregistrés après le début et jusqu’à la fin incluse. Une chasse sans fin renseignée est suivie uniquement si elle est active.

## Audit des 30 entités

Les [trois tableaux du DAT](../../../docs/architecture/DAT-moteur.html#p8) relient chaque entité à sa fiche wiki. Les tests de `test/audit.test.ts` fixent les profils de référence indépendamment du catalogue. Les seuils de filtrage conservent une marge de deux points. Les pouvoirs du Démon et de l’Onryo peuvent dépasser leur seuil ordinaire.

Le délai après un crucifix consommé suit celui d’une fin de chasse. Une flamme qui protège de la tentative de l’Onryo compte dans le cycle suivant. L’observation `lit` désigne un allumage spontané, hors poupée vaudou. Les anciennes parties ne précisent pas cette cause. En cas de doute, retirer le signe. La structure des messages reste identique.

## Sources et limites

Révision du 19 décembre 2026 à partir de la [version 0.21.0.0](https://kineticgames.co.uk/news/phasmophobia-v02100-december-update-patch-notes). Les deux mises à jour suivantes ne signalent aucun changement des preuves, vitesses ou seuils de chasse.

- Le [correctif 0.21.0.1 du 9 décembre](https://www.kineticgames.co.uk/news/phasmophobia-hotfix-v0.21.0.1) corrige les points d’événement en multijoueur et des problèmes graphiques sur Xbox et PC. Le carnet ne calcule pas ces points.
- La [version 0.21.1.0 du 17 décembre](https://www.kineticgames.co.uk/news/Phasmophobia%20v0.21.1.0%20-%20Patch%20Notes) corrige la visibilité derrière les cachettes bloquées de Brownstone et retire cinq cachettes involontaires à Edgefield. On peut désormais éteindre l’ampli du garage avant une mesure au micro parabolique. Un joueur mort ne reçoit plus le bonus d’enquête parfaite. Ce bonus est indépendant du multiplicateur estimé par le carnet.

| Domaine | Sources et vérification |
| --- | --- |
| Catalogue | [Preuves](https://phasmophobia.wattle.wiki/wiki/Evidence), [Deildegast](https://phasmophobia.wattle.wiki/wiki/Deildegast), [preuves forcées](https://bloxodes.com/wiki/phasmophobia/ghosts). Le test indépendant reconstruit les ensembles autorisés pour les 30 entités et quatre quotas. Un second test couvre les 8 748 combinaisons ternaires. |
| Exceptions | [Mimic](https://phasmophobia.wattle.wiki/wiki/The_Mimic), [Goryo](https://phasmophobia.wattle.wiki/wiki/Goryo), [Banshee](https://phasmophobia.wattle.wiki/wiki/Banshee), [Dayan](https://phasmophobia.wattle.wiki/wiki/Dayan). Orbes supplémentaires, déplacement spontané, sexe et santé de la cible. |
| Chronologie | [Chasse](https://phasmophobia.wattle.wiki/wiki/Hunt), [chasse maudite](https://phasmophobia.wattle.wiki/wiki/Cursed_hunt), [encens](https://phasmophobia.wattle.wiki/wiki/Guides/Surviving_a_hunt), [Démon](https://phasmophobia.wattle.wiki/wiki/Demon). Le DAG suit les délais par type, y compris les applications répétées. Pour le Mimic il conserve plusieurs hypothèses de durée. Une chasse naturelle impossible signale un conflit. |
| Mesures | [Hantu](https://phasmophobia.wattle.wiki/wiki/Hantu), [Moroï](https://phasmophobia.wattle.wiki/wiki/Moroi), [Obambo](https://phasmophobia.wattle.wiki/wiki/Obambo), [Jumeaux](https://phasmophobia.wattle.wiki/wiki/The_Twins), [météo](https://phasmophobia.wattle.wiki/wiki/Blood_moon). Aux bornes communes des intervalles de température, les deux vitesses restent admises. |
| Site | Comparaison des 81 observations une par une avec le modèle historique. Vérification du classement, des actions sur les preuves, des profils, des pièces et des échanges WebSocket sur des scénarios représentatifs. |

Les faits structurés complètent le journal. Les formulaires dédiés restent à créer. Les machines du [Gallu](https://phasmophobia.wattle.wiki/wiki/Gallu), de l’[Onryo](https://phasmophobia.wattle.wiki/wiki/Onryo) et du [Thayé](https://phasmophobia.wattle.wiki/wiki/Thaye) dépendent des protections, souffles et niveaux rapportés. Les probabilités internes, les interactions physiques et les exceptions non représentées dans le catalogue ou le journal ne sont pas simulées. Les comparaisons au site ne constituent pas une validation indépendante de chacun des comportements en jeu.

## Relecture locale · 4.7

`createHistory(snapshot, at)` dans `review.ts` mémorise les différences successives enregistrées par `record(snapshot, at, actor)`. La copie obtenue avec `freeze(now)` expose les repères et deux lectures. `review(index)` reconstruit le carnet vu par cet onglet. `review(null, seconde)` applique le journal corrigé à la dernière révision connue à cette seconde. La première révision restante sert de référence en cas de rétention partielle. Chaque copie figée réutilise un moteur indépendant. Les changements de position passent par `replace`. Les tests de dérive alternent chronologie et contributions dans les deux sens et comparent les résultats à un moteur neuf. La mesure locale se lance avec `deno run -A test/performance.ts`.

Le protocole fusionne séparément la note, l’activation du filtre et le reste d’un événement existant de même type. Deux mesures concurrentes incompatibles demandent un arbitrage. Le numéro de place optionnel appartient au message WebSocket. Il ne modifie ni le témoignage ni le DAG.
