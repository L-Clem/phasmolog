<script lang="ts">
  import { translate as tr } from '../i18n/index.ts';
  import { matchTime } from '../domain/journal.ts';
  import { entityFrame } from '../ui/entity-states.ts';
  import { actorLabel, fieldLabel, formatValue, eventLabel, differences } from '../ui/review.ts';
  import EntityStates from './EntityStates.svelte';
  import Button from './ui/Button.svelte';
  import DialogHeader from './ui/DialogHeader.svelte';
  import Disclosure from './ui/Disclosure.svelte';

  let { source, changed, onclose } = $props();
  let edits = $state(false), time = $state(null), revision = $state(null);
  const moment = $derived(time ?? source.now);
  const index = $derived(revision ?? source.rows.length-1);
  const result = $derived(source.review(index,edits ? null : moment));
  const row = $derived(source.rows[result.index]);
  const previous = $derived(source.marks.findLast(at => at < moment));
  const next = $derived(source.marks.find(at => at > moment));
  const events = $derived(Object.values(result.state.journal).filter(e => e.at === moment || e.end === moment));
  const clues = $derived(source.rows.filter(r => r.at === moment).flatMap(r =>
    r.changes.filter(([group]) => !['clock','journal'].includes(group))));
  const marks = $derived(source.marks.at(-1));
  const count = $derived(edits ? row.changes.length : events.length+clues.length);
  const names = $derived(result.names.map(name => $tr('ghost.'+name)).join(' · '));
</script>

<dialog id="reviewDialog" aria-labelledby="reviewTitle" {onclose}>
  <DialogHeader class="teamHeader" titleId="reviewTitle" title={$tr('review.title')}
    closeId="reviewClose" closeLabel={$tr('TeamDialog.fermer_la_fenetre')} />
  <div class="grid grid-cols-2 gap-2">
    <Button id="reviewTime" selected={!edits} onclick={() => edits=false}>{$tr('review.time')}</Button>
    <Button id="reviewEdits" selected={edits} onclick={() => edits=true}>{$tr('review.edits')}</Button>
  </div>
  <p class="stateGuide" role="status">{changed ? $tr('review.changed') : $tr('review.local')}</p>
  {#if edits}
    <select id="reviewRevision" aria-label={$tr('review.edits')} value={index} onchange={e => revision=Number(e.currentTarget.value)}>
      {#each source.rows as item, i}
        {@const first = item.changes[0]}
        <option value={i}>#{i} · {matchTime(item.at)} · {actorLabel(item.actor,$tr)}{first ? ' · '+fieldLabel(first[0],first[1],$tr) : ''}</option>
      {/each}
    </select>
  {:else}
    <input id="reviewCursor" type="range" min="0" max={marks || 1} step="1" disabled={!marks}
      aria-label={$tr('review.time')} aria-valuetext={matchTime(moment)} value={moment}
      oninput={e => time=e.currentTarget.valueAsNumber} />
  {/if}
  <div class="reviewNav">
    <Button id="reviewBack" size="sm" disabled={edits ? !index : previous == null}
      onclick={() => edits ? revision=index-1 : time=previous}>{$tr('review.back')}</Button>
    <time class="font-mono text-aux" datetime="PT{result.at}S">{matchTime(result.at)}</time>
    <Button id="reviewNext" size="sm" disabled={edits ? index === source.rows.length-1 : next == null}
      onclick={() => edits ? revision=index+1 : time=next}>{$tr('review.next')}</Button>
  </div>
  {#snippet record()}
    {#if edits}
      <strong>{actorLabel(row.actor,$tr)}</strong>
      {#each row.changes as [group,key,from,to]}
        <p>{fieldLabel(group,key,$tr)} · {formatValue(group,from,$tr)} → {formatValue(group,to,$tr)}</p>
        {#if ['rooms','options','journal'].includes(group)}
          {#each differences(from,to,$tr) as line}<p class="text-muted">{line}</p>{/each}
        {/if}
      {/each}
    {:else}
      {#each events as event}
        <p>{eventLabel(event,$tr)}</p>
      {/each}
      {#each clues as [group,key,,value]}
        <p>{fieldLabel(group,key,$tr)} · {formatValue(group,value,$tr)}</p>
      {/each}
      {#if !count}<p class="text-muted">{$tr('review.quiet')}</p>{/if}
    {/if}
  {/snippet}
  <div class="reviewRecord" class:grouped={count > 2}>
    {#if count > 2}
      {#key result.at+'-'+result.index+'-'+edits}
        <Disclosure>
          {#snippet heading()}{edits ? actorLabel(row.actor,$tr) : $tr('review.journal')} · {count} {$tr(edits ? 'review.changes' : 'review.events')}{/snippet}
          {@render record()}
        </Disclosure>
      {/key}
    {:else}
      {@render record()}
    {/if}
    {#if source.rows[0].truncated || (!edits && moment < source.rows[0].at)}
      <p class="text-amber">{$tr('review.limited')}</p>
    {/if}
  </div>
  <div class="reviewResult">
    <h3 aria-live="polite">{$tr('App.diagnostic')} <span class="counter" id="reviewCount">{result.names.length}</span></h3>
    {#if result.diagnosis.incompatibleJournal}<p class="text-amber">{$tr('rooms.filtre_suspendu')}</p>{/if}
    {#if result.names.length}
      {#if result.names.length > 8}
        <Disclosure>
          {#snippet heading()}{$tr('review.list')}{/snippet}
          <p>{names}</p>
        </Disclosure>
      {:else}
        <p>{names}</p>
      {/if}
    {:else}
      <p class="text-amber">{$tr(result.diagnosis.allExcluded ? 'controller.toutes_les_pistes_sont_exclues' : 'controller.indices_incompatibles')}</p>
    {/if}
  </div>
  <EntityStates readonly frame={entityFrame(result.frame)} />
  <Disclosure>
    {#snippet heading()}{$tr('review.method')}{/snippet}
    <p class="stateGuide">{$tr(edits ? 'review.editHint' : 'review.timeHint')}</p>
  </Disclosure>
</dialog>
