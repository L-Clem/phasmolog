<script lang="ts">
  import Paragraphs from './ui/Paragraphs.svelte';
  import { translate as tr } from '../i18n/index.ts';
  import Difficulty from './Difficulty.svelte';
  import Button from './ui/Button.svelte';
  import Title from './ui/Title.svelte';
  import Tag from './ui/Tag.svelte';
  let { lesson } = $props();
</script>

<div class="whero">
  <small class="uppercase">{$tr('category.' + lesson.category)}</small>
  <Title><Difficulty {...lesson.difficulty} />{lesson.title}</Title>
  <Paragraphs lines={lesson.description} />
  <div class="wchips">{#each lesson.types as name}<Tag>{$tr('ghost.' + name)}</Tag>{/each}</div>
  <Paragraphs lines={lesson.caption} />
</div>
<h3>{$tr('wiki.materiel')}</h3>
<Paragraphs lines={lesson.kit} />
<h3>{$tr('wiki.etapes')}</h3>
<Paragraphs lines={lesson.test} />
<div class="pitfalls"><h3>{$tr('wiki.attention')}</h3><Paragraphs lines={lesson.trap} /></div>
<h3>{$tr('wiki.dans_ton_enquete')}</h3>
<Paragraphs lines={lesson.scope} />
{#if lesson.mimic}<p class="readPara">{$tr('wiki.le_mimic_peut_imiter_ce_signe')}</p>{/if}
<Button id="learnToggle" hidden={lesson.hideToggle} variant={lesson.checked ? "exclude" : "confirm"} icon={lesson.checked ? "close" : "plus"} class="whitespace-normal" disabled={lesson.disabled}>
  {lesson.checked ? $tr('wiki.retirer_cette_observation') : $tr('wiki.ajouter_aux_observations')}
</Button>
<h3>{$tr('wiki.entites_liees')}</h3>
<div class="wtools">
  {#each lesson.types as name}<Button variant="link" icon="arrow" iconPosition="end" data-open={name}>{$tr('ghost.' + name)}</Button>{/each}
</div>
{#if lesson.related.length}
  <h3>{$tr('wiki.tests_proches')}</h3>
  <div class="wtools">
    {#each lesson.related as link}<Button variant="link" class="whitespace-normal" data-lesson={link.id}>{link.title}</Button>{/each}
  </div>
{/if}
