<dialog id="profiles" aria-labelledby="profileTitle">
  <div class="pTop">
    <div class="profileHeading">
      <small><i></i> CARNET D’ENQUÊTE</small>
      <h2 id="profileTitle">Profils personnalisés</h2>
    </div>
    <button type="button" id="rewardBtn" aria-controls="rewardPage" aria-pressed="false">
      <span id="rewardSmall">Multiplicateur estimé</span><strong aria-live="polite" id="liveReward"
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
    <button id="pClose" aria-label="Fermer les profils">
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
  <div class="pTabs" role="group" aria-label="Sections du profil">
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
      </svg><span>Général</span>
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
      </svg><span>Joueur</span>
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
      </svg><span>Entité</span>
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
      </svg><span>Contrat</span>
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
      </svg><span><span class="myPrefix">Mes </span>profils</span><span id="savedNumber"></span>
    </button>
    <div class="pContext">
      <small>Profil en cours</small><strong id="pCurrent"></strong><span id="pState"></span>
    </div>
  </div>
  <div id="pBody" class="locker">
    <div id="base" class="pPage">
      <h3>Réglages rapides</h3>
      <p>Les changements s’appliquent immédiatement à l’enquête.</p>
      <div class="profileGroup">
        <h4>Paramètres de l’entité</h4>
        <div class="fields">
          <label>Preuves apportées<select id="pLimit"></select></label><label>
            Vitesse de l’entité (%)<select id="pFactor"></select>
          </label>
        </div>
        <label class="moon">
          <input type="checkbox" id="pMoon" /><span>Lune de sang <b>+15 % de vitesse</b></span>
        </label>
      </div>
      <div class="profileGroup">
        <label for="memo" class="noteTitle">Notes du contrat</label><textarea
          id="memo"
          rows="3"
          maxlength="1200"
          placeholder="Carte, matériel, consignes pour l’équipe…"></textarea>
      </div>
      <p class="pNote">
        Le profil garde les réglages et les notes. Les observations restent liées à cette enquête.
      </p>
    </div>
    <div id="custom"></div>
    <div id="rewardPage" class="pPage" hidden>
      <h3 id="rewardHead" tabindex="-1">Multiplicateur de récompense</h3>
      <div class="rewardCompare">
        <div>Calcul du carnet<strong id="rewardTotal"></strong></div>
        <label>
          Valeur en jeu<input
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="Ex. 12,97"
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
        <summary>Comprendre le calcul</summary>
        <p>
          Le carnet part de ×1,00. Les bonus et malus s’additionnent. Avec trois preuves, seule la moitié de
          la part supérieure à ×4 compte. Avec deux preuves, ce seuil passe à ×5. Les facteurs de vitesse et
          de perte de santé s’appliquent ensuite, puis le plafond du temps de préparation. Le gain reste entre
          ×0 et ×15.
        </p>
        <p>
          Repères en difficulté standard · Amateur ×1 · Intermédiaire ×2 · Professionnel ×3 · Cauchemar ×4 ·
          Démence ×6. Apocalypse I, II et III donnent respectivement ×6, ×10 et ×15.
        </p>
        <p>
          Deux profils différents peuvent donner le même total. Par exemple, la prolongation des chasses après
          un décès ne change pas le gain. La lune de sang ne modifie pas le multiplicateur de difficulté du
          lobby.
        </p>
        <p>
          Estimation hors ligne selon le <a
            href="https://phasmophobia.wattle.wiki/wiki/Difficulty/Custom"
            target="_blank"
            rel="noopener noreferrer"
          >
            barème communautaire
          </a>. Les centièmes sont tronqués. L’ordre des pénalités et les arrondis peuvent différer selon la
          version du jeu.
        </p>
      </details>
      <p>Choisis une ligne pour modifier le réglage. Un tiret indique un effet direct nul.</p>
      <div id="rewardRows"></div>
    </div>
    <div id="saved" class="pPage" hidden>
      <div class="top">
        <h3>Profils enregistrés</h3>
        <button id="copyProfile">Créer une copie</button>
      </div>
      <p id="storageHelp">
        Le dernier profil utilisé se recharge à l’ouverture. Changer de profil conserve les observations.
      </p>
      <input type="hidden" hidden id="pick" />
      <div id="savedCards" tabindex="-1"></div>
      <div class="actions">
        <button id="backup">Exporter en JSON</button><button id="restore">Importer un JSON</button><input
          id="upload"
          type="file"
          accept=".json,application/json"
          hidden
        />
      </div>
      <p>L’export inclut tous les profils. L’import ignore les doublons.</p>
    </div>
  </div>
  <div class="pBottom">
    <div role="status" id="status"></div>
    <div class="pSave">
      <label>
        Nom du profil<input id="nickname" type="text" maxlength="60" placeholder="Ex. Solo sans preuves" />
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
        </svg>Enregistrer
      </button><button id="pDone">Retour à l’enquête</button>
    </div>
  </div>
</dialog>
