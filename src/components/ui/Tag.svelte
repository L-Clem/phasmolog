<script module>
  const tones = {
    filter: 'signTag border-sky-400/50 bg-sky-400/10 text-sky-200',
    normal: 'difficulty border-mint/45 bg-soft text-mint',
    expert: 'difficulty expert border-gold/45 bg-gold/10 text-gold',
  };
</script>

<script lang="ts">
  let { children, kind = 'proof', confirmed = false } = $props();
</script>

{#if kind === 'proof'}
  <span class:yes={confirmed} class="proof-chip inline-block rounded-tag">{confirmed ? '✓ ' : ''}{@render children()}</span>
{:else}
  <b class={['my-0.5 me-1.5 inline-block rounded-tag border px-1.5 py-px align-middle font-mono text-caption leading-normal font-semibold tracking-normal', tones[kind]]}>
    {@render children()}
  </b>
{/if}
