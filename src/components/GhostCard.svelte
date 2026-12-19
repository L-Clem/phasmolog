<script>
  import Paragraphs from './ui/Paragraphs.svelte';
  import Tag from './ui/Tag.svelte';
  import Button from './ui/Button.svelte';
  import { translate as tr } from '../i18n/index.js';
  import Difficulty from './Difficulty.svelte';
  let { ghost } = $props();
</script>

<article>
  <div class="top">
    <strong>{$tr('ghost.' + ghost.name)}</strong>{#if ghost.marked}<b>{$tr("GhostCard.bon_indice")}</b>{/if}
  </div>
  {#if ghost.proofs.length}<p>
      {#each ghost.proofs as proof}<Tag confirmed={proof.confirmed}>{proof.label}</Tag>{/each}
    </p>{/if}
  {#if ghost.info.length}<div class="meta"><Paragraphs lines={ghost.info} /></div>{/if}
  {#if ghost.hint}
    <dl class="m-0 border-s-2 border-hint ps-2.5 text-sm/normal">
      <dt class="flex flex-wrap items-center gap-1.5 font-semibold text-mint [&_b]:m-0 [&_b]:px-1 [&_b]:py-0 [&_b]:text-xs">
        {$tr("GhostCard.signe_utile")}
        <Difficulty expert={ghost.hint.expert} filtering={ghost.hint.filtering} />
      </dt>
      <dd class="m-0 mt-1 text-muted">{ghost.hint.label}</dd>
    </dl>
  {:else}
    <p class="readPara meta">{$tr("GhostCard.aucun_test_precis_avec_ces_filtres")}</p>
  {/if}
  {#if ghost.combinations.length}
    <details class="disclosure">
      <summary>{$tr('trace.combinations')} · {ghost.combinations.length}</summary>
      {#each ghost.combinations as combination}<p>{combination}</p>{/each}
    </details>
  {/if}
  <div class="reason">{ghost.notes}</div>
  <div class="entityActions @container flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
    <Button
      type="button"
      variant="link" icon="arrow" iconPosition="end" class="readWiki px-2.5 @max-[16rem]:[&_svg]:hidden"
      aria-label="{$tr('GhostCard.ouvrir_la_fiche')} · {$tr('ghost.' + ghost.name)}"
    >
      {$tr('GhostCard.ouvrir_la_fiche')}
    </Button>
    <Button variant="exclude" icon="close"
      type="button"
      class="dismissGhost px-2.5 @max-[16rem]:[&_svg]:hidden"
      data-dismiss={ghost.name}
      label="{$tr("GhostCard.exclure")} {$tr('ghost.' + ghost.name)} {$tr("GhostCard.du_diagnostic")}"
    >
      {$tr("GhostCard.exclure")}
    </Button>
  </div>
</article>
