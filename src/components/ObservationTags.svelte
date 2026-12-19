<script lang="ts">
  import Difficulty from './Difficulty.svelte';
  let { expert, filtering } = $props();
</script>

<span class="flex flex-wrap items-center gap-1.5 [&_b]:m-0 [&_b]:text-xs">
  <Difficulty {expert} {filtering} />
</span>
