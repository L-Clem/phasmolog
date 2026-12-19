<script lang="ts">
  import { siteById, mapLimits } from '../domain/maps.ts';
  import EntityStates from './EntityStates.svelte';
  import EventFields from './EventFields.svelte';
  import { differences, eventLabel } from '../ui/review.ts';
  import { types } from '../ui/events.ts';
  import PlayerBar from './PlayerBar.svelte';
  import Feedback from './ui/Feedback.svelte';
  import SessionToolbar from './SessionToolbar.svelte';
  import Button from './ui/Button.svelte';
  import Icon from './ui/Icon.svelte';
  import RemoveButton from './ui/RemoveButton.svelte';
  import Title from './ui/Title.svelte';
  import { translate as tr } from '../i18n/index.ts';
  import { matchTime } from '../domain/journal.ts';
  import HuntPanel from './HuntPanel.svelte';
  let { hiddenSigns, monitor, team, frame, conflict, spatial, rooms, entry, players, onsaveplayers, rows, clock, locked, expanded = $bindable(), newEvent, onselect,
    onteam, ontoggle, onsettings, onreset, onreview } = $props();
</script>

<div class="sessionBar">
  <div id="matchTracker">
    <Button type="button" structured variant="ghost" id="matchJump" aria-expanded={expanded} aria-controls="matchBody" onclick={() => expanded = !expanded}>
      <span class="sessionTitle">
        <Icon name="clock" />{$tr("App.suivi_de_partie")}
      </span><time id="matchClock" datetime="PT0S">00:00</time><span id="matchState">{$tr("Tracker.pret")}</span><span
        class="matchChevron"
        aria-hidden="true"
      ></span>
    </Button>
    <SessionToolbar {clock} {locked} {onteam} {ontoggle} {onsettings} {onreset} />
    <PlayerBar {monitor} {players} {team} {expanded} onsave={onsaveplayers} />
    <div class="matchBody" id="matchBody" hidden={!expanded}>
      <h2 class="sr-only">{$tr('App.suivi_de_partie')}</h2>
      <EntityStates {frame} {onselect} editing={!!entry} />
      <div class="matchLayout">
        <div class="matchEntry">
          <div class="matchClockActions">
            <Button variant="warning" id="matchHunt" type="button" aria-describedby="matchHuntLive">{$tr("Tracker.debut_de_chasse")}</Button>
          </div>
          <p id="matchHuntLive" hidden>
            {$tr("Tracker.chasse_en_cours")} <time id="matchHuntClock" datetime="PT0S">00:00</time>
          </p>
          <div class="matchQuick" role="group" aria-label="{$tr("Tracker.ajouter_au_journal")}">
            {#each [['sanity', 'sante_mentale'], ['sighting', 'apparition'], ['incense', 'encens'], ['hunt', 'chasse_passee']] as [kind, key]}
              <Button hidden={!monitor && kind === 'sanity'} data-match-new={kind} variant="neutral" class="px-2 whitespace-normal"
                aria-pressed={newEvent === kind} onclick={(event) => onselect(kind, event.currentTarget)}>
                {$tr('Tracker.' + key)}
              </Button>
            {/each}
            <Button icon="plus" class="col-span-full whitespace-normal" data-match-new="note"
              aria-pressed={newEvent === 'note'} onclick={event => onselect('note',event.currentTarget)}>
              {$tr('events.add')}
            </Button>
          </div>
          <div class="sceneTools">
            <Button class="whitespace-normal" data-match-new="map" aria-pressed={newEvent === 'map'}
              onclick={e => onselect('map',e.currentTarget)}>
              {siteById(spatial.site)?.name || $tr('events.site')}
              {#if spatial.size} · {$tr('events.'+spatial.size)}{/if}
            </Button>
            <Button class="whitespace-normal" icon="plus" data-match-new="scene" aria-pressed={newEvent === 'scene'}
              onclick={e => onselect('scene',e.currentTarget)}>{$tr('events.scene')}</Button>
          </div>
          {#if spatial.size}
            <p class="sceneSummary" id="mapLimits">
              {$tr('space.lights')} {mapLimits[spatial.size].lights} · {$tr('space.range')} {mapLimits[spatial.size].raiju} m
            </p>
          {/if}
          {#if spatial.last}
            <p class="sceneSummary">
              {$tr('space.last')} · {matchTime(spatial.last.at)}
              {#if spatial.ambiguous}
                <strong class="text-amber">{$tr('space.ambiguous')}</strong>
              {:else}
                {#if spatial.last.min != null}
                  · {$tr('space.nearest')} {spatial.last.nearest.map(id => $tr('players.short')+id).join(', ')} · {spatial.last.min} m
                {/if}
                {#if spatial.last.occupied != null}
                  · {$tr(spatial.last.occupied ? 'space.occupied' : 'space.empty')}
                {/if}
                {#if spatial.last.deviceNear != null}
                  · {$tr(spatial.last.deviceNear ? 'space.near' : 'space.far')}
                {/if}
              {/if}
            </p>
          {/if}
          <form id="matchForm" hidden>
            <Title id="matchFormTitle" tabindex="-1">{$tr("Tracker.ajouter_un_evenement")}</Title>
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
                  <option value="team">{$tr("HuntPanel.moyenne_de_l_equipe")}</option>
                  {#each [1,2,3,4] as id}
                    <option value={String(id)} selected={id === 1}>{$tr("ProfileDialog.joueur")} {id} {players.members[id]?.name || ''}</option>
                  {/each}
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
            {#if entry}
              {#key entry}<EventFields {hiddenSigns} {entry} {players} {rooms} />{/key}
            {/if}
            <Feedback id="matchFormError" alert hidden />
            {#if conflict}
              <div class="reviewConflict">
                <p>{$tr('review.shared')} · {eventLabel(conflict.shared,$tr)}</p>
                {#each differences(conflict.shared,conflict.mine,$tr) as line}<p>{line}</p>{/each}
              </div>
            {/if}
            <div class="matchFormActions">
              <Button variant="confirm" icon="check" type="submit" id="matchSave">{$tr("ProfileDialog.enregistrer")}</Button>
              {#if conflict}
                <Button type="submit" id="matchOverride" variant="warning" class="whitespace-normal">{$tr('review.retry')}</Button>
              {/if}
              <Button variant="ghost" id="matchCancel">
                {$tr("Tracker.annuler")}
              </Button>
            </div>
          </form>
          <Feedback id="matchFeedback" />
        </div>
        <div class="matchJournal @container">
          <div class="matchJournalHead">
            <div class="flex flex-wrap items-center gap-2">
              <Title>{$tr("Tracker.historique")}</Title>
              <Button id="reviewOpen" variant="link" size="sm" icon="clock" aria-haspopup="dialog"
                onclick={onreview}>{$tr('review.title')}</Button>
            </div>
            <label for="matchCategory" class="matchCategory @max-[19rem]:w-full @max-[19rem]:[&_select]:w-full">
              <span class="sr-only">{$tr("Tracker.type_d_evenement_affiche")}</span><select id="matchCategory">
                <option value="">{$tr("Tracker.tous_les_evenements")}</option><option value="hunt">{$tr("Tracker.chasses")}</option><option
                  value="sanity" hidden={!monitor} disabled={!monitor}
                >
                  {$tr("Tracker.sante_mentale")}
                </option><option value="sighting">{$tr("Tracker.apparitions")}</option><option value="incense">
                  {$tr("Tracker.encens")}
                </option>
                {#each [...types,'team'] as key}
                  <option value={key}>{$tr('events.'+key)}</option>
                {/each}
              </select>
            </label>
            <label class="matchCategory">
              <span class="sr-only">{$tr('events.author')}</span>
              <select id="matchAuthor">
                <option value="">{$tr('events.all')}</option>
                <option value="0">{$tr('events.anonymous')}</option>
                {#each [1,2,3,4] as id}
                  <option value={id}>{$tr('players.short')}{id} {players.members[id]?.name || ''}</option>
                {/each}
              </select>
            </label>
          </div>
          <div id="matchFilterSummary" hidden>
            <p id="matchFilterStatus"></p>
            <Button variant="link" class="whitespace-normal" id="matchSeeResult" type="button" aria-controls="result">{$tr("App.diagnostic")}</Button>
          </div>
          <p id="matchEmpty">
            {$tr("Tracker.demarre_le_chrono_puis_note_ta")}
          </p>
          <p id="huntTrends" hidden></p>
          <ol id="matchTimeline"
            class="relative m-0 mt-2 grid max-h-80 list-none grid-cols-[max-content_minmax(0,1fr)_auto] gap-x-3 overflow-auto p-0 @max-[31rem]:grid-cols-[max-content_minmax(0,1fr)] @max-[31rem]:gap-x-2" aria-label="{$tr("Tracker.historique_du_plus_recent_au_plus")}">
            {#each rows as { event, title, facts, labels } (event.id)}
              <li class="matchItem col-span-full grid grid-cols-subgrid items-baseline gap-y-2 border-t border-line py-3" data-id={event.id} data-kind={event.kind} data-fact={event.fact?.type}>
                <time class="matchStamp" datetime="PT{event.at}S">{matchTime(event.at)}</time>
                <div>
                  <strong>{title}</strong>
                  {#if event.author}<span class="text-aux text-detail"> · {$tr('events.author')} {$tr('players.short')}{event.author}</span>{/if}
                  {#if event.kind === 'hunt'}
                    <Button variant="link" size="sm" data-match-action="scene" class="whitespace-normal">{$tr('space.atHunt')}</Button>
                  {/if}
                  {#if event.note}<p class="whitespace-pre-wrap">{event.note}</p>{/if}
                  {#if facts.length}<p>{facts.join(' · ')}</p>{/if}
                  {#if labels.length}<p>{labels.join(' · ')}</p>{:else if event.enabled}<p>
                      {$tr("Tracker.filtre_en_pause_contexte_insuffisant")}
                    </p>{/if}
                </div>
                <div class="matchRowActions flex @max-[18rem]:justify-items-center justify-end gap-1.5 self-center @max-[43rem]:grid @max-[43rem]:grid-cols-[auto_auto] @max-[43rem]:justify-stretch @max-[31rem]:col-span-full @max-[31rem]:grid-cols-2">
                  {#if labels.length || event.enabled}<Button variant="neutral"
                      class="px-2 @max-[43rem]:col-span-full whitespace-normal" data-match-action="filter"
                      aria-pressed={event.enabled}
                    >
                      {event.enabled ? $tr("Tracker.retirer_le_filtre") : $tr("Tracker.utiliser_pour_filtrer")}
                    </Button>{/if}
                  <Button icon="edit" adaptive data-match-action="edit"
                    aria-label="{$tr('Tracker.modifier')} {title.toLowerCase()} {$tr('Tracker.a')} {matchTime(event.at)}">
                    {$tr('Tracker.modifier')}
                  </Button>
                  <RemoveButton adaptive data-match-action="delete"
                    label="{$tr('Tracker.supprimer')} {title.toLowerCase()} {$tr('Tracker.a')} {matchTime(event.at)}" />
                </div>
              </li>
            {/each}
          </ol>
        </div>
      </div>
    </div>
  </div>
</div>
