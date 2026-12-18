<script>
  import { translate as tr } from '../i18n/index.js';
  import Button from './ui/Button.svelte';
  let { history, canUndo, onundo } = $props();
</script>

<div id="roomPast">
  {#each history as pass, index (history.length - index)}
    <details>
      <summary>{$tr('rooms.passage')} {history.length - index} · {pass.title}</summary>
      {#each pass.rooms as room}
        <p><strong>{room.name}</strong> · {room.summary}</p>
      {/each}
    </details>
  {/each}
  {#if canUndo}
    <Button id="roomUndoPass" icon="undo" onclick={onundo}>{$tr('rooms.restaurer_le_passage_precedent')}</Button>
  {/if}
</div>
