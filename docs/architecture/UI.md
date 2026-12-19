# Interface de Phasmolog

Le carnet conserve sa bannière illustrée, ses panneaux sombres, ses icônes de preuve et sa navigation mobile. L’utilisateur doit pouvoir distinguer une saisie, une déduction et une alerte en lisant leur libellé, même sans couleurs.

## Choisir un style

Définir les valeurs partagées dans [theme.css](../../src/theme.css). La variante de contraste élevé et le rendu P3 y sont centralisés. Employer les utilitaires Tailwind issus du thème ou les propriétés CSS correspondantes.

| Usage | Référence | Convention |
| --- | --- | --- |
| Fond et panneaux | canvas, surface, raised | Réserver la surface en relief au guide et aux cartes internes |
| Texte | paper, muted, placeholder | Conserver les précisions lisibles en contraste élevé |
| Sélection | chosen, on, soft, aux | Menthe sur fond sombre, texte sombre sur action pleine |
| Attention | amber, gold | Reprise réseau ou point à vérifier, avec libellé |
| Erreur | danger, danger-line, danger-ink | Conflit ou saisie refusée, avec message de correction |
| Focus | focus | Contour visible au clavier, préservé en couleurs forcées |
| Typographie | sans, mono | Titres et texte en sans sérif, temps et codes en chasse fixe |
| Taille | caption, label, detail, body, control, subheading, section, heading | Réserver les petites tailles aux mentions courtes. Conserver 1 rem pour la saisie mobile |
| Espace | inline, stack, inset, panel | 8, 12, 14 et 18 px à taille de texte standard |
| Rayon | tag, control, card, panel, dialog | 5, 8, 11, 14 et 16 px |

Dans [app.css](../../src/app.css), la couche `components` règle la disposition propre aux écrans. [system.css](../../src/styles/system.css) porte les règles transversales. La couche `controls` détaille les boutons. Les utilitaires règlent les écarts locaux. Vérifier les règles historiques de `accessibility.css` avant tout changement de focus.

## Réutiliser les composants de src/components/ui

- **Button** accepte `variant`, `size`, `selected`, `disabled` et `loading`. Employer `primary` pour l’action principale, `confirm` pour valider, `warning` pour attirer l’attention et `danger` pour quitter ou supprimer. Donner un libellé traduit aux actions réduites à une icône. La taille standard fait 44 px.
- **Tag** affiche une preuve ou une indication de difficulté. Une preuve confirmée reçoit une coche. **Counter** annonce le résultat d’un calcul, par exemple le nombre de pistes compatibles.
- **Feedback** conserve une région stable pour le contrôleur. Utiliser `alert` uniquement pour une erreur immédiate. Garder un texte explicite et localisé. Un message vide se replie.
- **Disclosure** conserve le comportement natif de `details`. Le titre est fourni par le fragment `heading`. Garder les attributs `id` et `open` lorsque le contrôleur restaure une fiche. Vérifier Entrée, Espace et le retour du focus.
- **DialogHeader**, **WikiDialog** et **CloseButton** composent les fenêtres. Lier chaque dialogue à son titre par `aria-labelledby`. Préserver la fermeture par Échap et le retour à l’action d’origine.

```svelte
<Disclosure id="huntContext">
  {#snippet heading()}{$tr('HuntPanel.conditions_de_la_chasse')}{/snippet}
  <!-- Champs existants de la chasse -->
</Disclosure>
```

## Adapter la mise en page

À moins de 62 rem, le tableau passe à une colonne. La navigation fixe réserve un dégagement sous le dernier contrôle. À moins de 36 rem, empiler la commande et le sélecteur de pièce ou de code. Sur ordinateur, conserver les colonnes du tableau et les limites de défilement existantes. Vérifier le format paysage avec le clavier de navigation.

Le salon utilise les valeurs `connected`, `reconnecting` et `available` de la session WebSocket. Un point plein, un point ambre et un cercle vide accompagnent les textes localisés. Les modifications de présentation et l’ouverture des volets restent locales. La présence réseau ne change aucun état de joueur dans le moteur.

## Recette reproductible

Après `deno install --frozen`, lancer les tests Deno et le parcours facultatif Chromium. Playwright est une dépendance locale de vérification. Il reste hors du paquet livré.

```sh
deno task test
deno add --dev npm:playwright
deno run -A npm:playwright install chromium
deno task test:ui --screenshots
```

Le parcours [responsive.ts](../../test/responsive.ts) lit la compilation Vite et simule le salon sans joindre Cloudflare. Il vérifie les vues française et anglaise à 320, 390, 768, 844, 992, 1 280 et 1 680 px, les débordements horizontaux, les changements de preuve, la navigation, les fenêtres, les présences, la reprise et le focus clavier. Les captures à 390 et 1 280 px sont enregistrées dans `output/ui/` pour revue visuelle. Elles ne constituent pas une comparaison automatique pixel par pixel.

## Joueurs et salon

