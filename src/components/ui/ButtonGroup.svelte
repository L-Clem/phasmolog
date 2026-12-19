<script lang="ts">
  let { children, class: style, ...attributes } = $props();
</script>

<div role="group" {...attributes} class={['@container flex flex-wrap items-center gap-2', style]}>
  {@render children()}
</div>
