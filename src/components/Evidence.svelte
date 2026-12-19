<script lang="ts">
  import ToggleButton from './ui/ToggleButton.svelte';
  import { translate as tr } from '../i18n/index.ts';
  let { rows, onproof } = $props();
  const icons = {
    e: 'M2 12h4l3 -8 5 16 3 -8h5',
    u: 'M4 13V8a1.5 1.5 0 0 1 3 0v4 -7a1.5 1.5 0 0 1 3 0v6 -8a1.5 1.5 0 0 1 3 0v8 -6a1.5 1.5 0 0 1 3 0v9l3 -3q4 -1 2 3l-5 7H8Z',
    o: 'M19 12a7 7 0 1 1 -14 0 7 7 0 1 1 14 0M3 4h1m15 16h1M9 11l2 -2',
    s: 'M5 8h14v13H5zM8 8l8 -6M9 12h6m-6 4h1m3 0h2',
    w: 'M3 5q4 -2 9 1 5 -3 9 -1v15q-4 -2 -9 0 -5 -2 -9 0ZM12 6v14',
    f: 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3 -3M9 20l3 -3 3 3',
    d: 'M5 5h.2M12 5h.2M19 5h.2M5 12h.2M12 12h.2M19 12h.2M5 19h.2M12 19h.2M19 19h.2',
  };
</script>

<div id="ev">
  {#each rows as row (row.k)}
    {@const k = row.k}
    <div class="row" hidden={!row.show}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width={k === 'd' ? 3.2 : 1.75}
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d={icons[k]} />
      </svg>
      <span>{$tr('evidence.' + k)}</span>
      {#each [1, -1] as v}
        {@const label = v === 1 ? $tr("Evidence.vue") : $tr("Evidence.exclue")}
        {@const disabled = !row.show || !(v === 1 ? row.yes : row.no)}
        <ToggleButton
          variant={v === 1 ? "select" : "exclude"}
          class="w-full gap-1 self-stretch px-0.5"
          aria-label={label + ' · ' + $tr('evidence.' + k)}
          data-k={k}
          data-v={v}
          selected={row.selected === v}
          {disabled}
          title={disabled ? $tr("Evidence.ce_choix_ne_laisserait_aucune_combinaison") : ''}
          onchange={() => onproof(k, v)}
        >
          {#if row.selected === v}{v === 1 ? '✓' : '×'}{/if} {label}
        </ToggleButton>
      {/each}
    </div>
  {/each}
</div>
