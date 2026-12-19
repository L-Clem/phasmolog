<script>
  let { children, heading, ...attributes } = $props();
</script>

<details {...attributes} class={['disclosure', attributes.class]}>
  <summary>{@render heading()}</summary>
  {@render children()}
</details>
