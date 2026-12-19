<script>
  import Disclosure from './ui/Disclosure.svelte';
  import Button from './ui/Button.svelte';
  import { translate as tr } from '../i18n/index.js';

  let { trace, oninspect, onlesson, onsuggest, onapply, shared } = $props();
  let selected = $state('');
  const test = $derived(trace.dependencies.find(item => item.id === selected) ?? trace.unavailable[0] ?? trace.dependencies[0]);
</script>

<Disclosure id="diagnosticTrace">
  {#snippet heading()}<span>{$tr('trace.title')}{#if trace.conflict} · {$tr('trace.conflict')}{/if}</span>{/snippet}
  {#if trace.conflict}
    <div class="traceConflict">
      {#if trace.failed}<strong>{$tr('trace.failed')} · {$tr('trace.'+trace.failed)}</strong>{/if}
      {#if trace.journalConflict}
        <p>{$tr('trace.suspended')}</p>
        {#each trace.suspended as text}<p>{text}</p>{/each}
      {/if}
      {#if !trace.choices}
        <Button id="findCorrections" variant="neutral" class="whitespace-normal" onclick={onsuggest}>
          {$tr('trace.suggest')}
        </Button>
      {:else if trace.choices.length}
        <p>{$tr('trace.preview')} {#if shared}{$tr('trace.shared')}{/if}</p>
        {#each trace.choices as item}
          <div class="traceFix">
            <strong>{item.label}</strong>
            <p>{$tr('trace.result')} · {item.names.length}</p>
            <p>{item.names.map(name => $tr('ghost.'+name)).join(' · ')}</p>
            <Button data-fix={item.group} variant="confirm" class="whitespace-normal"
              aria-label={$tr('trace.apply')+' · '+item.label} onclick={() => onapply(item)}>
              {$tr('trace.apply')}
            </Button>
          </div>
        {/each}
      {:else}
        <p role="status">{$tr('trace.none')}</p>
      {/if}
    </div>
  {/if}
  {#if trace.paused.length}<p>{$tr('trace.paused')} · {trace.paused.join(' · ')}</p>{/if}
  {#each trace.contradicted as id}
    <p class="traceCause">{$tr('trace.against')} · {$tr('sign.'+id)}</p>
  {/each}
  <p>{$tr('trace.intro')}</p>
  <ol class="traceFlow">
    {#each trace.steps as step}
      <li data-stage={step.id}>
        {#if step.removed.length}
          <details class="disclosure">
            <summary><span>{$tr('trace.'+step.id)} · −{step.removed.length}</span>
              <b>{step.remaining}</b></summary>
            {#each step.removed as name}
              <div class="traceItem">
                <Button variant="link" size="sm" data-trace-ghost={name} aria-haspopup="dialog"
                  onclick={() => oninspect(name)}>{$tr('ghost.'+name)}</Button>
                <p>{trace.byName[name]}</p>
              </div>
            {/each}
          </details>
        {:else}
          <div class="traceStep"><span>{$tr('trace.'+step.id)}</span><b>{step.remaining}</b></div>
        {/if}
      </li>
    {/each}
  </ol>
  {#if test}
    <div class="traceLimits">
      <label>{$tr('trace.dependencies')}
        <select id="traceObservation" onchange={e => selected=e.currentTarget.value}>
          {#each [true,false] as blocked}
            {@const options = trace.dependencies.filter(item => item.unavailable === blocked)}
            {#if options.length}
              <optgroup label={$tr(blocked ? 'trace.unavailable' : 'trace.available')+' · '+options.length}>
                {#each options as item (item.id)}
                  <option value={item.id} selected={test.id === item.id}>{$tr('sign.'+item.id)}</option>
                {/each}
              </optgroup>
            {/if}
          {/each}
        </select>
      </label>
      <p>{$tr('sign.'+test.id)}</p>
      {#if test.required}<p>{$tr('trace.requires')} → {$tr('evidence.'+test.required)}</p>{/if}
      <p class:traceCause={test.unavailable}>{test.detail}</p>
      {#if test.impact?.length}
        <details class="disclosure">
          <summary>{$tr('trace.ifYes')} · {test.impact.length}</summary>
          <p>{test.impact.map(name => $tr('ghost.'+name)).join(' · ')}</p>
        </details>
      {/if}
      <Button variant="link" size="sm" aria-haspopup="dialog" onclick={() => onlesson(test.id)}>
        {$tr('controller.comment_le_detecter')}
      </Button>
    </div>
  {/if}
</Disclosure>
