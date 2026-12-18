<script>
  import { translate as tr } from '../i18n/index.js';
  import Button from './ui/Button.svelte';
  let { clock, locked, onteam, ontoggle, onreset, onsettings } = $props();
  const running = $derived(clock === 'running');
  const label = $derived(running ? $tr('journal.mettre_le_chrono_en_pause')
    : clock === 'paused' ? $tr('journal.reprendre_le_chrono') : $tr('Tracker.demarrer_le_chrono'));
</script>

<div class="peerToolbar">
  <Button id="peerOpen" shape="square" icon="team" aria-haspopup="dialog" aria-controls="peerDialog"
    aria-label={$tr('TeamDialog.partie_en_equipe')} title={$tr('TeamDialog.partie_en_equipe')} onclick={onteam} />
  <span id="peerBadge" role="status"></span>
  <Button id="matchToggle" shape="square" tone={running ? 'active' : 'primary'} icon={running ? 'pause' : 'play'}
    aria-label={label} title={label} onclick={ontoggle} />
  <Button id="reset" shape="square" icon="undo" tone="warning" disabled={locked}
    aria-label={$tr('Tracker.nouvelle_enquete')} title={$tr('Tracker.nouvelle_enquete')} onclick={onreset} />
  <Button id="openProfiles" shape="square" icon="settings" aria-haspopup="dialog" aria-controls="profiles"
    aria-label={$tr('App.reglages_contrat')} title={$tr('App.reglages_contrat')} onclick={onsettings} />
</div>
