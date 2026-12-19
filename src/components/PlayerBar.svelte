<script lang="ts">
  import { tick } from 'svelte';
  import { translate as tr } from '../i18n/index.ts';
  import { matchTime } from '../domain/journal.ts';
  import { validName } from '../domain/identity.ts';
  import { playerDraft } from '../ui/players.ts';
  import Button from './ui/Button.svelte';
  import DialogHeader from './ui/DialogHeader.svelte';

  let { monitor, players, team, expanded, onsave } = $props();
  let dialog, draft = $state(), initial = $state('');
  const changed = $derived(initial !== JSON.stringify(players));
  const memberIds = $derived(players.roster ?? Object.keys(players.members).map(Number));
  const invalid = $derived(draft?.order.some(id => !validName(draft.rows[id].name.trim())));
  const available = $derived([1,2,3,4].filter(id => !draft?.order.includes(id)));
  const label = id => $tr('players.short') + id;
  const percent = value => value == null ? '—' : new Intl.NumberFormat(document.documentElement.lang,
    { maximumFractionDigits: 1 }).format(value) + ' %';

  function reload() {
    initial = JSON.stringify(players);
    draft = playerDraft(players);
  }
  async function edit(id) {
    reload();
    await tick();
    dialog.showModal();
    if (id) dialog.querySelector((monitor ? '#sanity-' : '#status-') + id + ':enabled')?.focus();
  }
  function save(event) {
    event.preventDefault();
    if (changed || invalid) return;
    onsave($state.snapshot(draft));
    dialog.close();
  }
  function promote(index) {
    const id = draft.order.splice(index, 1)[0];
    draft.order.splice(index - 1, 0, id);
  }
</script>

