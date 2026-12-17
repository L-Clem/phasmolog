<script>
  import { translate as tr } from '../i18n/index.js';
</script>

<dialog id="learn" aria-labelledby="learnTitle">
  <div class="whead">
    <div class="top">
      <h2 id="learnTitle" tabindex="-1">{$tr("BehaviorDialog.wiki_des_comportements")}</h2>
      <button id="learnClose" aria-label="{$tr("BehaviorDialog.fermer_le_wiki_des_comportements")}">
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
    <div class="wtools"><button id="learnBack">{$tr("BehaviorDialog.index")}</button></div>
  </div>
  <div id="learnScroll">
    <div id="learnTools">
      <label class="levelFilter">
        <input type="checkbox" id="hideWiki" />{$tr("App.masquer_les_comportements_experts")}
      </label>
      <p>
        {$tr("BehaviorDialog.recherche_un_signe_une_entite_ou")}
      </p>
      <input
        type="search"
        id="learnSearch"
        placeholder="{$tr("BehaviorDialog.ex_cri_sel_emf_cachette")}"
        aria-label="{$tr("BehaviorDialog.recherche_dans_le_wiki_des_comportements")}"
      />
      <div class="twocol">
        <select id="learnCat" aria-label="{$tr("BehaviorDialog.theme")}"></select><select id="learnMode" aria-label="{$tr("BehaviorDialog.filtre_du_wiki")}">
          <option value="">{$tr("BehaviorDialog.toutes_les_fiches")}</option><option value="live">{$tr("BehaviorDialog.pistes_restantes")}</option><option
            value="picked"
          >
            {$tr("BehaviorDialog.observations_cochees")}
          </option>
        </select>
      </div>
      <p id="learnCount" aria-live="polite"></p>
    </div>
    <div id="learnContent"></div>
  </div>
</dialog>
