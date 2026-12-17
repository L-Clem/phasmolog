<script>
  let { expert, filtering } = $props();
</script>

<b class="difficulty" class:expert>{expert ? 'Expert' : 'Normal'}</b>{#if filtering}<b class="signTag">
    Filtrant
  </b>{/if}
