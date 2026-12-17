<script>
  import { translate as tr } from '../i18n/index.js';
  import { checks } from '../domain/catalog.js';
  import Difficulty from './Difficulty.svelte';
  let { rows } = $props();
  const groups = [...new Set(checks.map((x) => x.cat))];
</script>

<section hidden id="traits" tabindex="-1">
  <div class="top">
    <h2>{$tr("App.comportements")}</h2>
    <b id="total"></b>
  </div>
  <label class="levelFilter"><input type="checkbox" id="hideList" />{$tr("App.masquer_les_comportements_experts")}</label>
  <p>
    <strong>{$tr("Difficulty.normal")}</strong> {$tr("TraitsPanel.tu_le_vois_ou_l_entends")}<br /><strong>{$tr("Difficulty.expert")}</strong> {$tr("TraitsPanel.il_faut_mesurer_chronometrer_ou_comparer")}
  </p>
  <div class="traitFilters">
    <select id="scope" aria-label="{$tr("TraitsPanel.perimetre_des_tests")}">
      <option value="">{$tr("BehaviorDialog.pistes_restantes")}</option><option value="all">{$tr("TraitsPanel.tous_les_tests")}</option><option
        value="picked"
      >
        {$tr("BehaviorDialog.observations_cochees")}
      </option>
    </select>
    <select id="groupCheck" aria-label="{$tr("TraitsPanel.categorie_de_comportement")}">
      <option value="">{$tr("TraitsPanel.tous_les_themes")}</option>{#each groups as group}<option value={group}>{$tr('category.' + group)}</option>{/each}
    </select>
  </div>
  <input
    type="search"
    id="search"
    placeholder="{$tr("TraitsPanel.ex_aswang_cachette_teleportation")}"
    aria-label="{$tr("TraitsPanel.filtrer_les_comportements")}"
  />
  <p id="obsHint" aria-live="polite"></p>
  <p hidden id="empty">{$tr("TraitsPanel.aucun_comportement_trouve")}</p>
  <div id="obs" class="obs">
    {#each rows as row, i}
      {@const check = checks[i]}
      <div class="traitRow" hidden={!row.show}>
        <label>
          <input type="checkbox" value={i} checked={row.checked} disabled={row.disabled} /><span>
            <Difficulty expert={check.expert} filtering={row.filtering} />{$tr('sign.' + check.id)}<small>
              {row.detail}
            </small>
          </span>
        </label><button data-lesson={check.id} aria-label="{$tr("TraitsPanel.fiche")} {$tr('sign.' + check.id)}">{$tr("TraitsPanel.fiche_2")}</button>
      </div>
    {/each}
  </div>
</section>

<style>
  .traitFilters {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .traitFilters select {
    min-width: 0;
    text-overflow: ellipsis;
  }
</style>
