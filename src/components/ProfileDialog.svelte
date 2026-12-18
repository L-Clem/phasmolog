<script>
  import { translate as tr, language, changeLanguage } from '../i18n/index.js';
  import RewardRows from './RewardRows.svelte';
  import Icon from './ui/Icon.svelte';
  import CloseButton from './ui/CloseButton.svelte';
  import Title from './ui/Title.svelte';
  import SavedProfiles from './SavedProfiles.svelte';
  let { profiles, onaction, screen, onselect, rewardRows, rewardLeads, onedit } = $props();
  const tabs = [
    ['base', 'settings', 'general'],
    ['p0', 'player', 'joueur'],
    ['p1', 'ghost', 'entite'],
    ['p2', 'clipboard', 'lieu'],
    ['saved', 'folder', 'profils'],
  ];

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
      <small><i aria-hidden="true" class="inline-block size-2 rounded-full bg-mint"></i> {$tr("ProfileDialog.carnet_d_enquete")}</small>
      <Title id="profileTitle">{$tr("App.reglages_contrat")}</Title>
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
    <CloseButton id="pClose" label={$tr('ProfileDialog.fermer_reglages')} />
  </div>
  <div class="pTabs" role="group" aria-label="{$tr("ProfileDialog.sections_du_profil")}">
    {#each tabs as [id, icon, key]}
      <button type="button" data-screen={id} aria-controls={id} aria-pressed={screen === id} onclick={() => onselect(id)}>
        <Icon name={icon} />
        <span>
          {#if id === 'saved'}<span class="myPrefix">{$tr('ProfileDialog.mes')}{' '}</span>{/if}
          {$tr('ProfileDialog.' + key)}
        </span>
        {#if id === 'saved'}<span id="savedNumber">{profiles.length}</span>{/if}
      </button>
    {/each}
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
      <RewardRows rows={rewardLeads} suggestions {onedit} />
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
      <RewardRows rows={rewardRows} {onedit} />
    </div>
    <div id="saved" class="pPage" hidden>
      <button id="copyProfile">{$tr("ProfileDialog.creer_une_copie")}</button>
      <p id="storageHelp">
        {$tr("ProfileDialog.le_dernier_profil_utilise_se_recharge")}
      </p>
      <input type="hidden" hidden id="pick" />
      <SavedProfiles {profiles} {onaction} />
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
        {$tr("ProfileDialog.nom_du_profil")}<select id="nickname"></select>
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
