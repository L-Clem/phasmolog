<script lang="ts">
  import Button from './Button.svelte';
  let { id, label } = $props();
  function close(event) {
    event.currentTarget.closest('dialog').close();
  }
</script>

<Button {id} {label} icon="close" variant="ghost" onclick={close} />
