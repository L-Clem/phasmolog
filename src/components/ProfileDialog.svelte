<script>
  import { translate as tr, language, changeLanguage } from '../i18n/index.js';

  let loading = $state(false);
  let failed = $state(false);
  async function selectLanguage(event) {
    const select = event.currentTarget;
    loading = true;
    failed = false;
    try {
      await changeLanguage(select.value);
    } catch (error) {
      console.error(error);
      select.value = $language;
      failed = true;
    } finally {
      loading = false;
    }
  }
</script>

<dialog id="profiles" aria-labelledby="profileTitle">
  <div class="pTop">
    <div class="profileHeading">
      <small><i></i> {$tr("ProfileDialog.carnet_d_enquete")}</small>
      <h2 id="profileTitle">{$tr("App.reglages_contrat")}</h2>
    </div>
    <button type="button" id="rewardBtn" aria-controls="rewardPage" aria-pressed="false">
      <span id="rewardSmall">{$tr("ProfileDialog.multiplicateur_estime")}</span><strong aria-live="polite" id="liveReward"
      ></strong><svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
    <button id="pClose" aria-label="{$tr("ProfileDialog.fermer_reglages")}">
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
  <div class="pTabs" role="group" aria-label="{$tr("ProfileDialog.sections_du_profil")}">
    <button data-screen="base" aria-controls="base">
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
          d="M3 6h4m4 0h10M3 18h10m4 0h4M3 12h12m4 0h2M11 6a2 2 0 1 0-4 0 2 2 0 1 0 4 0M19 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0M17 18a2 2 0 1 0-4 0 2 2 0 1 0 4 0"
        />
      </svg><span>{$tr("ProfileDialog.general")}</span>
    </button>
    <button data-screen="p0" aria-controls="p0">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2" />
      </svg><span>{$tr("ProfileDialog.joueur")}</span>
    </button>
    <button data-screen="p1" aria-controls="p1">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3-4 3ZM9 9v2m6-2v2" />
      </svg><span>{$tr("ProfileDialog.entite")}</span>
    </button>
    <button data-screen="p2" aria-controls="p2">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M8 4H5v17h14V4h-3M8 3h8v4H8zM9 12h6m-6 4h4" />
      </svg><span>{$tr("ProfileDialog.lieu")}</span>
    </button>
    <button data-screen="saved" aria-controls="saved">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M3 6a1 1 0 0 1 1-1h5l3 3h8a1 1 0 0 1 1 1v10H3zM3 11h18" />
      </svg><span><span class="myPrefix">{$tr("ProfileDialog.mes")}{' '}</span>{$tr("ProfileDialog.profils")}</span><span id="savedNumber"></span>
    </button>
    <div class="pContext">
      <small>{$tr("ProfileDialog.profil_en_cours")}</small><strong id="pCurrent"></strong><span id="pState"></span>
    </div>
  </div>
  <div id="pBody" class="locker">
    <div id="base" class="pPage">
      <div class="profileGroup">
        <div class="fields">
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
        <label class="moon">
          <input type="checkbox" id="moon" /><span>{$tr("ProfileDialog.lune_de_sang")} <b>{$tr("ProfileDialog.15_de_vitesse")}</b></span>
        </label>
      </div>
      <div class="profileGroup">
        <label for="memo" class="noteTitle">{$tr("ProfileDialog.notes_du_contrat")}</label><textarea
          id="memo"
          aria-describedby="profileNote"
          rows="3"
          maxlength="1200"
          placeholder="{$tr("ProfileDialog.carte_materiel_consignes_pour_l_equipe")}"></textarea>
        <p class="pNote" id="profileNote">
          {$tr("ProfileDialog.le_profil_garde_les_reglages_et")}
        </p>
      </div>
      <div class="profileGroup">
        <label for="language" class="noteTitle">{$tr('language')}</label>
        <select id="language" value={$language} disabled={loading} onchange={selectLanguage}>
          <option value="fr" lang="fr">Français</option>
          <option value="en" lang="en">English</option>
        </select>
        {#if failed}<p role="alert">{$tr('loadError')}</p>{/if}
      </div>
    </div>
    <div id="custom"></div>
    <div id="rewardPage" class="pPage" hidden>
      <h3 id="rewardHead" tabindex="-1">{$tr("ProfileDialog.multiplicateur_de_recompense")}</h3>
      <div class="rewardCompare">
        <div>{$tr("ProfileDialog.calcul_du_carnet")}<strong id="rewardTotal"></strong></div>
        <label>
          {$tr("ProfileDialog.valeur_en_jeu")}<input
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="{$tr("ProfileDialog.ex_12_97")}"
            maxlength="10"
            id="lobbyValue"
            aria-describedby="comparisonReward"
          />
        </label>
      </div>
      <p role="status" id="comparisonReward"></p>
      <div id="rewardLeads" hidden></div>
      <p id="rewardExplain"></p>
      <details class="rewardHelp">
        <summary>{$tr("ProfileDialog.comprendre_le_calcul")}</summary>
        <p>
          {$tr("ProfileDialog.le_carnet_part_de_1_00")}
        </p>
        <p>
          {$tr("ProfileDialog.reperes_en_difficulte_standard_amateur_1")}
        </p>
        <p>
          {$tr("ProfileDialog.deux_profils_differents_peuvent_donner_le")}
        </p>
        <p>
          {$tr("ProfileDialog.estimation_hors_ligne_selon_le")} <a
            href="https://phasmophobia.wattle.wiki/wiki/Difficulty/Custom"
            target="_blank"
            rel="noopener noreferrer"
          >
            {$tr("ProfileDialog.bareme_communautaire")}
          </a>{$tr("ProfileDialog.les_centiemes_sont_tronques_l_ordre")}
        </p>
      </details>
      <p>{$tr("ProfileDialog.choisis_une_ligne_pour_modifier_le")}</p>
      <div id="rewardRows"></div>
    </div>
    <div id="saved" class="pPage" hidden>
      <div class="top">
        <h3>{$tr("ProfileDialog.profils_enregistres")}</h3>
        <button id="copyProfile">{$tr("ProfileDialog.creer_une_copie")}</button>
      </div>
      <p id="storageHelp">
        {$tr("ProfileDialog.le_dernier_profil_utilise_se_recharge")}
      </p>
      <input type="hidden" hidden id="pick" />
      <div id="savedCards" tabindex="-1"></div>
      <div class="actions">
        <button id="backup">{$tr("ProfileDialog.exporter_en_json")}</button><button id="restore">{$tr("ProfileDialog.importer_un_json")}</button><input
          id="upload"
          type="file"
          accept=".json,application/json"
          hidden
        />
      </div>
      <p>{$tr("ProfileDialog.l_export_inclut_tous_les_profils")}</p>
    </div>
  </div>
  <div class="pBottom">
    <p class="pNotice">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7v2" />
      </svg>
      {$tr("ProfileDialog.les_changements_s_appliquent_immediatement_a")}
    </p>
    <div role="status" id="status"></div>
    <div class="pSave">
      <label>
        {$tr("ProfileDialog.nom_du_profil")}<input id="nickname" type="text" maxlength="60" placeholder="{$tr("ProfileDialog.ex_solo_sans_preuves")}" />
      </label><button id="save">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M4 3h12l5 5v13H3V3zM8 3v6h8V3M7 21v-8h10v8z" />
        </svg>{$tr("ProfileDialog.enregistrer")}
      </button>
    </div>
  </div>
</dialog>
