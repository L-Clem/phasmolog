<script lang="ts">
  import Button from './Button.svelte';
  import { translate as tr } from '../../i18n/index.ts';
  let props = $props();
</script>

<Button {...props} variant="ghost" icon="back">{$tr('wiki.back')}</Button>
