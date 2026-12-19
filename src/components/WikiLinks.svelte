<script lang="ts">
  import { translate as tr } from '../i18n/index.ts';
  import Button from './ui/Button.svelte';
  let { onghosts, onbehaviors } = $props();
  const links = $derived([
    { id: 'openWiki', dialog: 'wiki', label: $tr('Header.entites'), icon: 'book', open: onghosts },
    { id: 'learnHeader', dialog: 'learn', label: $tr('App.comportements'), icon: 'pulse', open: onbehaviors },
  ]);
</script>

<div class="flex items-center gap-1.5 rounded-xl border border-stroke bg-night/95 p-1.5 max-header:w-full"
  role="group" aria-labelledby="wikiLinksTitle">
  <span id="wikiLinksTitle" class="px-2 font-mono text-xs font-bold tracking-widest text-chosen uppercase max-compact:px-1">
    {$tr('Header.wiki')}
  </span>
  {#each links as link (link.id)}
    <Button variant="link" id={link.id} icon={link.icon} onclick={link.open} aria-haspopup="dialog" aria-controls={link.dialog}
      aria-label="{link.label} {$tr('Header.wiki_2')}"
      class="px-3 max-header:flex-auto max-header:p-1.5 max-header:text-sm max-compact:flex-col max-compact:gap-1 max-compact:text-xs">
      {link.label}
    </Button>
  {/each}
</div>
