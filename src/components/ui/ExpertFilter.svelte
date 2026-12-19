<script lang="ts">
  import { translate as tr } from '../../i18n/index.ts';
  let { id, checked, onchange } = $props();
</script>

<label class="levelFilter flex items-center gap-2 text-muted">
  <input type="checkbox" {id} {checked} onchange={(event) => onchange(event.currentTarget.checked)} />
  {$tr('App.masquer_les_comportements_experts')}
</label>
