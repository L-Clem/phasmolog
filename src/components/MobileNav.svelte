<script>
  import Button from './ui/Button.svelte';
  import { onMount } from 'svelte';
  import { translate as tr } from '../i18n/index.js';
  import Icon from './ui/Icon.svelte';
  let { count, onnavigate } = $props();
  let active = $state('');
  const links = [
    { id: 'toEntry', target: 'entryPanel', icon: 'clipboard', label: 'App.indices' },
    { id: 'toMatch', target: 'matchTracker', icon: 'clock', label: 'App.suivi' },
    { id: 'toGuide', target: 'result', icon: 'results', label: 'App.diagnostic' },
    { id: 'jump', target: 'cards', icon: 'folder', label: 'App.fiches' },
  ];

  onMount(() => {
    if (typeof IntersectionObserver !== 'function') return;
    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target.id);
        else visible.delete(target.id);
      }
      active = links.find((link) => visible.has(link.target))?.target;
    }, { rootMargin: '-38% 0px -61% 0px' });
    for (const link of links) observer.observe(document.getElementById(link.target));
    return () => observer.disconnect();
  });
</script>

<div id="mobileNav" role="navigation" aria-label={$tr('App.raccourcis')}>
  {#each links as link (link.id)}
    {@const cards = link.target === 'cards'}
    <Button structured variant="ghost" id={link.id} type="button" data-target={link.target} aria-controls={link.target}
      aria-current={active === link.target ? 'true' : undefined}
      aria-label={cards && count ? $tr('controller.fiches') + count + ')' : undefined}
      onclick={() => onnavigate(link.target)}>
      <Icon name={link.icon} />
      <span id={cards ? 'jumpLabel' : undefined}>{$tr(cards && !count ? 'controller.conflit' : link.label)}</span>
      {#if cards}<b id="jumpCount">{count || ''}</b>{/if}
    </Button>
  {/each}
</div>
