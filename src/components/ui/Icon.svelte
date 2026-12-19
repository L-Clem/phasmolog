<script module>
  const paths = {
    back: 'M20 12H4m7-7-7 7 7 7',
    up: 'M12 20V4m-7 7 7-7 7 7',
    check: 'M4 12l5 5L20 6',
    plus: 'M5 12h14M12 5v14',
    edit: 'M4 16 16 4l4 4L8 20H4zM14 6l4 4',
    spinner: 'M21 12a9 9 0 1 1-9-9',
    clipboard: 'M8 4H5v17h14V4h-3M8 3h8v4H8zM9 12h6m-6 4h4',
    player: 'M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2',
    ghost: 'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3-4 3ZM9 9v2m6-2v2',
    learn: 'M2 12Q12 -3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    traits: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    retry: 'M3 12a9 9 0 1 0 2.4-6.2M3 4v6h6',
    close: 'M6 6l12 12M6 18L18 6',
    trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    undo: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
    team: 'M15 20v-2a6 5 0 0 0-12 0v2M12.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7m1 3q4 1 4 5',
    settings: 'M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10',
    play: 'M6 4.8a1.5 1.5 0 0 1 2.26-1.3l12 7.2a1.5 1.5 0 0 1 0 2.6l-12 7.2A1.5 1.5 0 0 1 6 19.2Z',
    pause: 'M5 4h5v16H5zM14 4h5v16h-5z',
    book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
    pulse: 'M2 12h5l3-9 4 18 3-9h5',
    filters: 'M3 4h18l-7 8v6l-4 2v-8z',
    results: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M15.2 15.2 21 21M8 10.5h5M10.5 8v5',
    folder: 'M3 5h7l3 3h8v12H3zM3 11h18',
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    clock: 'M9 2h6m-3 0v3m6 2 2-2M12 9v4l3 2M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  };
</script>

<script lang="ts">
  let { name, size = 18, class: style } = $props();
  const solid = $derived(name === 'play' || name === 'pause');
</script>

<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
  class={['pointer-events-none shrink-0', style]} fill={solid ? 'currentColor' : 'none'}
  stroke={solid ? 'none' : 'currentColor'} stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d={paths[name]} />
  {#if name === 'settings'}
    <circle cx="8" cy="6" r="2" /><circle cx="16" cy="12" r="2" /><circle cx="10" cy="18" r="2" />
  {/if}
</svg>