{#if expanded || memberIds.length}
  <div class="playerStrip" role="group" aria-label={$tr('players.title')}>
    <div class="playerHeading">
      <Button id="playersOpen" icon="player" variant="link" aria-haspopup="dialog"
        aria-controls="playersDialog" onclick={() => edit()}>
        {$tr(memberIds.length ? 'players.title' : 'players.setup')}
      </Button>
      {#if monitor && players.average}
        <span>{$tr('players.average')} <strong>{percent(players.average.value)}</strong> · {matchTime(players.average.at)}</span>
      {:else if monitor && memberIds.length}
        <span>{$tr('players.noAverage')}</span>
      {/if}
    </div>
    {#if memberIds.length}
      <div class="playerCards">
        {#each memberIds as id (id)}
          {@const p = players.members[id]}
          {@const slot = team.roster.find(s => s.identity?.player === id)}
          <Button structured variant="neutral" class="playerCard" data-player={id}
            aria-haspopup="dialog" aria-controls="playersDialog" onclick={() => edit(id)}>
            <span class="playerName"><b>{label(id)}</b> {p?.name || ''}</span>
            {#if p?.status === 'dead' || p?.status === 'disconnected'}
              <strong class="text-denied">{$tr('players.' + p.status)}</strong>
            {:else if monitor}
              <strong class="text-mint">{percent(p?.sanity)}</strong>
            {/if}
            <span class="playerDetail">
              {#if monitor && p?.measuredAt != null}{matchTime(p.measuredAt)} · {/if}
              {#if !p || p.status === 'alive' || p.status === 'unknown'}{$tr('players.' + (p?.status ?? 'unknown'))}{/if}
              {#if p?.location && p.location !== 'unknown'}
                {#if !['dead','disconnected'].includes(p.status)} · {/if}{$tr('players.' + p.location)}
              {/if}
            </span>
            {#if slot}
              <span class="playerDetail" data-state={team.reconnecting ? 'reconnecting' : slot.status}>
                <span class="presence">{slot.identity.name || $tr('players.seat') + ' ' + slot.number}
                  · {$tr('online.' + (team.reconnecting ? 'reconnecting' : slot.status))}</span>
              </span>
            {/if}
            {#if players.target === id || players.suspected === id}
              <span class="playerDetail text-amber">{$tr(players.target === id ? 'players.confirmed' : 'players.suspected')}</span>
            {/if}
          </Button>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<dialog id="playersDialog" bind:this={dialog} aria-labelledby="playersTitle" onclose={() => draft = null}>
  <DialogHeader class="teamHeader" titleId="playersTitle" title={$tr('players.title')}
    closeId="playersClose" closeLabel={$tr('TeamDialog.fermer_la_fenetre')} />
  {#if draft}
    <form onsubmit={save}>
      {#if monitor}<p>{$tr('players.help')}</p>{/if}
      {#each draft.order as id, index (id)}
        {@const row = draft.rows[id]}
        {@const prior = players.members[id]}
        <fieldset class="playerRow">
          <legend>
            <span class="inline-flex items-center gap-2">
              {label(id)} · {$tr('players.rank')} {index+1}
              {#if index > 0}
                <Button size="sm" icon="up" label={$tr('players.up')} onclick={() => promote(index)} />
              {/if}
            </span>
          </legend>
          <div class="playerFields">
            <label>{$tr('players.name')}
              <input id="name-{id}" maxlength="24" autocomplete="off" placeholder={label(id)} bind:value={row.name} />
            </label>
            <label>{$tr('players.status')}
              <select id="status-{id}" bind:value={row.status}>
                {#each ['alive','dead','disconnected'] as status}
                  <option value={status}>{$tr('players.' + status)}</option>
                {/each}
              </select>
            </label>
            <label hidden={!monitor}>{$tr('players.sanity')}
              <input id="sanity-{id}" type="number" step="any" min="0" max="100" inputmode="decimal"
                placeholder={percent(prior?.sanity)} disabled={!monitor || row.status !== 'alive' || row.clear}
                bind:value={row.sanity} />
            </label>
            <label>{$tr('players.location')}
              <select id="location-{id}" bind:value={row.location}>
                {#each ['unknown','inside','outside','truck'] as location}
                  <option value={location}>{$tr('players.' + location)}</option>
                {/each}
              </select>
            </label>
          </div>
          <div class="playerActions">
            {#if monitor && prior?.sanity != null && row.status === 'alive'}
              <label class="flex items-center gap-2"><input type="checkbox" bind:checked={row.clear} />{$tr('players.clear')}</label>
            {/if}
            {#if draft.order.length > 1}
              <Button variant="ghost" size="sm" onclick={() => draft.order.splice(index, 1)}>{$tr('players.remove')}</Button>
            {/if}
          </div>
        </fieldset>
      {/each}
      {#if available.length}
        <Button id="playerAdd" icon="plus" onclick={() => draft.order.push(available[0])}>{$tr('players.add')} {label(available[0])}</Button>
      {/if}
      <div class="playerTarget">
        <label>{$tr('players.target')}
          <select id="playerTarget" bind:value={draft.target} onchange={() => draft.confirmed = false}>
            <option value={0}>{$tr('players.unknown')}</option>
            {#each draft.order.filter(id => draft.rows[id].status === 'alive') as id}
              <option value={id}>{label(id)} {draft.rows[id].name}</option>
            {/each}
          </select>
        </label>
        {#if monitor && draft.target && draft.order.includes(draft.target) && draft.rows[draft.target].status === 'alive'}
          <label class="flex items-center gap-2"><input id="confirmTarget" type="checkbox" bind:checked={draft.confirmed} />
            {$tr('players.useTarget')}</label>
        {/if}
      </div>
      {#if invalid}<p data-feedback role="alert">{$tr('players.invalid')}</p>{/if}
      {#if changed}
        <p data-feedback role="alert">{$tr('players.stale')}</p>
        <Button icon="retry" onclick={reload}>{$tr('players.reload')}</Button>
      {/if}
      <div class="playerActions playerSave">
        <Button variant="ghost" onclick={() => dialog.close()}>{$tr('online.cancel')}</Button>
        <Button id="playersSave" variant="primary" icon="check" type="submit" disabled={changed || invalid}>{$tr('ProfileDialog.enregistrer')}</Button>
      </div>
    </form>
  {/if}
</dialog>
