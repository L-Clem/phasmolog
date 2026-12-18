<script>
  let { lines } = $props();
</script>

{#each lines as line}<p class="readPara">{line}</p>{/each}
