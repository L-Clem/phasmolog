<script>
  import { translate as tr } from '../i18n/index.js';
  import Difficulty from './Difficulty.svelte';
  import Button from './ui/Button.svelte';
  let { guide, onanswer } = $props();
  const question = $derived(guide.question);
  const hasTools = $derived(question || guide.showTraits || guide.retry || guide.undo);
</script>

{#snippet tool(action, label)}
  <Button type="button" variant={action === 'learn' || action === 'traits' ? 'link' : 'ghost'}
    icon={action} class="grow basis-48 whitespace-normal text-balance px-2" data-action={action}
    data-id={action === 'learn' ? question?.lesson : undefined}
    onclick={() => onanswer({ action, id: question?.lesson })}>
    <span>{label}</span>
  </Button>
{/snippet}

<div id="guide" tabindex="-1" role="group" aria-label={$tr('App.question_de_diagnostic')} hidden={!hasTools}>
  {#if question}
    <h3>
      {#if question.difficulty}<span class="questionBadges"><Difficulty {...question.difficulty} /></span>{/if}
      {question.title}
    </h3>
    <p>{question.help}</p>
    {#if question.affected?.length}
      <details class="disclosure" id="guideImpact">
        <summary>{$tr(question.key === 'sex' ? 'trace.ifMale' : 'trace.ifYes')} · {question.affected.length}</summary>
        <p>{question.affected.map(name => $tr('ghost.'+name)).join(' · ')}</p>
      </details>
    {/if}
    <div class="answers">
      {#each question.buttons as [value, label, count]}
        <Button variant={value === 'yes' ? 'select' : 'neutral'} class="flex-col gap-1 px-2 whitespace-normal" data-q={question.key} data-a={value}
          onclick={() => onanswer({ q: question.key, a: String(value) })}>
          {label}
          {#if count !== undefined}<span>{$tr('removedCount', { count })}</span>{/if}
        </Button>
      {/each}
    </div>
  {:else if guide.showTraits}
    <p>
      {$tr('controller.aucune_autre_question_pour_departager_ces')}
      {#if guide.hideExpert}{$tr('controller.reaffiche_les_comportements_experts_pour_elargir')}{/if}
    </p>
  {/if}
  {#if hasTools}
    <div class="mt-3 grid gap-2 border-t border-line pt-3">
      {#if question}
        <Button variant="neutral" icon="arrow" fullWidth class="whitespace-normal" data-q={question.key} data-a="skip"
          onclick={() => onanswer({ q: question.key, a: 'skip' })}>
          <span>{$tr('controller.passer_la_question')}</span>
        </Button>
      {/if}
      {#if question?.lesson || guide.showTraits}
        <div class="flex flex-wrap gap-2">
          {#if question?.lesson}
            {@render tool('learn', $tr('controller.comment_le_detecter'))}
            {@render tool('traits', $tr('controller.parcourir_les_observations'))}
          {:else}
            {@render tool('traits', $tr('controller.voir_les_comportements'))}
          {/if}
        </div>
      {/if}
      {#if guide.retry || guide.undo}
        <div class="flex flex-wrap gap-2">
          {#if guide.retry}{@render tool('retry', $tr('controller.revoir_les_questions_passees'))}{/if}
          {#if guide.undo}{@render tool('undo', $tr('controller.annuler_la_derniere_reponse'))}{/if}
        </div>
      {/if}
    </div>
  {/if}
</div>
