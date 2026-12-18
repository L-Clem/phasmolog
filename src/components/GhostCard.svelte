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
  <div class="reason">{ghost.notes}</div>
  <div class="entityActions @container grid grid-cols-[repeat(2,minmax(0,8rem))] justify-between gap-2 border-t border-line pt-2.5">
    <button
      type="button"
      class="readWiki"
      aria-label="{$tr('GhostCard.ouvrir_la_fiche')} · {$tr('ghost.' + ghost.name)}"
    >
      {$tr('GhostCard.ouvrir_la_fiche')}
      <svg class="@max-[16rem]:hidden" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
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
