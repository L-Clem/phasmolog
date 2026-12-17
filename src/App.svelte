<script>
  import { translate as tr } from './i18n/index.js';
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
  <a class="skipTo" href="#entryPanel">{$tr("App.aller_a_la_saisie")}</a><a class="skipTo" href="#result">
    {$tr("App.aller_au_diagnostic")}
  </a>
  <div class="mast">
    <Header />
    <Tracker rows={view.rows} />
  </div>
  <div class="rail">
    <details class="contract" id="contractDetails">
      <summary>{$tr("App.contrat")}<span id="contractSummary"></span></summary>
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
            </svg>{$tr("App.profils_personnalises")}
          </button>
        </div>
        <div class="settings">
          <label>
            {$tr("App.difficulte")}<select id="mode">
              <option value="Amateur">{$tr("App.amateur")}</option><option value="Intermédiaire">{$tr("App.intermediaire")}</option><option value="Professionnel" selected>
                {$tr("App.professionnel")}
              </option><option value="Cauchemar">{$tr("App.cauchemar")}</option><option value="Démence">{$tr("App.demence")}</option><option value="Personnalisée">{$tr("App.personnalisee")}</option>
            </select>
          </label><label>
            {$tr("App.preuves_apportees")}<select id="limit">
              <option>3</option><option>2</option><option>1</option><option>0</option>
            </select>
          </label>
        </div>
        <div class="fields">
          <label>
            {$tr("App.sexe_de_l_entite")}<select id="sex">
              <option value="">{$tr("App.inconnu")}</option><option value="f">{$tr("App.feminin")}</option><option value="m">
                {$tr("App.masculin")}
              </option>
            </select>
          </label>
          <label>
            {$tr("App.vitesse_de_l_entite")}<select id="factor">
              <option value="50">50 %</option><option value="75">75 %</option><option value="100" selected>
                100 %
              </option><option value="125">125 %</option><option value="150">150 %</option>
            </select>
          </label>
        </div>
        <label class="moon"><input type="checkbox" id="moon" /> {$tr("App.lune_de_sang_15")}</label>
      </div>
    </details>
  </div>
  <div id="mobileNav" role="navigation" aria-label="{$tr("App.raccourcis")}">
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
      </svg><span>{$tr("App.contrat")}</span>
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
      </svg><span>{$tr("App.indices")}</span>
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
      </svg><span>{$tr("App.suivi")}</span>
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
      </svg><span>{$tr("App.diagnostic")}</span>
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
      </svg><span id="jumpLabel">{$tr("App.fiches")}</span><b id="jumpCount"></b>
    </button>
  </div>
  <div class="grid">
    <div class="frame" id="entryPanel" tabindex="-1" role="region" aria-label="{$tr("App.saisie_des_indices")}">
      <nav aria-label="{$tr("App.observations")}">
        <button aria-pressed="true" data-panel="proof" aria-controls="proof">{$tr("App.preuves")}</button><button
          aria-pressed="false"
          data-panel="chase"
          aria-controls="chase"
        >
          {$tr("App.chasse")}
        </button><button aria-pressed="false" data-panel="traits" aria-controls="traits">
          {$tr("App.comportements")}
        </button>
      </nav>
      <section id="proof">
        <div class="top">
          <h2>{$tr("App.preuves")}</h2>
          <b id="progress"></b>
        </div>
        <p id="proofHelp"></p>
        <button id="clearPaused" hidden>{$tr("App.oublier_les_choix_en_pause")}</button><Evidence
          rows={view.evidence}
          onproof={(k, v) => controller.proof(k, v)}
        /><button id="proofResult" type="button" aria-controls="result">{$tr("App.diagnostic")}</button>
      </section>
      <HuntPanel /><TraitsPanel rows={view.traits} />
    </div>
    <div id="right">
      <section id="result" tabindex="-1" aria-label="{$tr("App.diagnostic")}">
        <h2 id="count" aria-live="polite">{$tr("App.diagnostic")}</h2>
        <div id="manualExclusions" role="group" aria-label="{$tr("App.entites_exclues_manuellement")}" hidden></div>
        <div id="signFilters" hidden></div>
        <button id="matchDiagnostic" type="button" aria-controls="matchTracker" hidden>
          {$tr("App.suivi_de_partie")}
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
          </svg><span>{$tr("App.piece_favorite")}<small id="roomLine">{$tr("App.localiser_la_piece")}</small></span><b
            aria-hidden="true"
          >
            ›
          </b>
        </button><label class="levelFilter">
          <input type="checkbox" id="hideGuide" />{$tr("App.masquer_les_comportements_experts")}
        </label>
        <p id="levelNote" role="status"></p>
        <button id="behaviorMode" aria-pressed="false">{$tr("App.questions_de_comportement")}</button>
        <div id="guide" tabindex="-1" role="group" aria-label="{$tr("App.question_de_diagnostic")}"></div>
        <p id="notice" role="status"></p>
      </section>
      <section id="cards" tabindex="-1" aria-label="{$tr("App.fiches_des_entites_compatibles")}">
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
          </svg>{$tr("App.fiches_des_entites")}
        </h2>
        <div id="list">
          {#each view.cards as ghost (ghost.name)}<GhostCard {ghost} />{/each}
        </div>
      </section>
    </div>
  </div>
  <details>
    <summary>{$tr("App.comment_lire_les_resultats")}</summary>
    <p>
      {$tr("App.le_diagnostic_commence_par_le_sexe")}
    </p>
    <p>
      {$tr("App.un_sexe_masculin_confirme_exclut_la")}
    </p>
    <p>
      {$tr("App.les_vitesses_affichees_integrent_le_reglage")}
    </p>
    <p>
      {$tr("App.chaque_fiche_indique_les_trois_preuves")}
    </p>
    <p>
      {$tr("App.les_orbes_du_mimic_s_ajoutent")}
    </p>
  </details>
  <footer>
    {$tr("App.30_entites_controle_du_12_decembre")} <a
      href="https://www.kineticgames.co.uk/news/phasmophobia-v02100-december-update-patch-notes"
      target="_blank"
      rel="noopener"
    >
      {$tr("App.version_0_21_0_0")}
    </a>
    ·
    <a href="https://davoltamedia.com/en/phasmophobia/ghosts.html" target="_blank" rel="noopener">
      {$tr("App.vitesses_et_preuves_imposees")}
    </a>
    · <a href="https://phasmophobia.fandom.com/wiki/Difficulty" target="_blank" rel="noopener">{$tr("App.contrats")}</a> ·
    <a
      href="https://game.antewise.com/guides/phasmophobia-evidence-cheat-sheet/"
      target="_blank"
      rel="noopener"
    >
      {$tr("App.preuves")}
    </a>
    ·
    <a
      href="https://steamcommunity.com/sharedfiles/filedetails/?id=3635613545"
      target="_blank"
      rel="noopener"
    >
      {$tr("App.comportements")}
    </a>
    · <a href="https://phasmophobia.wattle.wiki/wiki/Ghost_model" target="_blank" rel="noopener">{$tr("App.sexe")}</a>
  </footer>
</main>
<GhostDialog />
<BehaviorDialog /><RoomDialog /><ProfileDialog />
<TeamDialog team={view.team} />
