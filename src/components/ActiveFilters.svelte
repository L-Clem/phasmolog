<script>
  import { tick } from 'svelte';
  import { translate as tr } from '../i18n/index.js';
  import Button from './ui/Button.svelte';
  import RemoveButton from './ui/RemoveButton.svelte';
  let { exclusions, signs, onrestore, onuncheck } = $props();
  let filters;
  async function uncheck(id) {
    onuncheck(id);
    await tick();
    const next = filters.querySelector('button') ?? filters.closest('section');
    next?.focus({ preventScroll: true });
  }
</script>

<div id="manualExclusions" class="flex flex-wrap items-center gap-2 py-3" role="group" aria-label={$tr('App.entites_exclues_manuellement')} hidden={!exclusions.length}>
  <strong class="basis-full">{$tr('controller.exclusions_manuelles')} {exclusions.length}</strong>
  {#each exclusions as name (name)}
    <Button tone="active" icon="undo" data-restore={name} aria-label="{$tr('restore')} {$tr('ghost.' + name)}" onclick={() => onrestore(name)}>
      {$tr('ghost.' + name)}
    </Button>
  {/each}
  {#if exclusions.length > 1}
    <Button tone="primary" data-all onclick={() => onrestore()}>{$tr('controller.tout_reintegrer')}</Button>
  {/if}
</div>
<div id="signFilters" class="my-3 grid gap-2" bind:this={filters} hidden={!signs.length}>
  <strong class="text-body text-aux">{$tr('controller.comportements_filtrants')}</strong>
  {#each signs as sign (sign.id)}
    <RemoveButton dismiss label="{$tr('RoomDialog.retirer')} {sign.title}" data-uncheck={sign.id}
      spread class="w-full flex-row-reverse" onclick={() => uncheck(sign.id)}>
      <span>{sign.title}<small class="mt-1 block font-sans text-detail font-normal tracking-normal text-muted">{sign.caption}</small></span>
    </RemoveButton>
  {/each}
</div>
