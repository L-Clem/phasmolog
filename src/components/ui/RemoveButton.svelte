<script>
  import Button from './Button.svelte';
  import { translate as tr } from '../../i18n/index.js';
  let { label, children, dismiss = false, confirmation, onclick, ...attributes } = $props();
  let armed = $state(false);

  function activate(event) {
    if (confirmation && !armed) {
      armed = true;
      return;
    }
    armed = false;
    onclick?.(event);
  }
</script>

<Button {...attributes} tone="danger" icon={dismiss ? 'close' : 'trash'}
  aria-label={armed ? confirmation : label} onclick={activate} onblur={() => armed = false}>
  {#if armed}{confirmation}{:else if children}{@render children()}{:else}{$tr('Tracker.supprimer')}{/if}
</Button>
