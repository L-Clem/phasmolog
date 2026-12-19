<script lang="ts">
  import Disclosure from './ui/Disclosure.svelte';
  import Button from './ui/Button.svelte';
  import { translate as tr } from '../i18n/index.ts';
  let { rows, suggestions = false, onedit } = $props();
</script>

{#snippet entries()}
  {#each rows as row}
    {#if row.heading}<h3>{row.heading}</h3>{/if}
    <Button type="button" structured variant="ghost" class="costRow flex w-full items-center justify-between gap-3 text-start"
      data-edit={row.key} onclick={() => onedit(row.key)}>
      <span>{row.title}<small>{row.detail}</small></span>
      <b class={row.state}>{row.effect}</b>
    </Button>
  {/each}
{/snippet}

{#if suggestions}
  <div id="rewardLeads" hidden={!rows}>
    {#if rows?.length}
      <Disclosure open>
        {#snippet heading()}{$tr('controller.ecart_possible_sur_un_seul_reglage')}{rows.length}){/snippet}
        <p>{$tr('controller.chaque_ligne_explique_a_elle_seule')}</p>
        {@render entries()}
      </Disclosure>
    {:else if rows}
      <p>{$tr('controller.aucun_reglage_isole_ne_suffit_dans')}</p>
    {/if}
  </div>
{:else}
  <div id="rewardRows">{@render entries()}</div>
{/if}
