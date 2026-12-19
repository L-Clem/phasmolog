<script lang="ts">
  import BehaviorFilters from './BehaviorFilters.svelte';
  import ExpertFilter from './ui/ExpertFilter.svelte';
  import Button from './ui/Button.svelte';
  import { translate as tr } from '../i18n/index.ts';
  import { lookup } from '../domain/catalog.ts';
  import ObservationTags from './ObservationTags.svelte';
  let { rows, expertFilter, hidden, onobserve } = $props();
</script>

<section {hidden} id="traits" tabindex="-1" aria-label={$tr("App.comportements")}>
  <ExpertFilter id="hideList" {...expertFilter} />
  <p>
    <strong>{$tr("Difficulty.normal")}</strong> {$tr("TraitsPanel.tu_le_vois_ou_l_entends")}<br /><strong>{$tr("Difficulty.expert")}</strong> {$tr("TraitsPanel.il_faut_mesurer_chronometrer_ou_comparer")}
  </p>
  <BehaviorFilters />
  <input
    type="search"
    id="search"
    placeholder="{$tr("TraitsPanel.ex_aswang_cachette_teleportation")}"
    aria-label="{$tr("TraitsPanel.filtrer_les_comportements")}"
  />
  <p id="obsHint" aria-live="polite"></p>
  <p hidden id="empty">{$tr("TraitsPanel.aucun_comportement_trouve")}</p>
  <div id="obs" class="obs">
    {#each rows as row (row.id)}
      {@const check = lookup.get(row.id)}
      <div class="traitRow" hidden={!row.show}>
        <label>
          <input type="checkbox" value={row.id} onchange={(event) => onobserve(row.id, event.currentTarget.checked)} checked={row.checked} disabled={row.disabled} /><span>
            <ObservationTags expert={check.expert} filtering={row.filtering} />
            <span class="mt-1.5 block">{$tr('sign.' + check.id)}</span>
            <small>
              {row.detail}
            </small>
          </span>
        </label><Button size="sm" variant="link" class="px-1" data-lesson={check.id} aria-label="{$tr("TraitsPanel.fiche")} {$tr('sign.' + check.id)}">{$tr("TraitsPanel.fiche_2")}</Button>
      </div>
    {/each}
  </div>
</section>
