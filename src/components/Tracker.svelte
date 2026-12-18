<script>
  import { translate as tr } from '../i18n/index.js';
  import { matchTime } from '../domain/journal.js';
  import HuntPanel from './HuntPanel.svelte';
  let { rows } = $props();
</script>

<div class="sessionBar">
  <div id="matchTracker">
    <button type="button" id="matchJump" aria-expanded="false" aria-controls="matchBody">
      <span class="sessionTitle">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M9 2h6m-3 0v3m6 2 2-2M12 9v4l3 2M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0" />
        </svg>{$tr("App.suivi_de_partie")}
      </span><time id="matchClock" datetime="PT0S">00:00</time><span id="matchState">{$tr("Tracker.pret")}</span><span
        class="matchChevron"
        aria-hidden="true"
      ></span>
    </button>
    <div class="peerToolbar">
      <button id="peerOpen" type="button" aria-haspopup="dialog" aria-controls="peerDialog"
        aria-label="{$tr("TeamDialog.partie_en_equipe")}" title="{$tr("TeamDialog.partie_en_equipe")}">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M15 20v-2a6 5 0 0 0-12 0v2M12.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7m1 3q4 1 4 5"
          />
        </svg>
      </button>
      <span id="peerBadge" role="status"></span>
      <button id="matchToggle" type="button" aria-label="{$tr("Tracker.demarrer_le_chrono")}" title="{$tr("Tracker.demarrer_le_chrono")}">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
          <path class="playIcon" d="M6 4.8a1.5 1.5 0 0 1 2.26-1.3l12 7.2a1.5 1.5 0 0 1 0 2.6l-12 7.2A1.5 1.5 0 0 1 6 19.2Z" />
          <g class="pauseIcon">
            <rect x="5" y="4" width="5" height="16" rx="1.25" />
            <rect x="14" y="4" width="5" height="16" rx="1.25" />
          </g>
        </svg>
      </button>
      <button id="reset" type="button" aria-label="{$tr("Tracker.nouvelle_enquete")}" title="{$tr("Tracker.nouvelle_enquete")}">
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
        </svg>
      </button>
      <button id="openProfiles" type="button" aria-haspopup="dialog" aria-controls="profiles"
        aria-label="{$tr("App.reglages_contrat")}" title="{$tr("App.reglages_contrat")}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10" />
          <circle cx="8" cy="6" r="2" /><circle cx="16" cy="12" r="2" /><circle cx="10" cy="18" r="2" />
        </svg>
      </button>
    </div>
    <div class="matchBody" id="matchBody" hidden>
      <div class="matchLayout">
        <div class="matchEntry">
          <div class="matchClockActions">
            <button id="matchHunt" type="button" aria-describedby="matchHuntLive">{$tr("Tracker.debut_de_chasse")}</button>
          </div>
          <p id="matchHuntLive" hidden>
            {$tr("Tracker.chasse_en_cours")} <time id="matchHuntClock" datetime="PT0S">00:00</time>
          </p>
          <div class="matchQuick" role="group" aria-label="{$tr("Tracker.ajouter_au_journal")}">
            <button type="button" data-match-new="sanity">{$tr("Tracker.sante_mentale")}</button>
            <button type="button" data-match-new="sighting">{$tr("Tracker.apparition")}</button>
            <button type="button" data-match-new="incense">{$tr("Tracker.encens")}</button>
            <button type="button" data-match-new="hunt">{$tr("Tracker.chasse_passee")}</button>
          </div>
          <form id="matchForm" hidden>
            <h2 id="matchFormTitle" tabindex="-1">{$tr("Tracker.ajouter_un_evenement")}</h2>
            <div class="matchFields">
              <label for="matchAt">
                {$tr("Tracker.temps_ecoule_mm_ss")}<input
                  id="matchAt"
                  type="text"
                  required
                  maxlength="12"
                  placeholder="04:25"
                  aria-describedby="matchFormError"
                />
              </label>
              <label for="matchEnd" data-match-for="hunt">
                {$tr("Tracker.fin_de_chasse_si_connue")}<input
                  id="matchEnd"
                  type="text"
                  maxlength="12"
                  placeholder="05:02"
                />
              </label>
              <label for="matchTrigger" data-match-for="hunt">
                {$tr("HuntPanel.declenchement")}<select id="matchTrigger">
                  <option value="unknown">{$tr("App.inconnu")}</option><option value="natural">
                    {$tr("Tracker.naturel_confirme")}
                  </option><option value="cursed">{$tr("Tracker.maudit")}</option>
                </select>
              </label>
              <label for="matchPlayer" data-match-for="sanity">
                {$tr("ProfileDialog.joueur")}<select id="matchPlayer" required>
                  <option id="matchPlayerLegacy" value="team" hidden disabled>
                    {$tr("HuntPanel.moyenne_de_l_equipe")}
                  </option><option value="1" selected>{$tr("HuntPanel.joueur_1")}</option><option value="2">
                    {$tr("HuntPanel.joueur_2")}
                  </option><option value="3">{$tr("HuntPanel.joueur_3")}</option><option value="4">{$tr("HuntPanel.joueur_4")}</option>
                </select>
              </label>
              <label for="matchSanity" data-match-for="sanity hunt">
                <span id="matchSanityLabel">{$tr("Tracker.sante_mentale_moyenne")}</span><input
                  id="matchSanity"
                  type="number"
                  inputmode="decimal"
                  min="0"
                  max="100"
                  step="any"
                  placeholder="{$tr("Tracker.ex_54")}"
                />
              </label>
              <label for="matchSighting" data-match-for="sighting">
                {$tr("Tracker.ce_que_tu_as_vu")}<select id="matchSighting" aria-describedby="matchSightingHelp">
                  <option value="">{$tr("Tracker.ombre_ou_silhouette")}</option>
                  <option value="mist">{$tr("Tracker.boule_de_brume_avec_souffle")}</option>
                  <option value="draw">{$tr("Tracker.silhouette_dots_a_l_il_nu")}</option>
                  <option value="Goryo">{$tr("Tracker.dots_visibles_seulement_a_la_camera")}</option>
                  <option value="shape">{$tr("Tracker.changement_de_silhouette_en_chasse")}</option>
                  <option value="Fantôme">{$tr("Tracker.disparition_lors_d_une_photo_validee")}</option>
                </select>
              </label>
            </div>
            <HuntPanel />
            <p id="matchSightingHelp" data-match-for="sighting"></p>
            <p id="matchSanityHelp" data-match-for="sanity">
              {$tr("Tracker.pour_filtrer_d_apres_la_sante")}
            </p>
            <label class="matchCheck" data-match-for="incense">
              <input type="checkbox" id="matchIncense" />{$tr("Tracker.encens_reussi_hors_chasse")}
            </label>
            <p id="matchFormError" role="alert" hidden></p>
            <div class="matchFormActions">
              <button type="submit" id="matchSave">{$tr("ProfileDialog.enregistrer")}</button><button type="button" id="matchCancel">
                {$tr("Tracker.annuler")}
              </button>
            </div>
          </form>
          <p id="matchFeedback" role="status"></p>
        </div>
        <div class="matchJournal @container">
          <div class="matchJournalHead">
            <h2>{$tr("Tracker.historique")}</h2>
            <label for="matchCategory" class="matchCategory @max-[19rem]:w-full @max-[19rem]:[&_select]:w-full">
              <span class="sr-only">{$tr("Tracker.type_d_evenement_affiche")}</span><select id="matchCategory">
                <option value="">{$tr("Tracker.tous_les_evenements")}</option><option value="hunt">{$tr("Tracker.chasses")}</option><option
                  value="sanity"
                >
                  {$tr("Tracker.sante_mentale")}
                </option><option value="sighting">{$tr("Tracker.apparitions")}</option><option value="incense">
                  {$tr("Tracker.encens")}
                </option>
              </select>
            </label>
          </div>
          <div id="matchFilterSummary" hidden>
            <p id="matchFilterStatus"></p>
            <button id="matchSeeResult" type="button" aria-controls="result">{$tr("App.diagnostic")}</button>
          </div>
          <p id="matchEmpty">
            {$tr("Tracker.demarre_le_chrono_puis_note_ta")}
          </p>
          <p id="huntTrends" hidden></p>
          <ol id="matchTimeline"
            class="relative m-0 mt-2 grid max-h-80 list-none grid-cols-[max-content_minmax(0,1fr)_auto] gap-x-3 overflow-auto p-0 @max-[31rem]:grid-cols-[max-content_minmax(0,1fr)] @max-[31rem]:gap-x-2" aria-label="{$tr("Tracker.historique_du_plus_recent_au_plus")}">
            {#each rows as { event, title, facts, labels } (event.id)}
              <li class="matchItem col-span-full grid grid-cols-subgrid items-baseline gap-y-2 border-t border-line py-3" data-id={event.id} data-kind={event.kind}>
                <time class="matchStamp" datetime="PT{event.at}S">{matchTime(event.at)}</time>
                <div>
                  <strong>{title}</strong>
                  {#if facts.length}<p>{facts.join(' · ')}</p>{/if}
                  {#if labels.length}<p>{labels.join(' · ')}</p>{:else if event.enabled}<p>
                      {$tr("Tracker.filtre_en_pause_contexte_insuffisant")}
                    </p>{/if}
                </div>
                <div class="matchRowActions flex justify-end gap-1.5 self-center @max-[43rem]:grid @max-[43rem]:grid-cols-[auto_auto] @max-[43rem]:justify-stretch @max-[31rem]:col-span-full @max-[31rem]:grid-cols-2">
                  {#if labels.length || event.enabled}<button
                      type="button"
                      class="@max-[43rem]:col-span-full" data-match-action="filter"
                      aria-pressed={event.enabled}
                    >
                      {event.enabled ? $tr("Tracker.retirer_le_filtre") : $tr("Tracker.utiliser_pour_filtrer")}
                    </button>{/if}
                  {#each [$tr("Tracker.modifier"), $tr("Tracker.supprimer")] as action, i}
                    <button
                      type="button"
                      data-match-action={i ? 'delete' : 'edit'}
                      aria-label="{action} {title.toLowerCase()} {$tr("Tracker.a")} {matchTime(event.at)}"
                    >
                      {action}
                    </button>
                  {/each}
                </div>
              </li>
            {/each}
          </ol>
        </div>
      </div>
    </div>
  </div>
</div>
