<script lang="ts">
  import Button from './ui/Button.svelte';
  import ObservationTags from './ObservationTags.svelte';
  let { entry, ...attributes } = $props();
</script>

<Button {...attributes} variant="neutral" stacked class="h-full w-full">
  {#if entry.difficulty}<ObservationTags {...entry.difficulty} />{/if}
  <strong>
    {entry.checked ? '✓ ' : ''}{entry.title}
  </strong>
  <span>{entry.description}</span>
  {#if entry.kit}<em>{entry.kit}</em>{/if}
</Button>
