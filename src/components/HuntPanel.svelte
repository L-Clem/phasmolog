<section hidden id="chase">
  <h2>Chasse</h2>
  <label>
    Déclenchement<select id="hunt">
      <option value="natural">Naturel</option><option value="cursed">Maudit / inconnu</option>
    </select>
  </label>
  <p id="baseline"></p>
  <div class="fields">
    <label>
      Vitesse observée<select id="pace">
        <option value="">Inconnue</option><option value="slow">Lente</option><option value="normal">
          Normale
        </option><option value="fast">Rapide</option><option value="exact">En m/s</option>
      </select>
    </label>
    <label>
      Mesure en m/s<input type="text" inputmode="decimal" id="speed" placeholder="Ex. 2,50" maxlength="6" />
    </label>
    <label>
      Phase<select id="phase">
        <option value="base">Avant détection</option><option value="chase">En poursuite</option><option
          value="any"
        >
          Inconnue
        </option>
      </select>
    </label>
    <label>
      Accélération à vue<select id="los">
        <option value="">Inconnue</option><option value="yes">Progressive</option><option value="no">
          Aucune
        </option>
      </select>
    </label>

    <label>
      Disjoncteur<select id="power">
        <option value="">Inconnu</option><option value="on">Allumé</option><option value="off">
          Coupé / cassé
        </option>
      </select>
    </label>
    <label>
      Appareils proches<select id="gear">
        <option value="">Inconnu</option><option value="on">Actifs</option><option value="off">
          Inactifs
        </option>
      </select>
    </label>
    <label>
      Interrupteur de la pièce au départ<select id="lit">
        <option value="">Inconnu</option><option value="yes">Oui</option><option value="no">Non</option>
      </select>
    </label><label>
      Voix dans la pièce<select id="talk">
        <option value="">Inconnu</option><option value="yes">Oui</option><option value="no">Non</option>
      </select>
    </label><label>
      Sprint dans la pièce<select id="sprinting">
        <option value="">Inconnu</option><option value="yes">Oui</option><option value="no">Non</option>
      </select>
    </label><label>
      Flamme allumée proche<select id="flame">
        <option value="">Inconnu</option><option value="yes">Oui</option><option value="no">Non</option>
      </select>
    </label>
  </div>
  <p id="huntHelp">
    La pièce et la sanité aident à comprendre pourquoi la chasse a démarré. Le courant et les appareils
    servent aussi à lire la vitesse. Ces réglages ne servent qu’au classement, pas à écarter une entité.
  </p>
  <details id="mindPanel" hidden>
    <summary id="mindJump">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M2 12h5l3-9 4 18 3-9h5" />
      </svg><strong>Relevés détaillés</strong><span id="mindPreview"></span><span
        class="foldIcon"
        aria-hidden="true"
      ></span>
    </summary>
    <div id="mind">
      <div class="recordBox">
        <div class="top">
          <h3>Nouveau relevé</h3>
          <output id="mindAvg">—</output>
        </div>
        <p id="mindWhenHelp">
          Choisis le moment où tu as lu le moniteur, puis ajoute un point pour conserver la mesure.
        </p>
        <div class="mindPick">
          <label>
            Moment du relevé<select id="mindWhen" aria-describedby="mindWhenHelp mindEffect">
              <option value="now">Hors chasse</option><option value="before">
                Juste avant une chasse
              </option><option value="during">Pendant la poursuite</option>
            </select>
          </label>
          <label id="mindMode">
            Joueurs en vie<select id="mindCount">
              <option value="0">Moyenne de l’équipe</option><option value="1">Solo</option><option value="2">
                2 joueurs
              </option><option value="3">3 joueurs</option><option value="4">4 joueurs</option>
            </select>
          </label>
        </div>
        <label id="mindTriggerLabel">
          Déclenchement de la chasse<select id="mindTrigger">
            <option value="natural">Naturel</option><option value="cursed">Maudit ou inconnu</option>
          </select>
        </label>
        <p id="mindEffect"></p>
        <div id="mindControls">
          <div class="mindRow" id="sanRow">
            <label for="sanRange">Moyenne</label><input
              id="sanRange"
              type="range"
              min="0"
              max="100"
              step="1"
              value="50"
            /><span>
              <input
                type="text"
                inputmode="decimal"
                maxlength="5"
                id="san"
                placeholder="—"
                aria-label="Moyenne en pourcentage"
              /> %
            </span>
          </div>
          <div class="mindRow" id="mindP1Row">
            <label for="mindP1Range">Joueur 1</label><input
              id="mindP1Range"
              type="range"
              min="0"
              max="100"
              step="1"
              value="50"
            /><span>
              <input
                type="text"
                inputmode="decimal"
                maxlength="5"
                id="mindP1"
                placeholder="—"
                aria-label="Joueur 1 en pourcentage"
              /> %
            </span>
          </div>
          <div class="mindRow" id="mindP2Row">
            <label for="mindP2Range">Joueur 2</label><input
              id="mindP2Range"
              type="range"
              min="0"
              max="100"
              step="1"
              value="50"
            /><span>
              <input
                type="text"
                inputmode="decimal"
                maxlength="5"
                id="mindP2"
                placeholder="—"
                aria-label="Joueur 2 en pourcentage"
              /> %
            </span>
          </div>
          <div class="mindRow" id="mindP3Row">
            <label for="mindP3Range">Joueur 3</label><input
              id="mindP3Range"
              type="range"
              min="0"
              max="100"
              step="1"
              value="50"
            /><span>
              <input
                type="text"
                inputmode="decimal"
                maxlength="5"
                id="mindP3"
                placeholder="—"
                aria-label="Joueur 3 en pourcentage"
              /> %
            </span>
          </div>
          <div class="mindRow" id="mindP4Row">
            <label for="mindP4Range">Joueur 4</label><input
              id="mindP4Range"
              type="range"
              min="0"
              max="100"
              step="1"
              value="50"
            /><span>
              <input
                type="text"
                inputmode="decimal"
                maxlength="5"
                id="mindP4"
                placeholder="—"
                aria-label="Joueur 4 en pourcentage"
              /> %
            </span>
          </div>
        </div>
        <div id="mindTarget">
          <div class="mindRow" id="targetSanRow">
            <label for="targetSanRange">Cible Banshee</label><input
              id="targetSanRange"
              type="range"
              min="0"
              max="100"
              step="1"
              value="50"
            /><span>
              <input
                type="text"
                inputmode="decimal"
                maxlength="5"
                id="targetSan"
                placeholder="—"
                aria-label="Cible Banshee en pourcentage"
              /> %
            </span>
          </div>
          <label id="mindChoice">
            Cible de la Banshee<select id="mindWho">
              <option value="0">Inconnue</option><option value="1">Joueur 1</option><option value="2">
                Joueur 2
              </option><option value="3">Joueur 3</option><option value="4">Joueur 4</option>
            </select>
          </label>
        </div>

        <p id="mindError"></p>
        <button id="mindAdd" type="button">+ Ajouter à l’historique</button>
      </div>
      <div class="historyBox">
        <div class="top">
          <h3>Relevés de santé mentale</h3>
          <span id="mindSize"></span>
        </div>
        <p>
          Le départ vient du contrat. Chaque point porte son numéro et son heure d’ajout. Sélectionne un point
          pour l’utiliser dans le diagnostic.
        </p>
        <div id="mindChart"></div>
        <div id="mindPoints" aria-label="Relevés de santé mentale"></div>
        <p id="mindFeedback" role="status"></p>
        <div id="mindSelected">
          <strong id="mindActive"></strong>
          <label class="levelFilter" id="mindFilterLabel">
            <input type="checkbox" id="mindFilter" checked />Filtrer les pistes selon cette chasse
          </label>
          <p id="mindHint"></p>
          <details id="mindList">
            <summary id="mindSummary"></summary>
            <p id="mindNames"></p>
          </details>
        </div>
        <button type="button" id="mindClear">Effacer les relevés</button>
      </div>
    </div>
  </details>
</section>
