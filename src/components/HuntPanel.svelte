<script lang="ts">
  import Disclosure from './ui/Disclosure.svelte';
  import { translate as tr } from '../i18n/index.ts';
</script>

<div data-match-for="hunt" id="huntDetails">
  <p id="baseline"></p>
  <div class="matchFields">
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
  </div>
  <Disclosure id="huntContext">
    {#snippet heading()}{$tr("HuntPanel.conditions_de_la_chasse")}{/snippet}
    <div class="matchFields">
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
      <label>{$tr("HuntPanel.temperature_sur_le_trajet")}
        <input id="huntTemp" type="number" step="any" min="-99" max="99" placeholder="{$tr("HuntPanel.facultatif")}" />
      </label>
      <label>{$tr("HuntPanel.sante_pendant_la_poursuite")}
        <input id="huntDuring" type="number" step="any" min="0" max="100" />
      </label>
    </div>
  </Disclosure>
  <Disclosure id="huntPlayers">
    {#snippet heading()}{$tr("HuntPanel.sante_par_joueur_et_cible")}{/snippet}
    <div class="matchFields">
      <label>{$tr("HuntPanel.joueurs_en_vie")}<select id="huntCount">
        <option value="0">{$tr("HuntPanel.moyenne_seule")}</option>
        <option value="1">{$tr("HuntPanel.joueur_1")}</option>
        <option value="2">{$tr("HuntPanel.joueur_2")}</option>
        <option value="3">{$tr("HuntPanel.joueur_3")}</option>
        <option value="4">{$tr("HuntPanel.joueur_4")}</option>
      </select></label>
      <label>{$tr("HuntPanel.cible_de_la_banshee_pct")}
        <input id="huntTarget" type="number" min="0" max="100" step="any" placeholder="{$tr("HuntPanel.si_connue")}" />
      </label>
      <label>{$tr("HuntPanel.joueur_1_pct")}<input type="number" min="0" max="100" step="any" id="huntPlayer1" /></label>
      <label>{$tr("HuntPanel.joueur_2_pct")}<input type="number" min="0" max="100" step="any" id="huntPlayer2" /></label>
      <label>{$tr("HuntPanel.joueur_3_pct")}<input type="number" min="0" max="100" step="any" id="huntPlayer3" /></label>
      <label>{$tr("HuntPanel.joueur_4_pct")}<input type="number" min="0" max="100" step="any" id="huntPlayer4" /></label>
    </div>
  </Disclosure>
  <label class="matchCheck">
    <input id="huntEnabled" type="checkbox" checked />{$tr("HuntPanel.utiliser_cette_chasse_dans_le_diagnostic")}
  </label>
  <p>{$tr("HuntPanel.deux_vitesses_precises")}</p>
</div>
