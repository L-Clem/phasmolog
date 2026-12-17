<dialog id="roomsDialog" aria-labelledby="roomHeading">
  <div class="roomHeader">
    <h2 id="roomHeading">Pièce favorite</h2>
    <button id="roomsClose" aria-label="Fermer la recherche">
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
    <div class="favStatus">
      <label class="levelFilter">
        <input id="favFound" type="checkbox" aria-controls="favOptions" />J’ai trouvé la pièce favorite
      </label>
      <div id="favOptions" hidden>
        <label id="favWhere">Pièce actuelle<select id="favRoom"></select></label>
        <label>
          La pièce favorite a-t-elle changé ?<select id="favChange">
            <option value="unknown">Je ne sais pas</option>
            <option value="stable">Non, elle est restée la même</option>
            <option value="natural" id="favNatural">Oui, changement spontané confirmé</option>
            <option value="unsure">Oui, cause incertaine</option>
            <option value="paw" id="favPaw">Oui, vœu de santé mentale (Patte de singe)</option>
          </select>
        </label>
      </div>
      <p role="status" id="favExplanation"></p>
    </div>
    <div class="roomReport" id="roomReport" tabindex="-1" role="status">
      <small id="roomQuality">RECHERCHE</small>
      <h3 id="roomWinner">Pièce favorite</h3>
      <p id="roomNext"></p>
    </div>
    <div class="roomLayout">
      <div class="roomDirectory">
        <h3>Pièces à comparer</h3>
        <form id="roomForm">
          <label for="roomName">Nom de la pièce ou de la zone</label>
          <div>
            <input
              id="roomName"
              maxlength="48"
              autocomplete="off"
              placeholder="Ex. Cuisine, couloir étage"
              list="roomExamples"
              required
            /><button type="submit">Ajouter</button>
          </div>
          <datalist id="roomExamples">
            <option value="Entrée"></option><option value="Salon"></option><option value="Cuisine"
            ></option><option value="Salle à manger"></option><option value="Couloir"></option><option
              value="Chambre"
            ></option><option value="Salle de bain"></option><option value="Garage"></option><option
              value="Sous-sol"
            ></option><option value="Grenier"></option><option value="Bureau"></option><option
              value="Buanderie"
            ></option><option value="Jardin"></option><option value="Tente"></option>
          </datalist>
        </form>
        <p id="roomFeedback" role="status"></p>
        <div id="roomRanks"></div>
        <p class="roomFine">
          Sélectionne une pièce pour la confirmer ou modifier ses observations. Le classement seul n’écarte
          aucune entité.
        </p>
      </div>
      <div id="roomEditor" hidden>
        <div class="top">
          <h3 id="roomEditing" tabindex="-1">Pièce</h3>
          <button id="roomDelete">Retirer</button>
        </div>
        <button type="button" id="favConfirm" aria-pressed="false">Confirmer comme pièce favorite</button>
        <div id="roomSignals"></div>
        <button id="roomProof" hidden>Confirmer les orbes dans les preuves</button>
        <form id="roomTempForm">
          <label for="roomTemp">Température mesurée en °C</label>
          <div>
            <input
              type="text"
              inputmode="text"
              autocomplete="off"
              id="roomTemp"
              maxlength="7"
              placeholder="Ex. 4,5 ou −2"
              required
            /><button type="submit">Relever</button>
          </div>
        </form>
        <div id="roomTemps"></div>
        <p class="roomFine" id="thermoTip"></p>
        <button id="roomReview" type="button">Voir le diagnostic des pièces ↑</button>
      </div>
      <div id="roomIntro">
        <h3>Premier passage</h3>
        <ol>
          <li>Écoute les portes et les objets déplacés. Repère la zone avec le lecteur EMF.</li>
          <li>Ajoute cette pièce et une pièce voisine. Compare les températures, puis refais le trajet.</li>
          <li id="roomIntroLast"></li>
        </ol>
      </div>
    </div>
    <div id="roomContext"></div>
    <div id="roomPhase">
      <div class="top">
        <h3>Nouvelle vérification</h3>
        <button id="roomAgain">Nouveau passage</button>
      </div>
      <p id="roomMobility"></p>
      <div id="roomPast"></div>
    </div>
    <details class="roomMethod">
      <summary>Comment lire les indices ?</summary>
      <p>
        Un miroir reconnu ou des orbes localisés priment sur les indices indirects. Vérifie le décor et les
        limites entre deux pièces. Des indices directs dans deux zones différentes déclenchent une alerte.
      </p>
      <p>
        Sans indice direct, compare les mesures sur plusieurs passages. Un froid persistant, des interactions
        répétées et des retours réguliers renforcent une piste. Une présence ponctuelle ne suffit pas.
        Certaines zones de passage ne peuvent pas être favorites selon la carte.
      </p>
      <p>
        Un changement spontané confirmé écarte le Goryo. Le vœu de santé mentale de la Patte de singe peut
        forcer le changement. Seul le bouton de confirmation des orbes modifie les preuves. Les observations
        des pièces restent dans cette enquête.
      </p>
      <a href="https://phasmophobia.wattle.wiki/wiki/Ghost_Room" target="_blank" rel="noopener">
        Mécaniques de la pièce favorite
      </a>
    </details>
  </div>
</dialog>
