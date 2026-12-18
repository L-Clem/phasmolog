<script>
  import Button from './ui/Button.svelte';
  import Difficulty from './Difficulty.svelte';
  let { entry, ...attributes } = $props();
</script>

<Button {...attributes} variant="neutral" stacked class="h-full w-full">
  <strong>
    {#if entry.difficulty}<Difficulty {...entry.difficulty} />{/if}
    {entry.checked ? '✓ ' : ''}{entry.title}
  </strong>
  <span>{entry.description}</span>
  {#if entry.kit}<em>{entry.kit}</em>{/if}
</Button>
