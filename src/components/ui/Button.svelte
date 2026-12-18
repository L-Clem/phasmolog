<script module>
  const tones = {
    default: 'border-stroke bg-button text-paper enabled:hover:border-chosen enabled:hover:bg-soft enabled:hover:text-chosen',
    primary: 'border-chosen bg-chosen text-on enabled:hover:bg-paper',
    active: 'border-chosen bg-soft text-chosen enabled:hover:brightness-115',
    danger: 'border-danger-line bg-danger text-danger-ink enabled:hover:border-denied enabled:hover:brightness-125',
    warning: 'border-gold/40 bg-gold/10 text-gold enabled:hover:border-gold',
    muted: 'border-stroke bg-ink text-aux enabled:hover:border-chosen enabled:hover:bg-soft',
  };
  const shapes = {
    row: 'min-h-11 rounded-control px-2 py-1 text-detail',
    regular: 'min-h-11 rounded-control px-3 py-2',
    compact: 'min-h-9 rounded-control px-2 py-1 text-detail',
    square: 'min-h-11.5 min-w-11.5 rounded-card p-0',
    round: 'shrink-0 size-11 min-h-11 min-w-11 rounded-full p-0',
  };
</script>

<script>
  import Icon from './Icon.svelte';
  let { children, icon, stacked = false, spread = false, tone = 'default', shape = 'regular', type = 'button',
    class: style, ...attributes } = $props();
</script>

<button {type} {...attributes}
  class={['m-0 inline-flex min-w-0 touch-manipulation gap-1.5 border font-semibold',
    'motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed',
    stacked ? 'flex-col items-start justify-start text-start'
      : spread ? 'items-center justify-between text-start' : 'items-center justify-center',
    tones[tone], shapes[shape], style]}>
  {#if icon}<Icon name={icon} size={shape === 'square' ? 22 : shape === 'round' ? 20 : 16} />{/if}
  {@render children?.()}
</button>
