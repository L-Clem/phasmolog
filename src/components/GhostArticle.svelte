<script>
  import Disclosure from './ui/Disclosure.svelte';
  import { translate as tr } from '../i18n/index.js';
  import Button from './ui/Button.svelte';
  import Tag from './ui/Tag.svelte';
  import ObservationTags from './ObservationTags.svelte';
  import GhostComparison from './GhostComparison.svelte';
  let { page, compare } = $props();
</script>

<div class="ghostOverview">
  <div class="ghostHeadline">
    <h3>{page.title}</h3>
    <span class="ghostStatus" data-possible={page.possible}>
      {page.possible ? $tr('wiki.encore_possible') : $tr('wiki.ecartee_ici')}
    </span>
  </div>
  {#if page.explanation}<p class="traceCause" data-wiki-cause>{page.explanation}</p>{/if}
  <dl class="ghostFacts">
    <div class="ghostEvidence">
      <dt>{$tr('wiki.preuves_du_wiki')}</dt>
      <dd class="wchips">{#each page.clues as clue}<Tag>{clue}</Tag>{/each}</dd>
      {#if page.proofLine}<dd class="proofNote">{page.proofLine}</dd>{/if}
    </div>
    <div><dt>{$tr('wiki.vitesse_contrat')}</dt><dd>{page.speed}</dd></div>
    <div><dt>{$tr('wiki.chasse_naturelle')}</dt><dd>{page.threshold}</dd></div>
  </dl>
  <p>{page.acceleration} {page.sex}</p>
</div>
<h3>{$tr('wiki.comment_verifier')}</h3>
<ol class="fieldTest">{#each page.steps as step}<li>{step}</li>{/each}</ol>
<h3>{$tr('wiki.en_bref')}</h3>
<p>{page.how}</p>
<div class="pitfalls">
  <h3>{$tr('wiki.a_ne_pas_confondre')}</h3>
  <p>{page.trap}</p>
  <div class="relatedEntities">
    {#each page.related as name}
      <Button variant="link" icon="arrow" iconPosition="end" data-entity={name}>{$tr('ghost.' + name)}</Button>
    {/each}
  </div>
</div>
<Disclosure id="wikiChecks" open={page.history?.checks}>
  {#snippet heading()}{$tr('wiki.tests_du_carnet')} ({page.tests.length}){/snippet}
  <div class="wchecks">
    {#each page.tests as test (test.id)}
      <Button stacked variant="neutral"
        data-mark={test.id} aria-pressed={test.checked} disabled={test.disabled}>
        <ObservationTags {...test.difficulty} />
        <span>
          {test.checked ? '✓ ' : ''}{test.label}
          <small class="font-medium">{test.scope}</small>
        </span>
      </Button>
      <Button variant="link" class="lessonLink whitespace-normal" data-read={test.id}>{$tr('wiki.guide_pas_a_pas')}</Button>
    {:else}
      <p class="readPara">{$tr('wiki.aucun_test_disponible_avec_ces_filtres')}</p>
    {/each}
  </div>
</Disclosure>
<GhostComparison {page} {compare} />
