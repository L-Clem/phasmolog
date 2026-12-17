<dialog id="learn" aria-labelledby="learnTitle">
  <div class="whead">
    <div class="top">
      <h2 id="learnTitle" tabindex="-1">Wiki des comportements</h2>
      <button id="learnClose" aria-label="Fermer le wiki des comportements">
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
    <div class="wtools"><button id="learnBack">← Index</button></div>
  </div>
  <div id="learnScroll">
    <div id="learnTools">
      <label class="levelFilter">
        <input type="checkbox" id="hideWiki" />Masquer les comportements experts
      </label>
      <p>
        Recherche un signe, une entité ou un outil. Chaque fiche explique quoi noter et quoi éviter de
        confondre.
      </p>
      <input
        type="search"
        id="learnSearch"
        placeholder="Ex. cri, sel, EMF, cachette…"
        aria-label="Recherche dans le wiki des comportements"
      />
      <div class="twocol">
        <select id="learnCat" aria-label="Thème"></select><select id="learnMode" aria-label="Filtre du wiki">
          <option value="">Toutes les fiches</option><option value="live">Pistes restantes</option><option
            value="picked"
          >
            Observations cochées
          </option>
        </select>
      </div>
      <p id="learnCount" aria-live="polite"></p>
    </div>
    <div id="learnContent"></div>
  </div>
</dialog>
