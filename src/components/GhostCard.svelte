<script>
  import { translate as tr } from '../i18n/index.js';
  import Difficulty from './Difficulty.svelte';
  let { ghost } = $props();
</script>

<article>
  <div class="top">
    <strong>{$tr('ghost.' + ghost.name)}</strong>{#if ghost.marked}<b>{$tr("GhostCard.bon_indice")}</b>{/if}
  </div>
  {#if ghost.proofs.length}<p>
      {#each ghost.proofs as proof}<span class:yes={proof.confirmed}>
          {proof.confirmed ? '✓ ' : ''}{proof.label}
        </span>{/each}
    </p>{/if}
  {#if ghost.info}<div class="meta">{@html ghost.info}</div>{/if}
  <p class="readPara meta">
    {#if ghost.hint}{$tr("GhostCard.signe_utile")} <Difficulty
        expert={ghost.hint.expert}
        filtering={ghost.hint.filtering}
      />{ghost.hint.label}{:else}{$tr("GhostCard.aucun_test_precis_avec_ces_filtres")}{/if}
  </p>
  <div class="reason">{ghost.notes}</div>
  <div class="entityActions">
    <button class="readWiki" aria-label="{$tr("GhostCard.fiche_wiki_de")} {$tr('ghost.' + ghost.name)}">{$tr("GhostCard.ouvrir_la_fiche")}</button><button
      type="button"
      class="dismissGhost"
      data-dismiss={ghost.name}
      aria-label="{$tr("GhostCard.exclure")} {$tr('ghost.' + ghost.name)} {$tr("GhostCard.du_diagnostic")}"
    >
      <span aria-hidden="true">×</span> {$tr("GhostCard.exclure")}
    </button>
  </div>
</article>
