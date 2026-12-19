<script lang="ts">
  import Disclosure from './ui/Disclosure.svelte';
  import Button from './ui/Button.svelte';
  import { translate as tr } from '../i18n/index.ts';
  import { matchTime } from '../domain/journal.ts';

  let { frame, onselect, editing, readonly = false } = $props();
  const states = $derived(frame?.current);
  const number = value => new Intl.NumberFormat(document.documentElement.lang,
    {maximumFractionDigits:3}).format(value);
</script>

{#snippet action(kind)}
  {#if !readonly && !frame.selected}
    <Button size="sm" variant="link" class="whitespace-normal" disabled={editing}
      data-state-action={kind} onclick={e => onselect(kind,e.currentTarget)}>
      {$tr('events.'+kind)}
    </Button>
  {/if}
{/snippet}
{#snippet timer(label, due)}
  {#if due != null && due > frame.at}
    <p class="stateTimer">{label} <time datetime="PT{due-frame.at}S">{matchTime(due-frame.at)}</time></p>
  {/if}
{/snippet}
{#snippet card(name, title, profile, content)}
  <article data-entity-state={name}>
    <h3>{$tr('ghost.'+name)}</h3>
    <strong>{title}</strong>
    {#if profile?.speed != null}
      <p>{number(profile.speed)} m/s{#if profile.threshold != null} · {$tr('states.threshold')} {profile.threshold} %{/if}</p>
    {/if}
    {@render content()}
  </article>
{/snippet}

<Disclosure id={readonly ? 'reviewStates' : 'entityStates'}>
  {#snippet heading()}{$tr('states.title')}{/snippet}
  {#if !readonly}
  <div class="stateToolbar">
    <label>{$tr('states.moment')}
      <select id="entityMoment">
        <option value="" selected={!frame?.selected}>{$tr('states.live')}</option>
        {#each frame?.starts ?? [] as hunt, i (hunt.id)}
          <option value={hunt.id} selected={frame.selected === hunt.id}>{$tr('App.chasse')} {i+1} · {matchTime(hunt.at)}</option>
        {/each}
      </select>
    </label>
    {#if frame}<time class="matchStamp" datetime="PT{frame.at}S">{matchTime(frame.at)}</time>{/if}
  </div>
  {/if}
  {#if states}
    {@const g = states.Gallu}
    {@const o = states.Onryo}
    {@const m = states['Le Mimic']}
    {@const b = states.Obambo}
    {@const t = states.Thayé}
    {@const d = states.Deildegast}
    <p class="stateGuide">{$tr('states.help')} {#if frame.selected}{$tr('states.frozen')}{:else if editing}{$tr('states.editing')}{/if}</p>
    <div class="stateGrid">
      {#snippet gallu()}
        <p>{$tr(g.anchored ? 'states.anchored' : 'states.estimate')} · {$tr('states.blind')} {g.blind} s</p>
        {@render timer($tr('states.switch'),g.due)}
        <div>{@render action('gallu')}{@render action('protection')}</div>
      {/snippet}
      {@render card('Gallu',$tr('events.'+g.mode),g,gallu)}

      {#snippet onryo()}
        {#if o.pending}<p class="stateWarning">{$tr('states.pending')}</p>
        {:else if o.outcome}<p>{$tr('states.'+o.outcome)}</p>{/if}
        {#if o.otherFlame != null}<p>{$tr('events.other')} · {$tr(o.otherFlame ? 'events.yes' : 'events.no')}</p>{/if}
        {@render timer($tr('states.incense'),o.protectedUntil)}
        <div>{@render action('blowout')}{#if o.pending}{@render action('flameAttempt')}{/if}</div>
      {/snippet}
      {@render card('Onryo',$tr('states.flames')+' '+o.count,null,onryo)}

      {#snippet mimic()}
        {#if !frame.certainModel && m.last && m.last !== 'blank'}
          <p>{$tr('states.previous')} · {$tr('ghost.'+m.last)}</p>
        {/if}
        {#if m.locked}<p>{$tr('states.locked')}</p>
        {:else if m.possibleChange}<p class="stateWarning">{$tr('states.possible')}</p>{/if}
        {#if m.earliest != null}
          <p>{$tr('states.window')} · {matchTime(m.earliest)}{#if m.latest !== m.earliest} – {matchTime(m.latest)}{/if}</p>
        {/if}
        {#if frame.rejection}
          {@const r = frame.rejection}
          <p class="stateWarning">{$tr('states.rejected')} · {matchTime(r.at)} · {$tr('ghost.'+r.ghost)} · {$tr('states.'+r.reason)}</p>
        {/if}
        <div>{@render action('imitation')}</div>
      {/snippet}
      {@render card('Le Mimic',frame.certainModel === 'blank' ? $tr('states.blank') :
        frame.certainModel ? $tr('ghost.'+frame.certainModel) : $tr('players.unknown'),null,mimic)}

      {#snippet obambo()}
        {#if b}
          <p>{$tr('states.duration')} × {number(b.durationFactor)}</p>
          {@render timer($tr('states.switch'),b.due)}
        {:else}
          <p>{$tr('states.needDoor')}</p>
          <div>{@render action('door')}</div>
        {/if}
      {/snippet}
      {@render card('Obambo',b ? $tr(b.aggressive ? 'states.aggressive' : 'states.calm') : $tr('players.unknown'),b,obambo)}

      {#snippet thaye()}
        {#if t.pendingAge != null}<p>{$tr('states.after')} · {t.pendingAge}</p>{/if}
        <div>{@render action('age')}</div>
      {/snippet}
      {@render card('Thayé',t.age == null ? $tr('players.unknown') : $tr('states.level')+' '+t.age,t,thaye)}

      {#snippet objects()}
        <p>{$tr('states.reset')}</p>
        <div>{@render action('object')}</div>
      {/snippet}
      {@render card('Deildegast',d.movedObjects == null ? $tr('players.unknown') : $tr('states.objects')+' '+d.movedObjects,d,objects)}

      {#snippet banshee()}
        {#if frame.target}<p>{$tr(states.Banshee.target ? 'players.confirmed' : 'players.suspected')}</p>{/if}
        {@render timer($tr('states.retarget'),frame.retargetAt)}
        {#if !readonly && !frame.selected}
          <div><Button variant="link" size="sm" disabled={editing} aria-haspopup="dialog"
            onclick={() => document.getElementById('playersOpen').click()}>{$tr('players.title')}</Button></div>
        {/if}
      {/snippet}
      {@render card('Banshee',frame.target ? [$tr('players.short')+frame.target,frame.name].filter(Boolean).join(' · ') :
        $tr('players.unknown'),null,banshee)}
    </div>
  {/if}
</Disclosure>
