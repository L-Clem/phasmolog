<script>
  import { onMount } from 'svelte';
  import { start } from './ui/controller.js';
  import Evidence from './components/Evidence.svelte';
  import GhostCard from './components/GhostCard.svelte';
  import GhostDialog from './components/GhostDialog.svelte';
  import BehaviorDialog from './components/BehaviorDialog.svelte';
  import RoomDialog from './components/RoomDialog.svelte';
  import ProfileDialog from './components/ProfileDialog.svelte';
  import TeamDialog from './components/TeamDialog.svelte';
  import Header from './components/Header.svelte';
  import Tracker from './components/Tracker.svelte';
  import HuntPanel from './components/HuntPanel.svelte';
  import TraitsPanel from './components/TraitsPanel.svelte';

  let view = $state({ evidence: [], cards: [], traits: [], rows: [], team: { members: [], total: 0 } });
  let controller;
  onMount(() => {
    controller = start(view);
    return controller.destroy;
  });
</script>

<main>
  <a class="skipTo" href="#entryPanel">Aller à la saisie</a><a class="skipTo" href="#result">
    Aller au diagnostic
  </a>
  <div class="mast">
    <Header />
    <Tracker rows={view.rows} />
  </div>
  <div class="rail">
    <div class="actionStrip">
      <button id="openWiki" aria-label="Entités · Wiki">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15" />
        </svg>Entités
      </button>
      <button id="learnHeader" aria-label="Comportements · Wiki">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M2 12h5l3-9 4 18 3-9h5" />
        </svg>Comportements
      </button>
      <button id="reset" aria-label="Nouvelle enquête">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M3 11a9 9 0 1 1 2 7M3 4v7h7" />
        </svg><span>Nouvelle<span class="wide"> enquête</span></span>
      </button>
    </div>
    <details class="contract" id="contractDetails" open>
      <summary>Contrat<span id="contractSummary"></span></summary>
      <div class="contractGrid">
        <div class="contractBar">
          <span id="active" aria-live="polite"></span><button
            id="openProfiles"
            aria-haspopup="dialog"
            aria-controls="profiles"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
            >
              <path d="M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10" /><circle cx="8" cy="6" r="2" /><circle
                cx="16"
                cy="12"
                r="2"
              /><circle cx="10" cy="18" r="2" />
            </svg>Profils personnalisés
          </button>
        </div>
        <div class="settings">
          <label>
            Difficulté<select id="mode">
              <option>Amateur</option><option>Intermédiaire</option><option selected>
                Professionnel
              </option><option>Cauchemar</option><option>Démence</option><option>Personnalisée</option>
            </select>
          </label><label>
            Preuves apportées<select id="limit">
              <option>3</option><option>2</option><option>1</option><option>0</option>
            </select>
          </label>
        </div>
        <div class="fields">
          <label>
            Sexe de l’entité<select id="sex">
              <option value="">Inconnu</option><option value="f">Féminin</option><option value="m">
                Masculin
              </option>
            </select>
          </label>
          <label>
            Vitesse de l’entité (%)<select id="factor">
              <option value="50">50 %</option><option value="75">75 %</option><option value="100" selected>
                100 %
              </option><option value="125">125 %</option><option value="150">150 %</option>
            </select>
          </label>
        </div>
        <label class="moon"><input type="checkbox" id="moon" /> Lune de sang (+15 %)</label>
      </div>
    </details>
  </div>
  <div id="mobileNav" role="navigation" aria-label="Raccourcis">
    <button id="toContract" data-target="contractDetails">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10" /><circle cx="8" cy="6" r="2" /><circle
          cx="16"
          cy="12"
          r="2"
        /><circle cx="10" cy="18" r="2" />
      </svg><span>Contrat</span>
    </button><button id="toEntry" data-target="entryPanel">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 12l2 2 4-4M8 17h8"
        />
      </svg><span>Indices</span>
    </button><button id="toMatch" data-target="matchTracker" aria-controls="matchTracker">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M10 2h4M12 2v3M18.5 6l1-1" />
      </svg><span>Suivi</span>
    </button><button id="toGuide" data-target="result">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M15.2 15.2 21 21M8 10.5h5M10.5 8v5" />
      </svg><span>Diagnostic</span>
    </button><button id="jump" data-target="cards">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M8 3h11a2 2 0 0 1 2 2v11M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 12h6M7 16h4"
        />
      </svg><span id="jumpLabel">Fiches</span><b id="jumpCount"></b>
    </button>
  </div>
  <div class="grid">
    <div class="frame" id="entryPanel" tabindex="-1" role="region" aria-label="Saisie des indices">
      <nav aria-label="Observations">
        <button aria-pressed="true" data-panel="proof" aria-controls="proof">Preuves</button><button
          aria-pressed="false"
          data-panel="chase"
          aria-controls="chase"
        >
          Chasse
        </button><button aria-pressed="false" data-panel="traits" aria-controls="traits">
          Comportements
        </button>
      </nav>
      <section id="proof">
        <div class="top">
          <h2>Preuves</h2>
          <b id="progress"></b>
        </div>
        <p id="proofHelp"></p>
        <button id="clearPaused" hidden>Oublier les choix en pause</button><Evidence
          rows={view.evidence}
          onproof={(k, v) => controller.proof(k, v)}
        /><button id="proofResult" type="button" aria-controls="result">Diagnostic</button>
      </section>
      <HuntPanel /><TraitsPanel rows={view.traits} />
    </div>
    <div id="right">
      <section id="result" tabindex="-1" aria-label="Diagnostic">
        <h2 id="count" aria-live="polite">Diagnostic</h2>
        <div id="manualExclusions" role="group" aria-label="Entités exclues manuellement" hidden></div>
        <div id="signFilters" hidden></div>
        <button id="matchDiagnostic" type="button" aria-controls="matchTracker" hidden>
          Suivi de partie
        </button><button id="findRoom" type="button" aria-haspopup="dialog" aria-controls="roomsDialog">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 21h18M5 21V4l11-2v19M16 5h3v16m-7-8v1" />
          </svg><span>Pièce favorite<small id="roomLine">Localiser la pièce</small></span><b
            aria-hidden="true"
          >
            ›
          </b>
        </button><label class="levelFilter">
          <input type="checkbox" id="hideGuide" />Masquer les comportements experts
        </label>
        <p id="levelNote" role="status"></p>
        <button id="behaviorMode" aria-pressed="false">Questions de comportement</button>
        <div id="guide" tabindex="-1" role="group" aria-label="Question de diagnostic"></div>
        <p id="notice" role="status"></p>
      </section>
      <section id="cards" tabindex="-1" aria-label="Fiches des entités compatibles">
        <h2>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 5h7l3 3h8v12H3zM3 11h18" />
          </svg>Fiches des entités
        </h2>
        <div id="list">
          {#each view.cards as ghost (ghost.name)}<GhostCard {ghost} />{/each}
        </div>
      </section>
    </div>
  </div>
  <details>
    <summary>Comment lire les résultats</summary>
    <p>
      Le diagnostic commence par le sexe quand cette information peut écarter une piste. Il propose ensuite
      des questions sur la chasse et les comportements des entités restantes. Renseigne les sept preuves dans
      la rubrique « Preuves ». Les tests associés restent disponibles dans « Comportements ». Passer une
      question conserve toutes les pistes. « Exclure » retire une entité pour cette enquête. Pour la
      réintégrer, touche son nom dans les exclusions manuelles. Les observations cochées dans le wiki et le
      diagnostic sont synchronisées. Deux indices proches ont un poids limité pour ne pas compter deux fois le
      même événement. Un comportement marqué « Filtrant » ne garde que les pistes compatibles. Le Mimic reste
      possible si ses preuves lui permettent de reproduire le signe. Les autres observations ajustent le
      classement. « Non observé » n’élimine rien.
    </p>
    <p>
      Un sexe masculin confirmé exclut la Banshee et le Dayan. Un sexe féminin reste compatible avec toutes
      les entités. Vérifie l’icône du journal. La voix de la Spirit Box et les apparences saisonnières ne
      suffisent pas.
    </p>
    <p>
      Les vitesses affichées intègrent le réglage de la partie et la lune de sang, avant accélération
      progressive. Les barres séparent des vitesses distinctes. La vitesse normale est estimée entre 1,60 et
      1,80 m/s à 100 %. La mesure chiffrée accepte un écart de 0,09 m/s à 100 %. Le classement privilégie les
      comportements caractéristiques, puis la concordance des vitesses et des conditions de chasse. Les seuils
      de santé mentale sont indicatifs. Une chasse maudite désactive cette comparaison.
    </p>
    <p>
      Chaque fiche indique les trois preuves possibles en mode complet. En mode réduit, une preuve exclue peut
      être masquée. Le filtre examine toutes les combinaisons visibles autorisées. Le diagnostic affiche les
      preuves possibles dans la partie. Le wiki conserve les caractéristiques générales. Une observation
      devenue incompatible est ignorée jusqu’au rétablissement des réglages. Une exclusion vise les preuves
      visibles de ce contrat. Les critères de chasse servent au classement, sans exclusion définitive. Les
      seuils sont approximatifs et les mesures de santé du camion peuvent fluctuer. Un pouvoir spécial ou une
      imitation peut produire une chasse atypique. La vitesse de base du Moroï est estimée à partir de la
      santé moyenne au départ, avant toute modification en chasse. Le Goryo impose les DOTS, le Hantu le gel,
      l’Obake les UV, le Moroï et le Deogen la Spirit Box dès qu’une preuve est disponible.
    </p>
    <p>
      Les orbes du Mimic s’ajoutent au quota, même à zéro preuve. Un comportement concordant place une piste
      en tête sans fournir de probabilité. Plusieurs signatures différentes justifient de vérifier le Mimic.
      Les tests proposés supposent les mécaniques habituelles du jeu.
    </p>
  </details>
  <footer>
    30 entités · Contrôle du 12 décembre 2026 · <a
      href="https://www.kineticgames.co.uk/news/phasmophobia-v02100-december-update-patch-notes"
      target="_blank"
      rel="noopener"
    >
      Version 0.21.0.0
    </a>
    ·
    <a href="https://davoltamedia.com/en/phasmophobia/ghosts.html" target="_blank" rel="noopener">
      Vitesses et preuves imposées
    </a>
    · <a href="https://phasmophobia.fandom.com/wiki/Difficulty" target="_blank" rel="noopener">Contrats</a> ·
    <a
      href="https://game.antewise.com/guides/phasmophobia-evidence-cheat-sheet/"
      target="_blank"
      rel="noopener"
    >
      Preuves
    </a>
    ·
    <a
      href="https://steamcommunity.com/sharedfiles/filedetails/?id=3635613545"
      target="_blank"
      rel="noopener"
    >
      Comportements
    </a>
    · <a href="https://phasmophobia.wattle.wiki/wiki/Ghost_model" target="_blank" rel="noopener">Sexe</a>
  </footer>
</main>
<GhostDialog />
<BehaviorDialog /><RoomDialog /><ProfileDialog />
<TeamDialog team={view.team} />
