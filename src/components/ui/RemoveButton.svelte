<script lang="ts">
  import ConfirmButton from './ConfirmButton.svelte';
  import { translate as tr } from '../../i18n/index.ts';
  let { label, children, dismiss = false, confirmation, onclick, ...attributes } = $props();
</script>

<ConfirmButton {...attributes} {label} {confirmation} {onclick} variant={dismiss ? "exclude" : "danger"} icon={dismiss ? 'close' : 'trash'}>
  {#if children}{@render children()}{:else}{$tr("Tracker.supprimer")}{/if}
</ConfirmButton>