- Dans Suivi, garder le numéro J1 à J4 visible même après réorganisation. Le pseudo est facultatif. Présenter le statut en jeu et la présence réseau sur des lignes distinctes. Dater les relevés et la moyenne.
- Utiliser les cartes et contrôles partagés dans `PlayerBar.svelte`. La grille de saisie passe de quatre à deux puis une colonne. Conserver les commandes de réorganisation accessibles au clavier.
- Dans `TeamDialog.svelte`, associer sa propre place à un joueur disponible ou retirer le lien. Attendre la présence renvoyée par le salon avant d’afficher le changement.
- Vérifier les vues `players`, `cards` et `presence` de la recette Playwright avec quatre fiches, des pseudonymes longs et une reconnexion.

## Journal d’événements

- Conserver les raccourcis de chasse et de relevé. Le bouton « Événement ou note » ouvre les champs complémentaires dans le formulaire de Suivi.
- Afficher le texte complet du signe choisi pour un témoignage, y compris si le sélecteur tronque son libellé. Accepter une annotation partagée de 240 caractères au plus.
- Réserver les filtres locaux de type et d’auteur à l’historique. Distinguer les commandes qui modifient le diagnostic et celles qui changent uniquement la vue.
- Contrôler les vues Playwright `event` et `history`, le retour de focus et la correction concurrente en session.

## Localisation

- Dans Suivi, proposer une carte du catalogue ou une taille manuelle. Afficher la portée du Raiju et la limite des interrupteurs pour la taille active.
- Depuis une chasse, reprendre son heure de départ. Afficher les scènes concurrentes pour que les joueurs puissent les départager.
- Distinguer une valeur inconnue, une distance de zéro mètre et l’absence vérifiée d’appareil. Préciser quand tous les joueurs présents ont été recensés.
- Vérifier la vue Playwright `scene`, la bascule en colonne unique sous 24 rem de largeur disponible et la restauration des libellés de pièces.

## Suivi des états

- Le panneau dépliable du suivi utilise `Disclosure` et les boutons communs. Les sept fiches passent sur une colonne quand la largeur disponible diminue.
- Conserver les états inconnus, les hypothèses, les confirmations et les refus explicites dans le texte. Les vitesses correspondent au facteur de base de 100 %.
- Masquer les raccourcis en consultation historique et les désactiver pendant une saisie. Seule la validation d’un formulaire modifie le journal.
- Contrôler la vue Playwright `states` en français et en anglais, la pause du chrono et une correction distante sur une chasse sélectionnée.

## Relecture et collaboration · 4.7

Historique ouvre ReviewDialog. Chronologie associe le curseur à la seconde de jeu et les boutons aux repères du carnet. Contributions sépare les révisions à seconde égale. La consultation réutilise EntityStates en lecture seule. Les listes longues sont repliées sur tous les écrans. Fermer avec Échap restitue le carnet actif.

Le badge d’équipe indique les conflits en attente. TeamDialog propose de conserver la valeur du salon ou de republier explicitement sa propre version. Une édition reçue pendant la saisie dans Tracker déclenche aussi une comparaison si les valeurs ne peuvent pas fusionner.

La recette navigateur vérifie la navigation dans les révisions, le classement, le maintien du point de lecture pendant une contribution distante, la comparaison et la nouvelle tentative. Elle utilise les deux langues et les sept formats de fenêtre.

## Audit et finition · 4.8

Après la recette de base, les outils facultatifs suivants permettent de reproduire le contrôle complet sous Deno 2.9. Ils restent hors du paquet web. Les versions utilisées localement sont Playwright 1.64.1, axe-core 4.14.0 et Miniflare 5.20261104.0-beta.

```sh
deno add --dev npm:playwright@1.64.1 npm:axe-core@4.14.0 npm:miniflare@5.20261104.0-beta
deno run -A npm:playwright install chromium
deno task test:audit
deno run -A test/performance.ts
```

- **Responsive** — Les parcours couvrent les deux langues et les sept formats de fenêtre. La vérification inclut les pages des réglages, les profils enregistrés, le comparateur, le guide, les pièces, les joueurs, les événements, les cartes, les états, la relecture et les conflits. Le mode simple et le mode expert sont vérifiés dans la liste et dans le guide.
- **Accessibilité** — Axe examine le document ou le dialogue actif à 390 et 1 280 px. Le parcours vérifie aussi le clavier, les libellés, les identifiants, la navigation de retour et les débordements. Chaque fiche des deux répertoires est ouverte à 320 et 1 280 px dans chaque langue. Ces contrôles ne certifient pas la conformité WCAG.
- **WebSocket** — Le scénario de [quatre clients](../../test/multiplayer.ts) utilise le Worker et le Durable Object SQLite sur la boucle locale. Il emploie la date de compatibilité du 1er octobre 2026 pour le runtime local. Les fichiers Vite sont servis au navigateur par le banc de test. Aucune ressource Cloudflare distante n’est créée.
- **Performances** — La mesure sur 150 contributions est indépendante du rendu. Comparer les révisions sur la même machine, au repos. Les résultats dépendent du processeur, du ramasse-miettes et de la composition du journal.
