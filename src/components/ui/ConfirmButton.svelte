<script lang="ts">
  import Button from './Button.svelte';
  let { label, children, confirmation, onclick, ...attributes } = $props();
  let armed = $state(false);

  function activate(event) {
    if (confirmation && !armed) {
      event.preventDefault();
      armed = true;
      return;
    }
    armed = false;
    onclick?.(event);
  }
</script>

<Button {...attributes} label={armed ? confirmation : label} onclick={activate} onblur={() => armed = false}>
  {#if armed}{confirmation}{:else}{@render children()}{/if}
</Button>
