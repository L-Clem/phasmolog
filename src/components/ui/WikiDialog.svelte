<script>
  import Button from './Button.svelte';
  import CloseButton from './CloseButton.svelte';
  import Title from './Title.svelte';
  import { translate as tr } from '../../i18n/index.js';
  let { id, title, detail, hideTitle = false, closeLabel, onback, children } = $props();
</script>

<dialog {id} aria-labelledby="{id}Title">
  <div class="whead">
    <div class="top">
      <Button id="{id}Back" onclick={onback} hidden={!detail} class="justify-self-start max-compact:px-1">
        {$tr('wiki.back')}
      </Button>
      <Title id="{id}Title" tabindex="-1" hidden={hideTitle}>{title}</Title>
      <CloseButton id="{id}Close" label={closeLabel} />
    </div>
  </div>
  <div id="{id}Scroll">
    {@render children()}
  </div>
</dialog>
