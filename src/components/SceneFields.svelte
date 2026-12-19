<script lang="ts">
  import { translate as tr } from '../i18n/index.ts';
  import { sceneRooms } from '../ui/spatial.ts';
  import Button from './ui/Button.svelte';

  let { fact, rooms, players } = $props();
  const places = $derived(sceneRooms(fact,rooms));
  const position = id => fact?.players.find(p => p.player === id);
  const ids = [1,2,3,4];
  let enabled = $state({});
  const active = id => enabled[id] ?? !!position(id);
  let absent = $state();
  const noDevice = $derived(absent ?? (fact?.device === null));
</script>

{#snippet place(name, value)}
  <label>{$tr(name === 'ghostRoom' ? 'space.ghost' : 'space.room')}
    <select {name}>
      <option value="">{$tr('players.unknown')}</option>
      {#each places as r (r.id)}
        <option value={r.id} selected={r.id === value}>{r.name}</option>
      {/each}
    </select>
  </label>
{/snippet}
{#snippet flag(key, suffix, value)}
  <label>{$tr('space.'+key)}
    <select name={key+suffix}>
      <option value="">{$tr('players.unknown')}</option>
      <option value="yes" selected={value === true}>{$tr('events.yes')}</option>
      <option value="no" selected={value === false}>{$tr('events.no')}</option>
    </select>
  </label>
{/snippet}
{#snippet metres(key, suffix, value, disabled=false)}
  <label>{$tr('space.'+key)} (m)
    <input name={key+suffix} type="number" step="any" min="0" max="10000" inputmode="decimal"
      {value} {disabled} placeholder="—" />
  </label>
{/snippet}

<p>{$tr('space.help')}</p>
<Button size="sm" id="sceneRooms" variant="link" aria-haspopup="dialog"
  onclick={() => document.getElementById('findRoom').click()}>{$tr('space.manage')}</Button>
<div class="sceneGrid">
  {@render place('ghostRoom',fact?.ghostRoom)}
  {@render flag('power','',fact?.power)}
  {@render metres('device','',fact?.device,noDevice)}
  <label class="matchCheck">
    <input type="checkbox" name="noDevice" checked={noDevice} onchange={e => absent=e.currentTarget.checked} />
    {$tr('space.none')}
  </label>
</div>
{#each ids as id}
  {@const p = position(id)}
  <fieldset class="scenePosition">
    <legend>
      <label class="matchCheck">
        <input type="checkbox" name={'include'+id} checked={active(id)}
          onchange={e => enabled[id]=e.currentTarget.checked} />
        {$tr('players.short')}{id} {players.members[id]?.name || ''}
      </label>
    </legend>
    {#if active(id)}
      <div class="sceneGrid">
        {@render place('room'+id,p?.room)}
        {@render flag('moving',id,p?.moving)}
        {@render metres('distance',id,p?.distance)}
        {@render metres('path',id,p?.path)}
        {@render flag('visible',id,p?.visible)}
        {@render flag('equipment',id,p?.equipment)}
      </div>
    {/if}
  </fieldset>
{/each}
<label>{$tr('space.target')}
  <select name="target">
    <option value="">{$tr('players.unknown')}</option>
    {#each ids.filter(active) as id}
      <option value={id} selected={fact?.target === id}>{$tr('players.short')}{id} {players.members[id]?.name || ''}</option>
    {/each}
  </select>
</label>
<label class="matchCheck"><input name="complete" type="checkbox" checked={!!fact?.complete} />
  {$tr('space.complete')}
</label>
