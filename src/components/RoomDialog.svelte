<script>
  import { translate as tr } from '../i18n/index.js';
</script>

<dialog id="roomsDialog" aria-labelledby="roomHeading">
  <div class="roomHeader">
    <h2 id="roomHeading">{$tr("App.piece_favorite")}</h2>
    <button id="roomsClose" aria-label="{$tr("RoomDialog.fermer_la_recherche")}">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M6 6l12 12M6 18L18 6" />
      </svg>
    </button>
  </div>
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
        <label id="favWhere">{$tr("RoomDialog.piece_actuelle")}<select id="favRoom"></select></label>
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
              {#each Array(14) as _, i}
                <option>{$tr("roomExample." + i)}</option>
              {/each}
              {#each Array(30) as _, i}
                <option>Zone {i + 1}</option>
              {/each}
            </select>
            <button type="submit">{$tr("RoomDialog.ajouter")}</button>
          </div>
        </form>
        <p id="roomFeedback" role="status"></p>
        <div id="roomRanks"></div>
        <p class="roomFine">
          {$tr("RoomDialog.selectionne_une_piece_pour_la_confirmer")}
        </p>
      </div>
      <div id="roomEditor" hidden>
        <div class="top">
          <h3 id="roomEditing" tabindex="-1">{$tr("RoomDialog.piece")}</h3>
          <button id="roomDelete">{$tr("RoomDialog.retirer")}</button>
        </div>
        <button type="button" id="favConfirm" aria-pressed="false">{$tr("RoomDialog.confirmer_comme_piece_favorite")}</button>
        <div id="roomSignals"></div>
        <button id="roomProof" hidden>{$tr("RoomDialog.confirmer_les_orbes_dans_les_preuves")}</button>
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
            /><button type="submit">{$tr("RoomDialog.relever")}</button>
          </div>
        </form>
        <div id="roomTemps"></div>
        <p class="roomFine" id="thermoTip"></p>
        <button id="roomReview" type="button">{$tr("RoomDialog.voir_le_diagnostic_des_pieces")}</button>
      </div>
    </div>
    <div id="roomContext"></div>
    <div id="roomPhase">
      <div class="top">
        <h3>{$tr("RoomDialog.nouvelle_verification")}</h3>
        <button id="roomAgain">{$tr("RoomDialog.nouveau_passage")}</button>
      </div>
      <p id="roomMobility"></p>
      <div id="roomPast"></div>
    </div>
  </div>
</dialog>
