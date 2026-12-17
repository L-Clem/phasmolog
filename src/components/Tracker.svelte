<script>
  import { matchTime } from '../domain/journal.js';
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
        </svg>Suivi de partie
      </span><time id="matchClock" datetime="PT0S">00:00</time><span id="matchState">Prêt</span><span
        class="matchChevron"
        aria-hidden="true"
      ></span>
    </button>
    <div class="peerToolbar">
      <button id="peerOpen" type="button" aria-haspopup="dialog" aria-controls="peerDialog"
        aria-label="Partie en équipe" title="Partie en équipe">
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
      <button id="matchToggle" type="button" aria-label="Démarrer le chrono" title="Démarrer le chrono">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
          <path class="playIcon" d="M6 4.8a1.5 1.5 0 0 1 2.26-1.3l12 7.2a1.5 1.5 0 0 1 0 2.6l-12 7.2A1.5 1.5 0 0 1 6 19.2Z" />
          <g class="pauseIcon">
            <rect x="5" y="4" width="5" height="16" rx="1.25" />
            <rect x="14" y="4" width="5" height="16" rx="1.25" />
          </g>
        </svg>
      </button>
      <button id="reset" type="button" aria-label="Nouvelle enquête" title="Nouvelle enquête">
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
    </div>
    <div class="matchBody" id="matchBody" hidden>
      <div class="matchLayout">
        <div class="matchEntry">
          <div class="matchClockActions">
            <button id="matchHunt" type="button" aria-describedby="matchHuntLive">Début de chasse</button>
          </div>
          <p id="matchHuntLive" hidden>
            Chasse en cours <time id="matchHuntClock" datetime="PT0S">00:00</time>
          </p>
          <div class="matchQuick" role="group" aria-label="Ajouter au journal">
            <button type="button" data-match-new="sanity">Santé mentale</button>
            <button type="button" data-match-new="sighting">Apparition</button>
            <button type="button" data-match-new="incense">Encens</button>
            <button type="button" data-match-new="note">Note</button>
            <button type="button" data-match-new="hunt">Chasse passée</button>
          </div>
          <form id="matchForm" hidden>
            <h2 id="matchFormTitle" tabindex="-1">Ajouter un événement</h2>
            <div class="matchFields">
              <label for="matchAt">
                Temps écoulé (mm:ss)<input
                  id="matchAt"
                  type="text"
                  required
                  maxlength="12"
                  placeholder="04:25"
                  aria-describedby="matchFormError"
                />
              </label>
              <label for="matchEnd" data-match-for="hunt">
                Fin de chasse (si connue)<input
                  id="matchEnd"
                  type="text"
                  maxlength="12"
                  placeholder="05:02"
                />
              </label>
              <label for="matchTrigger" data-match-for="hunt">
                Déclenchement<select id="matchTrigger">
                  <option value="unknown">Inconnu</option><option value="natural">
                    Naturel confirmé
                  </option><option value="cursed">Maudit</option>
                </select>
              </label>
              <label for="matchPlayer" data-match-for="sanity">
                Joueur<select id="matchPlayer" required>
                  <option id="matchPlayerLegacy" value="team" hidden disabled>
                    Moyenne de l’équipe
                  </option><option value="1" selected>Joueur 1</option><option value="2">
                    Joueur 2
                  </option><option value="3">Joueur 3</option><option value="4">Joueur 4</option>
                </select>
              </label>
              <label for="matchSanity" data-match-for="sanity hunt">
                <span id="matchSanityLabel">Santé mentale moyenne (%)</span><input
                  id="matchSanity"
                  type="number"
                  inputmode="decimal"
                  min="0"
                  max="100"
                  step="any"
                  placeholder="Ex. 54"
                />
              </label>
              <label for="matchSighting" data-match-for="sighting">
                Ce que tu as vu<select id="matchSighting" aria-describedby="matchSightingHelp">
                  <option value="">Ombre ou silhouette</option>
                  <option value="mist">Boule de brume avec souffle</option>
                  <option value="draw">Silhouette DOTS à l’œil nu</option>
                  <option value="Goryo">DOTS visibles seulement à la caméra</option>
                  <option value="shape">Changement de silhouette en chasse</option>
                  <option value="Fantôme">Disparition lors d’une photo validée</option>
                </select>
              </label>
            </div>
            <p id="matchSightingHelp" data-match-for="sighting"></p>
            <p id="matchSanityHelp" data-match-for="sanity">
              Pour filtrer d’après la santé de l’équipe, saisis sa moyenne dans la chasse naturelle
              correspondante.
            </p>
            <label class="matchCheck" data-match-for="incense">
              <input type="checkbox" id="matchIncense" />Encens réussi hors chasse
            </label>
            <label for="matchNote">
              <span id="matchNoteLabel">Note facultative</span><textarea
                id="matchNote"
                rows="2"
                maxlength="240"
                placeholder="Pièce, comportement ou contexte…"></textarea>
            </label>
            <p id="matchFormError" role="alert" hidden></p>
            <div class="matchFormActions">
              <button type="submit" id="matchSave">Enregistrer</button><button type="button" id="matchCancel">
                Annuler
              </button>
            </div>
          </form>
          <p id="matchFeedback" role="status"></p>
        </div>
        <div class="matchJournal">
          <div class="matchJournalHead">
            <h2>Historique</h2>
            <label for="matchCategory" class="matchCategory">
              <span class="matchSrOnly">Type d’événement affiché</span><select id="matchCategory">
                <option value="">Tous les événements</option><option value="hunt">Chasses</option><option
                  value="sanity"
                >
                  Santé mentale
                </option><option value="sighting">Apparitions</option><option value="incense">
                  Encens
                </option><option value="note">Notes</option>
              </select>
            </label>
          </div>
          <div id="matchFilterSummary" hidden>
            <p id="matchFilterStatus"></p>
            <button id="matchSeeResult" type="button" aria-controls="result">Diagnostic</button>
          </div>
          <p id="matchEmpty">
            Démarre le chrono, puis note ta première observation. Tu peux aussi ajouter une chasse passée.
          </p>
          <ol id="matchTimeline" aria-label="Historique du plus récent au plus ancien">
            {#each rows as { event, title, facts, labels } (event.id)}
              <li class="matchItem" data-id={event.id} data-kind={event.kind}>
                <time class="matchStamp" datetime="PT{event.at}S">{matchTime(event.at)}</time>
                <div>
                  <strong>{title}</strong>
                  {#if facts.length}<p>{facts.join(' · ')}</p>{/if}
                  {#if event.note}<p>{event.note}</p>{/if}
                  {#if labels.length}<p>{labels.join(' · ')}</p>{:else if event.enabled}<p>
                      Filtre en pause. Contexte insuffisant.
                    </p>{/if}
                </div>
                <div class="matchRowActions">
                  {#if labels.length || event.enabled}<button
                      type="button"
                      data-match-action="filter"
                      aria-pressed={event.enabled}
                    >
                      {event.enabled ? 'Retirer le filtre' : 'Utiliser pour filtrer'}
                    </button>{/if}
                  {#each ['Modifier', 'Supprimer'] as action, i}
                    <button
                      type="button"
                      data-match-action={i ? 'delete' : 'edit'}
                      aria-label="{action} {title.toLowerCase()} à {matchTime(event.at)}"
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
