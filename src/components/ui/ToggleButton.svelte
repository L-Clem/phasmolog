<script lang="ts">
  import Button from './Button.svelte';
  let { selected = $bindable(false), onchange, ...props } = $props();
</script>

<Button variant="neutral" {...props} {selected} onclick={(event) => {
  if (onchange) onchange(!selected, event);
  else selected = !selected;
}} />
