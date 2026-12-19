<script lang="ts">
  // Le contrôleur remplit ces régions stables après le montage.
  let { alert = false, ...attributes } = $props();
</script>

<p {...attributes} data-feedback role={alert ? 'alert' : 'status'}></p>
