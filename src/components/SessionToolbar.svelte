<script lang="ts">
  import { translate as tr } from '../i18n/index.ts';
  import Button from './ui/Button.svelte';
  let { clock, locked, onteam, ontoggle, onreset, onsettings } = $props();
  const running = $derived(clock === 'running');
  const label = $derived(running ? $tr('journal.mettre_le_chrono_en_pause')
    : clock === 'paused' ? $tr('journal.reprendre_le_chrono') : $tr('Tracker.demarrer_le_chrono'));
</script>

<div class="peerToolbar">
  <Button id="peerOpen" icon="team" aria-haspopup="dialog" aria-controls="peerDialog"
    label={$tr('TeamDialog.partie_en_equipe')} onclick={onteam} />
  <span id="peerBadge" role="status"></span>
  <Button id="matchToggle" variant={running ? 'confirm' : 'primary'} icon={running ? 'pause' : 'play'}
    label={label} onclick={ontoggle} />
  <Button id="reset" icon="undo" variant="warning" disabled={locked}
    label={$tr('Tracker.nouvelle_enquete')} onclick={onreset} />
  <Button id="openProfiles" icon="settings" aria-haspopup="dialog" aria-controls="profiles"
    label={$tr('App.reglages_contrat')} onclick={onsettings} />
</div>
