<script lang="ts">
  import Feedback from './ui/Feedback.svelte';
  import { translate as tr } from '../i18n/index.ts';
  import RoomSignals from './RoomSignals.svelte';
  import RoomHistory from './RoomHistory.svelte';
  import DialogHeader from './ui/DialogHeader.svelte';
  import Button from './ui/Button.svelte';
  import RemoveButton from './ui/RemoveButton.svelte';
  let { readings, signals, favorite, rooms, history, canUndo, roomId, onremove, onundo } = $props();
</script>

<dialog id="roomsDialog" aria-labelledby="roomHeading">
  <DialogHeader class="roomHeader" titleId="roomHeading" title={$tr('App.piece_favorite')}
    closeId="roomsClose" closeLabel={$tr('RoomDialog.fermer_la_recherche')} />
  <div class="roomScroll" id="roomScroll">
    <div class="roomReport" id="roomReport" tabindex="-1" role="status">
      <small id="roomQuality">{$tr("RoomDialog.premier_passage")}</small>
      <h3 id="roomWinner">{$tr("App.piece_favorite")}</h3>
      <ol id="roomIntro">
        <li>{$tr("RoomDialog.ecoute_les_portes_et_les_objets")}</li>
        <li>{$tr("RoomDialog.ajoute_cette_piece_et_une_piece")}</li>
        <li id="roomIntroLast"></li>
      </ol>
      <p id="roomNext" hidden></p>
    </div>
    <div class="favStatus">
      <label class="levelFilter">
        <input id="favFound" type="checkbox" aria-controls="favOptions" />{$tr("RoomDialog.j_ai_trouve_la_piece_favorite")}
      </label>
      <div id="favOptions" class="mt-1.5 mb-2.5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] items-end gap-3 [&_label]:min-w-0 [&_label]:text-body [&_select]:w-full [&_select]:min-w-0 [&_select]:text-ellipsis max-[35rem]:[&_select]:text-base" hidden>
        <label id="favWhere">{$tr("RoomDialog.piece_actuelle")}<select id="favRoom" value={favorite.id}>
          <option value={0}>{$tr('rooms.nom_non_precise')}</option>
          {#each favorite.choices as room (room.id)}
            <option value={room.id}>{room.name}</option>
          {/each}
        </select></label>
        <label>
          {$tr("RoomDialog.la_piece_favorite_a_t_elle")}<select id="favChange">
            <option value="unknown">{$tr("RoomDialog.je_ne_sais_pas")}</option>
            <option value="stable">{$tr("RoomDialog.non_elle_est_restee_la_meme")}</option>
            <option value="natural" id="favNatural">{$tr("RoomDialog.oui_changement_spontane_confirme")}</option>
            <option value="unsure">{$tr("RoomDialog.oui_cause_incertaine")}</option>
            <option value="paw" id="favPaw">{$tr("RoomDialog.oui_v_u_de_sante_mentale")}</option>
          </select>
        </label>
      </div>
      <p role="status" id="favExplanation"></p>
    </div>
    <div class="roomLayout">
      <div class="roomDirectory">
        <h3>{$tr("RoomDialog.pieces_a_comparer")}</h3>
        <form id="roomForm">
          <label for="roomName">{$tr("RoomDialog.nom_de_la_piece_ou_de")}</label>
          <div>
            <select id="roomName" required>
              <option value="">{$tr("RoomDialog.nom_de_la_piece_ou_de")}</option>
              <option value="custom">{$tr('space.custom')}</option>
              {#each Array(14) as _, i}
                <option>{$tr("roomExample." + i)}</option>
              {/each}
              {#each Array(30) as _, i}
                <option>Zone {i + 1}</option>
              {/each}
            </select>
            <Button variant="primary" type="submit">{$tr("RoomDialog.ajouter")}</Button>
          </div>
          <label id="customRoomLabel" hidden>{$tr('space.custom')}
            <input id="customRoom" maxlength="60" autocomplete="off" disabled />
          </label>
        </form>
        <Feedback id="roomFeedback" />
        <div id="roomRanks">
          {#each rooms as room (room.id)}
            <Button type="button" structured variant="neutral" data-place={room.id} aria-pressed={room.selected}>
              <strong>{#if room.favorite}<span class="favTag">✓</span>{/if}{room.name}</strong>
              <span>{room.temperature}</span>
              <small>{room.summary}</small>
            </Button>
          {/each}
        </div>
        <p class="roomFine">
          {$tr("RoomDialog.selectionne_une_piece_pour_la_confirmer")}
        </p>
      </div>
      <div id="roomEditor" hidden>
        <div class="top">
          <h3 id="roomEditing" tabindex="-1">{$tr("RoomDialog.piece")}</h3>
          {#key roomId}
            <RemoveButton id="roomDelete" label={$tr('RoomDialog.retirer')}
              confirmation={$tr('rooms.confirmer_le_retrait')} onclick={() => onremove(roomId)}>
              {$tr('RoomDialog.retirer')}
            </RemoveButton>
          {/key}
        </div>
        <Button type="button" variant="confirm" fullWidth class="mt-3 whitespace-normal" id="favConfirm" aria-pressed="false">{$tr("RoomDialog.confirmer_comme_piece_favorite")}</Button>
        <RoomSignals {signals} />
        <Button variant="confirm" class="whitespace-normal" id="roomProof" hidden>{$tr("RoomDialog.confirmer_les_orbes_dans_les_preuves")}</Button>
        <form id="roomTempForm">
          <label for="roomTemp">{$tr("RoomDialog.temperature_mesuree_en_c")}</label>
          <div>
            <input
              type="text"
              inputmode="text"
              autocomplete="off"
              id="roomTemp"
              maxlength="7"
              placeholder="{$tr("RoomDialog.ex_4_5_ou_2")}"
              required
            /><Button variant="primary" type="submit">{$tr("RoomDialog.relever")}</Button>
          </div>
        </form>
        <div id="roomTemps">
          {#each readings as reading, index}
            <RemoveButton dismiss size="sm" data-reading={index}
              label="{$tr('removeTemp')} {index + 1} {$tr('rooms.de')} {reading}">{reading}</RemoveButton>
          {/each}
        </div>
        <p class="roomFine" id="thermoTip"></p>
        <Button variant="link" class="whitespace-normal" id="roomReview" type="button">{$tr("RoomDialog.voir_le_diagnostic_des_pieces")}</Button>
      </div>
    </div>
    <div id="roomContext"></div>
    <div id="roomPhase">
      <div class="top">
        <h3>{$tr("RoomDialog.nouvelle_verification")}</h3>
        <Button icon="plus" id="roomAgain">{$tr("RoomDialog.nouveau_passage")}</Button>
      </div>
      <p id="roomMobility"></p>
      <RoomHistory {history} {canUndo} {onundo} />
    </div>
  </div>
</dialog>
