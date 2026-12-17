<script>
  import { translate as tr } from '../i18n/index.js';
</script>

<dialog id="wiki" aria-labelledby="wikiTitle">
  <div class="whead">
    <div class="top">
      <h2 id="wikiTitle" tabindex="-1">{$tr("GhostDialog.wiki_des_entites")}</h2>
      <button id="wikiClose" aria-label="{$tr("GhostDialog.fermer_le_wiki_des_entites")}">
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
    <div class="wtools">
      <button id="wikiBack">{$tr("GhostDialog.retour")}</button><button id="wikiHome">{$tr("GhostDialog.les_30_fiches")}</button>
    </div>
  </div>
  <div id="wikiScroll">
    <div id="wikiIndex">
      <input
        type="search"
        id="wikiQuery"
        aria-label="{$tr("GhostDialog.recherche_dans_le_wiki")}"
        placeholder="{$tr("GhostDialog.nom_preuve_ou_comportement")}"
      />
      <div id="directory"></div>
    </div>
    <div id="wikiBody"></div>
    <footer>
      {$tr("GhostDialog.vitesses_des_fiches_ajustees_au_contrat")} <a
        href="https://steamcommunity.com/sharedfiles/filedetails/?id=3635613545"
        target="_blank"
        rel="noopener"
      >
        {$tr("GhostDialog.guide_des_mecaniques")}
      </a>
      ·
      <a href="https://www.phasmophobia-fr.com/les-entites/" target="_blank" rel="noopener">
        {$tr("GhostDialog.phasmophobia_fr")}
      </a>
    </footer>
  </div>
</dialog>
