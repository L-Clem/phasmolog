<script lang="ts">
  import Icon from './Icon.svelte';
  import { tooltip } from './tooltip.ts';

  let {
    children, variant = 'secondary', size = 'md', icon, iconPosition = 'start',
    label, selected, loading = false, disabled = false, fullWidth = false,
    adaptive = false, stacked = false, spread = false, structured = false,
    type = 'button', href, onclick, class: style, ...attributes
  } = $props();

  const square = $derived(!!icon && !children);
  const name = $derived(label || attributes['aria-label']);
  const blocked = $derived(loading || disabled);

  if (import.meta.env.DEV) {
    $effect(() => {
      if (square && !name) throw new Error('An icon button needs a label');
    });
  }

  function activate(event) {
    if (blocked) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onclick?.(event);
  }
</script>

<svelte:element this={href != null ? 'a' : 'button'}
  type={href == null ? type : undefined}
  href={blocked ? undefined : href}
  disabled={href == null ? blocked : undefined}
  role={href != null && blocked ? 'link' : undefined}
  aria-disabled={href != null && blocked ? 'true' : undefined}
  aria-busy={loading || undefined}
  aria-pressed={selected}
  {...attributes}
  aria-label={name}
  onclick={activate}
  use:tooltip={square || (adaptive && icon) ? name || true : undefined}
  data-variant={variant} data-size={size}
  class={['action', style, {
    'action-standard': !structured, 'action-icon': square,
    'action-adaptive': adaptive && icon && children,
    'action-stack': stacked, 'action-spread': spread, 'w-full': fullWidth
  }]}>
  {#if icon}
    <Icon name={icon} class={['action-glyph', iconPosition === 'end' && 'order-last']} />
  {/if}
  {#if adaptive && icon && children}
    <span class="action-label">{@render children()}</span>
  {:else}
    {@render children?.()}
  {/if}
  {#if loading}<Icon name="spinner" class="action-spinner motion-safe:animate-spin" />{/if}
</svelte:element>
