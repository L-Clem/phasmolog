<script lang="ts">
  import Disclosure from './ui/Disclosure.svelte';
  import { untrack } from 'svelte';
  import { translate as tr } from '../i18n/index.ts';
  import Button from './ui/Button.svelte';
  let { page, compare } = $props();
  let selected = $state(untrack(() => page.history?.other || page.selected));
  const comparison = $derived(compare(page.name, selected));
</script>

<Disclosure id="wikiCompare" open={page.history?.compare}>
  {#snippet heading()}{$tr('wiki.comparer')}{/snippet}
  <select id="versus" aria-label={$tr('compareGhost')} bind:value={selected}>
    {#each page.options as option}
      <option value={option.name}>{option.label}</option>
    {/each}
  </select>
  <div id="comparison">
    <div class="twocol">
      {#each comparison.entities as entity}
        <div><strong>{entity.name}</strong><p>{entity.title}</p></div>
      {/each}
    </div>
    {#each comparison.rows as [label, ...values]}
      <div class="wlabel">{label}</div>
      <div class="twocol">
        {#each values as value, index}
          <div><span class="compareName">{comparison.entities[index].name}</span>{value}</div>
        {/each}
      </div>
    {/each}
    <p>{$tr('wiki.les_preuves_exclusives_distinguent_ces_deux')}</p>
    <Button variant="link" class="whitespace-normal" data-entity={selected}>{$tr('wiki.ouvrir_la_fiche')} {$tr('ghost.' + selected)}</Button>
  </div>
</Disclosure>
