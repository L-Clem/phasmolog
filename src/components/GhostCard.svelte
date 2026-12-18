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
  {#if ghost.hint}
    <dl class="ghostHint">
      <dt>
        {$tr("GhostCard.signe_utile")}
        <Difficulty expert={ghost.hint.expert} filtering={ghost.hint.filtering} />
      </dt>
      <dd>{ghost.hint.label}</dd>
    </dl>
  {:else}
    <p class="readPara meta">{$tr("GhostCard.aucun_test_precis_avec_ces_filtres")}</p>
  {/if}
  <div class="reason">{ghost.notes}</div>
  <div class="entityActions">
    <button
      type="button"
      class="readWiki"
      aria-label="{$tr('GhostCard.ouvrir_la_fiche')} · {$tr('ghost.' + ghost.name)}"
    >
      {$tr('GhostCard.ouvrir_la_fiche')}
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 8h10m-5-5 5 5-5 5" />
      </svg>
    </button>
    <button
      type="button"
      class="dismissGhost"
      data-dismiss={ghost.name}
      aria-label="{$tr("GhostCard.exclure")} {$tr('ghost.' + ghost.name)} {$tr("GhostCard.du_diagnostic")}"
    >
      <span aria-hidden="true">×</span> {$tr("GhostCard.exclure")}
    </button>
  </div>
</article>

<style>
  .ghostHint {
    margin: 0;
    padding-inline-start: 0.625rem;
    border-inline-start: 2px solid #538d83;
    font-size: 0.875rem;
    line-height: 1.45;
  }
  dt {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem;
    color: var(--mint);
    font-weight: 600;
  }
  dt :global(.difficulty), dt :global(.signTag) {
    margin: 0;
    padding: 0 4px;
    font-size: 0.75rem;
    line-height: 1.35;
  }
  dd {
    margin: 0.2rem 0 0;
    color: var(--muted);
  }
</style>
