<script>
  import { translate as tr } from '../i18n/index.js';
  import Difficulty from './Difficulty.svelte';
  import Icon from './ui/Icon.svelte';
  let { guide, onanswer } = $props();
  const question = $derived(guide.question);
  const hasTools = $derived(question || guide.showTraits || guide.retry || guide.undo);
</script>

{#snippet tool(action, label)}
  <button type="button" class="link inline-flex items-center gap-2" data-action={action}
    data-id={action === 'learn' ? question?.lesson : undefined}
    onclick={() => onanswer({ action, id: question?.lesson })}>
    <Icon name={action} /><span>{label}</span>
  </button>
{/snippet}

<div id="guide" tabindex="-1" role="group" aria-label={$tr('App.question_de_diagnostic')} hidden={!hasTools}>
  {#if question}
    <h3>
      {#if question.difficulty}<span class="questionBadges"><Difficulty {...question.difficulty} /></span>{/if}
      {question.title}
    </h3>
    <p>{question.help}</p>
    <div class="answers">
      {#each question.buttons as [value, label, count]}
        <button type="button" data-q={question.key} data-a={value}
          onclick={() => onanswer({ q: question.key, a: String(value) })}>
          {label}
          {#if count !== undefined}<span>{$tr('removedCount', { count })}</span>{/if}
        </button>
      {/each}
    </div>
  {:else if guide.showTraits}
    <p>
      {$tr('controller.aucune_autre_question_pour_departager_ces')}
      {#if guide.hideExpert}{$tr('controller.reaffiche_les_comportements_experts_pour_elargir')}{/if}
    </p>
  {/if}
  {#if hasTools}
    <div class="guideTools">
      {#if question}
        <button class="link" type="button" data-q={question.key} data-a="skip"
          onclick={() => onanswer({ q: question.key, a: 'skip' })}>
          <Icon name="arrow" /><span>{$tr('controller.passer_la_question')}</span>
        </button>
      {/if}
      {#if question?.lesson}
        {@render tool('learn', $tr('controller.comment_le_detecter'))}
        {@render tool('traits', $tr('controller.parcourir_les_observations'))}
      {:else if guide.showTraits}
        {@render tool('traits', $tr('controller.voir_les_comportements'))}
      {/if}
      {#if guide.retry}{@render tool('retry', $tr('controller.revoir_les_questions_passees'))}{/if}
      {#if guide.undo}{@render tool('undo', $tr('controller.annuler_la_derniere_reponse'))}{/if}
    </div>
  {/if}
</div>
