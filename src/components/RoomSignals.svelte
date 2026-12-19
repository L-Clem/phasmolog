<script lang="ts">
  import { roomKinds } from '../domain/catalog.ts';
  import { translate as tr } from '../i18n/index.ts';
  let { signals } = $props();
  const headings = {
    orb: 'rooms.localisation_directe',
    cold: 'rooms.indices_a_recouper',
    single: 'rooms.presence_uniquement',
  };
</script>

<div id="roomSignals">
  {#each roomKinds as [key, label, help]}
    {@const checked = signals.checked.includes(key)}
    {@const paused = signals.paused.includes(key)}
    {#if headings[key]}<h4>{$tr(headings[key])}</h4>{/if}
    <label hidden={paused && !checked} class:roomPaused={paused}>
      <input id="rs_{key}" type="checkbox" value={key} {checked} />
      <span>{$tr(label)}<small>{$tr(help)}</small></span>
    </label>
  {/each}
</div>
