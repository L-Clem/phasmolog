<script lang="ts">
  import { translate as tr } from '../i18n/index.ts';
  import { matchTime } from '../domain/journal.ts';
  import { choices, types, categoryOf } from '../ui/events.ts';

  import SceneFields from './SceneFields.svelte';
  import { sites } from '../domain/maps.ts';

  let { hiddenSigns, entry, players, rooms } = $props();
  const options = $derived(choices($tr, hiddenSigns));
  const menuTypes = types.filter(key => key !== 'map' && key !== 'scene');
  const fact = $derived(entry.fact);
  let sign = $state();
  let type = $state('');
  const current = $derived(type || entry.initial || categoryOf(entry));
  const selected = $derived(fact?.item ?? fact?.site ?? fact?.size ?? fact?.state ?? fact?.ghost ?? fact?.sign ??
    (fact?.otherFlame == null ? '' : fact.otherFlame ? 'yes' : 'no'));
</script>

<div class="eventFields">
  {#if entry.kind === 'note'}
    {#if entry.id || entry.initial}
      <input type="hidden" name="eventType" value={current} />
    {:else}
      <label>{$tr('events.type')}
        <select id="eventType" name="eventType" value={current} onchange={e => { type = e.currentTarget.value; sign = undefined; }}>
          {#each menuTypes as key}
            <option value={key}>{$tr('events.'+key)}</option>
          {/each}
        </select>
      </label>
    {/if}
    {#key current}
      {#if current === 'scene'}
        <SceneFields {fact} {players} {rooms} />
      {:else if options[current]}
        <label>{$tr('events.'+(current === 'map' ? 'site' : current === 'blowout' ? 'other' : current === 'witness' ? 'sign' : current))}
          <select name="eventValue" required={current !== 'blowout'}
            onchange={event => sign = event.currentTarget.value}>
            {#if current !== 'blowout'}<option value="" disabled selected={!selected}>—</option>{/if}
            {#if current === 'map'}
              {#each options.map as [size, title]}
                <optgroup label={title}>
                  {#each sites.filter(s => s.size === size) as site}
                    <option value={site.id} selected={site.id === selected}>{site.name}</option>
                  {/each}
                </optgroup>
              {/each}
            {/if}
            {#each options[current] as [value, label]}
              <option {value} selected={value === selected}>{label}</option>
            {/each}
          </select>
        </label>
      {:else if current === 'object' || current === 'age'}
        <label>{$tr(current === 'age' ? 'events.level' : 'events.number')}
          <input name="eventValue" type="number" inputmode="numeric" min={current === 'age' ? 0 : 1}
            max={current === 'age' ? 10 : Number.MAX_SAFE_INTEGER} required value={fact?.object ?? fact?.level} />
        </label>
      {:else if current === 'manifestation'}
        <label>{$tr('events.until')}
          <input name="eventValue" required placeholder="04:25" maxlength="12"
            value={fact ? matchTime(fact.until) : ''} />
        </label>
      {/if}
      {#if current === 'witness'}
        {#if sign || fact?.sign}<p aria-live="polite">{$tr('sign.' + (sign || fact.sign))}</p>{/if}
        <label>{$tr('events.occurrence')}
          <input name="occurrence" type="number" min="1" max={Number.MAX_SAFE_INTEGER} required
            inputmode="numeric" value={fact?.occurrence} />
        </label>
        <p>{$tr('events.witnessHelp')}</p>
      {:else if !types.includes(current)}
        <p>{$tr('events.preserve')}</p>
      {/if}
    {/key}
  {/if}
  <label>{$tr('events.author')}
    <select id="eventAuthor" required={current === 'witness'}>
      <option value="">{$tr('events.anonymous')}</option>
      {#each [1,2,3,4] as id}
        <option value={id} selected={entry.author === id}>{$tr('players.short')}{id} {players.members[id]?.name || ''}</option>
      {/each}
    </select>
  </label>
  <label>{$tr('Tracker.note')}
    <textarea id="eventNote" rows="2" maxlength="240" required={current === 'note'}
      placeholder={$tr('events.placeholder')} value={entry.note}></textarea>
  </label>
</div>
