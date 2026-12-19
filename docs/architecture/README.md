# Dossiers d’architecture technique de Phasmolog

Les deux dossiers décrivent le lot 4.8 de la branche `migration`. Les contrôles de finition figurent page 14 du DAT application et page 16 du DAT moteur. La relecture et les conflits sont décrits page 13 du DAT application et page 15 du DAT moteur. Le suivi des états est détaillé page 12 du DAT application et page 14 du DAT moteur. Les cartes et la localisation sont décrites page 11 du DAT application et page 13 du DAT moteur. Les deux pages précédentes de chaque dossier couvrent les joueurs et le journal.

- [Application web](DAT-application.html) couvre la vue, les contrôleurs, le stockage, WebSocket et la livraison.
- [Moteur de règles](DAT-moteur.html) couvre le contrat de données, le graphe, les déductions et leur vérification.

Les pages 8 à 10 du DAT moteur détaillent les preuves, les seuils, les vitesses de base, les corrections et les limites pour les 30 entités. Le nom de chaque entité ouvre sa fiche source.

La page 8 du DAT application décrit le système graphique. Le [référentiel UI](UI.md) détaille les conventions de conception et les contrôles à lancer.

## Générer les PDF

Depuis la racine du dépôt, avec Node.js 24 et Chrome, Edge ou Chromium installé, exécuter la commande suivante.

```sh
node docs/architecture/build.mjs
```

Le script ne nécessite aucun paquet npm. Il utilise un profil temporaire distinct et écrit `output/pdf/DAT-application.pdf` et `output/pdf/DAT-moteur.pdf`. Le dépôt ignore le répertoire `output/`. Si le navigateur est installé ailleurs, définir la variable d’environnement `BROWSER_PATH` avec le chemin de son exécutable.

Pour générer un seul PDF sans Node, ouvrir le fichier HTML dans le navigateur, puis choisir **Imprimer → Enregistrer au format PDF**. Utiliser A4 portrait à 100 %, conserver les arrière-plans et désactiver les en-têtes et pieds de page du navigateur.

## Mettre à jour un dossier

Chaque bloc HTML `section` représente une page. Les deux sources utilisent [print.css](print.css). En cas d’ajout de page, actualiser les liens du sommaire, les numéros de page et la révision indiquée dans les pieds de page. La compilation vérifie que le nombre de pages correspond au nombre de sections. Vérifier également l’aspect des tableaux et des extraits de code après chaque modification.

Pour contrôler les chiffres du moteur, exécuter cette commande à la racine.

```sh
node --input-type=module -e "import { createEngine } from './src/domain/rules/engine.js'; const nodes = createEngine().describe(); console.log(nodes.length, nodes.reduce((n, node) => n + node.dependencies.length, 0))"
```

La révision documentée donne 508 nœuds et 801 dépendances.
