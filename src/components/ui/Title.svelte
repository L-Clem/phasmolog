<script lang="ts">
  import Icon from './Icon.svelte';
  let { icon, children, ...attributes } = $props();
</script>

<h2 {...attributes} class="min-w-0 text-balance font-sans font-bold tracking-tight text-paper">
  {#if icon}<Icon name={icon} size={22} class="text-aux" />{/if}
  {@render children()}
</h2>
