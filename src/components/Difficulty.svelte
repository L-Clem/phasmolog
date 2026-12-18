<script>
  import { translate as tr } from '../i18n/index.js';
  import Tag from './ui/Tag.svelte';
  let { expert, filtering } = $props();
</script>

<Tag kind={expert ? 'expert' : 'normal'}>{expert ? $tr('Difficulty.expert') : $tr('Difficulty.normal')}</Tag>
{#if filtering}<Tag kind="filter">{$tr('Difficulty.filtrant')}</Tag>{/if}
