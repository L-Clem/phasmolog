<script>
  import { translate as tr } from '../i18n/index.js';
</script>

<section hidden id="chase">
  <h2>{$tr("App.chasse")}</h2>
  <label>
    {$tr("HuntPanel.declenchement")}<select id="hunt">
      <option value="natural">{$tr("HuntPanel.naturel")}</option><option value="cursed">{$tr("HuntPanel.maudit_inconnu")}</option>
    </select>
  </label>
  <p id="baseline"></p>
  <div class="fields">
    <label>
      {$tr("HuntPanel.vitesse_observee")}<select id="pace">
        <option value="">{$tr("HuntPanel.inconnue")}</option><option value="slow">{$tr("HuntPanel.lente")}</option><option value="normal">
          {$tr("HuntPanel.normale")}
        </option><option value="fast">{$tr("HuntPanel.rapide")}</option><option value="exact">{$tr("HuntPanel.en_m_s")}</option>
      </select>
    </label>
    <label>
      {$tr("HuntPanel.mesure_en_m_s")}<input type="text" inputmode="decimal" id="speed" placeholder="{$tr("HuntPanel.ex_2_50")}" maxlength="6" />
    </label>
    <label>
      {$tr("HuntPanel.phase")}<select id="phase">
        <option value="base">{$tr("HuntPanel.avant_detection")}</option><option value="chase">{$tr("HuntPanel.en_poursuite")}</option><option
          value="any"
        >
          {$tr("HuntPanel.inconnue")}
        </option>
      </select>
    </label>
    <label>
      {$tr("HuntPanel.acceleration_a_vue")}<select id="los">
        <option value="">{$tr("HuntPanel.inconnue")}</option><option value="yes">{$tr("HuntPanel.progressive")}</option><option value="no">
          {$tr("HuntPanel.aucune")}
        </option>
      </select>
    </label>

    <label>
      {$tr("HuntPanel.disjoncteur")}<select id="power">
        <option value="">{$tr("App.inconnu")}</option><option value="on">{$tr("HuntPanel.allume")}</option><option value="off">
          {$tr("HuntPanel.coupe_casse")}
        </option>
      </select>
    </label>
    <label>
      {$tr("HuntPanel.appareils_proches")}<select id="gear">
        <option value="">{$tr("App.inconnu")}</option><option value="on">{$tr("HuntPanel.actifs")}</option><option value="off">
          {$tr("HuntPanel.inactifs")}
        </option>
      </select>
    </label>
    <label>
      {$tr("HuntPanel.interrupteur_de_la_piece_au_depart")}<select id="lit">
        <option value="">{$tr("App.inconnu")}</option><option value="yes">{$tr("HuntPanel.oui")}</option><option value="no">{$tr("HuntPanel.non")}</option>
      </select>
    </label><label>
      {$tr("HuntPanel.voix_dans_la_piece")}<select id="talk">
        <option value="">{$tr("App.inconnu")}</option><option value="yes">{$tr("HuntPanel.oui")}</option><option value="no">{$tr("HuntPanel.non")}</option>
      </select>
    </label><label>
      {$tr("HuntPanel.sprint_dans_la_piece")}<select id="sprinting">
        <option value="">{$tr("App.inconnu")}</option><option value="yes">{$tr("HuntPanel.oui")}</option><option value="no">{$tr("HuntPanel.non")}</option>
      </select>
    </label><label>
      {$tr("HuntPanel.flamme_allumee_proche")}<select id="flame">
        <option value="">{$tr("App.inconnu")}</option><option value="yes">{$tr("HuntPanel.oui")}</option><option value="no">{$tr("HuntPanel.non")}</option>
      </select>
    </label>
  </div>
  <p id="huntHelp">
    {$tr("HuntPanel.la_piece_et_la_sanite_aident")}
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
      </svg><strong>{$tr("HuntPanel.releves_detailles")}</strong><span id="mindPreview"></span><span
        class="foldIcon"
        aria-hidden="true"
      ></span>
    </summary>
    <div id="mind">
      <div class="recordBox">
        <div class="top">
          <h3>{$tr("HuntPanel.nouveau_releve")}</h3>
          <output id="mindAvg">—</output>
        </div>
        <p id="mindWhenHelp">
          {$tr("HuntPanel.choisis_le_moment_ou_tu_as")}
        </p>
        <div class="mindPick">
          <label>
            {$tr("HuntPanel.moment_du_releve")}<select id="mindWhen" aria-describedby="mindWhenHelp mindEffect">
              <option value="now">{$tr("HuntPanel.hors_chasse")}</option><option value="before">
                {$tr("HuntPanel.juste_avant_une_chasse")}
              </option><option value="during">{$tr("HuntPanel.pendant_la_poursuite")}</option>
            </select>
          </label>
          <label id="mindMode">
            {$tr("HuntPanel.joueurs_en_vie")}<select id="mindCount">
              <option value="0">{$tr("HuntPanel.moyenne_de_l_equipe")}</option><option value="1">{$tr("HuntPanel.solo")}</option><option value="2">
                {$tr("HuntPanel.2_joueurs")}
              </option><option value="3">{$tr("HuntPanel.3_joueurs")}</option><option value="4">{$tr("HuntPanel.4_joueurs")}</option>
            </select>
          </label>
        </div>
        <label id="mindTriggerLabel">
          {$tr("HuntPanel.declenchement_de_la_chasse")}<select id="mindTrigger">
            <option value="natural">{$tr("HuntPanel.naturel")}</option><option value="cursed">{$tr("HuntPanel.maudit_ou_inconnu")}</option>
          </select>
        </label>
        <p id="mindEffect"></p>
        <div id="mindControls">
          <div class="mindRow" id="sanRow">
            <label for="sanRange">{$tr("HuntPanel.moyenne")}</label><input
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
                aria-label="{$tr("HuntPanel.moyenne_en_pourcentage")}"
              /> %
            </span>
          </div>
          <div class="mindRow" id="mindP1Row">
            <label for="mindP1Range">{$tr("HuntPanel.joueur_1")}</label><input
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
                aria-label="{$tr("HuntPanel.joueur_1_en_pourcentage")}"
              /> %
            </span>
          </div>
          <div class="mindRow" id="mindP2Row">
            <label for="mindP2Range">{$tr("HuntPanel.joueur_2")}</label><input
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
                aria-label="{$tr("HuntPanel.joueur_2_en_pourcentage")}"
              /> %
            </span>
          </div>
          <div class="mindRow" id="mindP3Row">
            <label for="mindP3Range">{$tr("HuntPanel.joueur_3")}</label><input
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
                aria-label="{$tr("HuntPanel.joueur_3_en_pourcentage")}"
              /> %
            </span>
          </div>
          <div class="mindRow" id="mindP4Row">
            <label for="mindP4Range">{$tr("HuntPanel.joueur_4")}</label><input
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
                aria-label="{$tr("HuntPanel.joueur_4_en_pourcentage")}"
              /> %
            </span>
          </div>
        </div>
        <div id="mindTarget">
          <div class="mindRow" id="targetSanRow">
            <label for="targetSanRange">{$tr("HuntPanel.cible_banshee")}</label><input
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
                aria-label="{$tr("HuntPanel.cible_banshee_en_pourcentage")}"
              /> %
            </span>
          </div>
          <label id="mindChoice">
            {$tr("HuntPanel.cible_de_la_banshee")}<select id="mindWho">
              <option value="0">{$tr("HuntPanel.inconnue")}</option><option value="1">{$tr("HuntPanel.joueur_1")}</option><option value="2">
                {$tr("HuntPanel.joueur_2")}
              </option><option value="3">{$tr("HuntPanel.joueur_3")}</option><option value="4">{$tr("HuntPanel.joueur_4")}</option>
            </select>
          </label>
        </div>

        <p id="mindError"></p>
        <button id="mindAdd" type="button">{$tr("HuntPanel.ajouter_a_l_historique")}</button>
      </div>
      <div class="historyBox">
        <div class="top">
          <h3>{$tr("HuntPanel.releves_de_sante_mentale")}</h3>
          <span id="mindSize"></span>
        </div>
        <p>
          {$tr("HuntPanel.le_depart_vient_du_contrat_chaque")}
        </p>
        <div id="mindChart"></div>
        <div id="mindPoints" aria-label="{$tr("HuntPanel.releves_de_sante_mentale")}"></div>
        <p id="mindFeedback" role="status"></p>
        <div id="mindSelected">
          <strong id="mindActive"></strong>
          <label class="levelFilter" id="mindFilterLabel">
            <input type="checkbox" id="mindFilter" checked />{$tr("HuntPanel.filtrer_les_pistes_selon_cette_chasse")}
          </label>
          <p id="mindHint"></p>
          <details id="mindList">
            <summary id="mindSummary"></summary>
            <p id="mindNames"></p>
          </details>
        </div>
        <button type="button" id="mindClear">{$tr("HuntPanel.effacer_les_releves")}</button>
      </div>
    </div>
  </details>
</section>
