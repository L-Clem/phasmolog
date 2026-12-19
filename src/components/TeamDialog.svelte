<script>
  import ButtonGroup from './ui/ButtonGroup.svelte';
  import DialogHeader from './ui/DialogHeader.svelte';
  import Button from './ui/Button.svelte';
  import { translate as tr } from '../i18n/index.js';
  let { team } = $props();
  const idle = $derived(!team.code && !team.busy && !team.joining);
</script>

<dialog id="peerDialog" aria-labelledby="peerTitle">
  <DialogHeader titleId="peerTitle" title={$tr('TeamDialog.partie_en_equipe')}
    closeId="peerClose" closeLabel={$tr('TeamDialog.fermer_la_fenetre')} />
  <p>{$tr('TeamDialog.partage_le_carnet_en_direct_chaque')}</p>
  <ButtonGroup aria-labelledby="peerTitle">
    <Button variant="primary" icon="plus" id="peerInvite" hidden={!idle}>{$tr('online.create')}</Button>
    <Button icon="team" id="peerJoin" hidden={!idle}>{$tr('TeamDialog.rejoindre_une_partie')}</Button>
  </ButtonGroup>
  <p id="peerStatus" role="status"></p>
  <div id="peerExchange" class="mt-3 border-t border-line pt-3" hidden={idle}>
    <div id="peerOutput" hidden={!team.code}>
      <label for="peerCode">{$tr('online.code')}</label>
      <input id="peerCode" readonly value={team.code || ''} spellcheck="false" />
      <Button icon="clipboard" id="peerCopy">{$tr('TeamDialog.copier_le_code')}</Button>
    </div>
    <form id="peerForm" hidden={!team.joining}>
      <label for="peerInput">{$tr('online.code')}</label>
      <input id="peerInput" required disabled={!!team.busy} maxlength="8"
        autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="K7MX42QW" />
      <Button variant="confirm" id="peerSubmit" type="submit" loading={!!team.busy}>
        {$tr('TeamDialog.rejoindre_une_partie')}
      </Button>
    </form>
    <Button variant="ghost" id="peerCancel" hidden={!!team.code}>{$tr('online.cancel')}</Button>
    <Button variant="danger" id="peerLeave" hidden={!team.code}>
      {team.guest ? $tr('TeamDialog.quitter_la_partie_partagee') : $tr('TeamDialog.arreter_le_partage')}
    </Button>
  </div>
  <ul id="peerMembers" class="mb-0 mt-3 list-none p-0" aria-label={$tr('TeamDialog.joueurs_connectes')}
    aria-live="polite" hidden={!team.code}>
    {#each team.roster ?? [] as slot (slot.number)}
      {@const status = team.reconnecting && slot.number === team.number ? 'reconnecting' : slot.status}
      <li class="flex flex-wrap justify-between gap-2 py-1">
        <span>
          {slot.number === 1 ? $tr('online.host') : $tr('ProfileDialog.joueur') + ' ' + slot.number}
          {#if slot.number === team.number} · {$tr('online.you')}{/if}
        </span>
        <span class:text-amber={status === 'reconnecting'} class:text-muted={status === 'available'}>
          {$tr('online.' + status)}
        </span>
      </li>
    {/each}
  </ul>
</dialog>
