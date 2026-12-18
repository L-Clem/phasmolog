<script>
  import Button from './Button.svelte';
  let { id, label } = $props();
  function close(event) {
    event.currentTarget.closest('dialog').close();
  }
</script>

<Button {id} aria-label={label} title={label} icon="close" shape="round" tone="muted" onclick={close} />
