<script lang="ts">
  import { checks } from '../domain/catalog.ts';
  import { translate as tr } from '../i18n/index.ts';
  let { wiki = false } = $props();
  const categories = [...new Set(checks.map((check) => check.cat))];
</script>

{#snippet category()}
  <select id={wiki ? 'learnCat' : 'groupCheck'}
    aria-label={$tr(wiki ? 'BehaviorDialog.theme' : 'TraitsPanel.categorie_de_comportement')}>
    <option value="">{$tr('TraitsPanel.tous_les_themes')}</option>
    {#each categories as group}
      <option value={group}>{$tr('category.' + group)}</option>
    {/each}
  </select>
{/snippet}

<div class={wiki ? 'twocol' : 'grid grid-cols-2 gap-2 [&>select]:min-w-0 [&>select]:text-ellipsis'}>
  {#if wiki}{@render category()}{/if}
  <select id={wiki ? 'learnMode' : 'scope'}
    aria-label={$tr(wiki ? 'BehaviorDialog.filtre_du_wiki' : 'TraitsPanel.perimetre_des_tests')}>
    {#if wiki}
      <option value="">{$tr('BehaviorDialog.toutes_les_fiches')}</option>
      <option value="live">{$tr('BehaviorDialog.pistes_restantes')}</option>
    {:else}
      <option value="" selected>{$tr('BehaviorDialog.pistes_restantes')}</option>
      <option value="all">{$tr('TraitsPanel.tous_les_tests')}</option>
    {/if}
    <option value="picked">{$tr('BehaviorDialog.observations_cochees')}</option>
  </select>
  {#if !wiki}{@render category()}{/if}
</div>
