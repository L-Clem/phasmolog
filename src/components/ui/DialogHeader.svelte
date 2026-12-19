<script lang="ts">
  import CloseButton from './CloseButton.svelte';
  import Title from './Title.svelte';
  let { titleId, title, closeId, closeLabel, class: style } = $props();
</script>

<div class={['flex items-center justify-between gap-3', style]}>
  <Title id={titleId}>{title}</Title>
  <CloseButton id={closeId} label={closeLabel} />
</div>
