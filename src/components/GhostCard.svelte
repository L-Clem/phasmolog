<script>
  import Difficulty from './Difficulty.svelte';
  let { ghost } = $props();
</script>

<article>
  <div class="top">
    <strong>{ghost.name}</strong>{#if ghost.marked}<b>Bon indice</b>{/if}
  </div>
  {#if ghost.proofs.length}<p>
      {#each ghost.proofs as proof}<span class:yes={proof.confirmed}>
          {proof.confirmed ? '✓ ' : ''}{proof.label}
        </span>{/each}
    </p>{/if}
  {#if ghost.info}<div class="meta">{@html ghost.info}</div>{/if}
  <p class="readPara meta">
    {#if ghost.hint}Signe utile : <Difficulty
        expert={ghost.hint.expert}
        filtering={ghost.hint.filtering}
      />{ghost.hint.label}{:else}Aucun test précis avec ces filtres.{/if}
  </p>
  <div class="reason">{ghost.notes}</div>
  <div class="entityActions">
    <button class="readWiki" aria-label="Fiche wiki de {ghost.name}">Ouvrir la fiche</button><button
      type="button"
      class="dismissGhost"
      data-dismiss={ghost.name}
      aria-label="Exclure {ghost.name} du diagnostic"
    >
      <span aria-hidden="true">×</span> Exclure
    </button>
  </div>
</article>
