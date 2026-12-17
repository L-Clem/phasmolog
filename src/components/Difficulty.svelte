<script>
  import { translate as tr } from '../i18n/index.js';
  let { expert, filtering } = $props();
</script>

<b class="difficulty" class:expert>{expert ? $tr("Difficulty.expert") : $tr("Difficulty.normal")}</b>{#if filtering}<b class="signTag">
    {$tr("Difficulty.filtrant")}
  </b>{/if}
