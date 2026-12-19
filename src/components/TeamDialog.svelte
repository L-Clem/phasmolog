<script lang="ts">
  import Feedback from './ui/Feedback.svelte';
  import ButtonGroup from './ui/ButtonGroup.svelte';
  import DialogHeader from './ui/DialogHeader.svelte';
  import Button from './ui/Button.svelte';
  import { translate as tr } from '../i18n/index.ts';
  import { fieldLabel, formatValue, differences } from '../ui/review.ts';
  let failed = $state(null);
  let { team, players, onidentify, onresolve } = $props();
  const me = $derived(team.roster?.find(slot => slot.number === team.number)?.identity);
  function identify(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onidentify(data.get('name').trim(), Number(data.get('player')) || null);
  }
  const idle = $derived(!team.code && !team.busy && !team.joining);
</script>

<dialog id="peerDialog" aria-labelledby="peerTitle">
  <DialogHeader class="teamHeader" titleId="peerTitle" title={$tr('TeamDialog.partie_en_equipe')}
    closeId="peerClose" closeLabel={$tr('TeamDialog.fermer_la_fenetre')} />
  <p>{$tr('TeamDialog.partage_le_carnet_en_direct_chaque')}</p>
  <ButtonGroup aria-labelledby="peerTitle">
    <Button variant="primary" icon="plus" id="peerInvite" hidden={!idle}>{$tr('online.create')}</Button>
    <Button icon="team" id="peerJoin" hidden={!idle}>{$tr('TeamDialog.rejoindre_une_partie')}</Button>
  </ButtonGroup>
  <Feedback id="peerStatus" />
  {#each team.conflicts ?? [] as item (item.id)}
    <section class="reviewConflict" aria-label={$tr('controller.conflit')}>
      <strong class="text-amber">{$tr('controller.conflit')} · {fieldLabel(item.group,item.key,$tr)}</strong>
      {#each ['from','shared','mine'] as side}
        <p><b>{$tr('review.'+side)}</b> · {formatValue(item.group,item[side],$tr)}</p>
      {/each}
      {#each differences(item.shared,item.mine,$tr) as line}<p>{line}</p>{/each}
      <div class="flex flex-wrap gap-2">
        {#each [false,true] as retry}
          <Button data-retry={String(retry)} variant={retry ? 'warning':'neutral'}
            class="whitespace-normal" disabled={team.syncing || team.reconnecting}
            onclick={() => failed=onresolve(item.id,retry) ? null : item.id}>
            {$tr(retry ? 'review.retry' : 'review.keep')}
          </Button>
        {/each}
      </div>
      {#if failed === item.id}<p role="alert">{$tr('review.failed')}</p>{/if}
    </section>
  {/each}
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
  {#if team.code}
    {#key JSON.stringify(me)}
      <form class="identityForm" onsubmit={identify}>
        <label>{$tr('players.alias')}
          <input id="peerName" name="name" maxlength="24" autocomplete="off" value={me?.name || ''} />
        </label>
        <label>{$tr('players.link')}
          <select id="peerPlayer" name="player">
            <option value="0" selected={!me?.player}>{$tr('players.none')}</option>
            {#each [1,2,3,4] as id}
              <option value={id} selected={me?.player === id}
                disabled={team.roster.some(s => s.number !== team.number && s.identity?.player === id)}>
                {$tr('players.short')}{id} {players.members[id]?.name || ''}
              </option>
            {/each}
          </select>
        </label>
        <Button type="submit" id="peerIdentify" variant="confirm" disabled={team.reconnecting || team.syncing}>
          {$tr('ProfileDialog.enregistrer')}
        </Button>
        <p>{$tr('players.linkHelp')}</p>
      </form>
    {/key}
  {/if}
  <ul id="peerMembers" class="mb-0 mt-3 list-none p-0" aria-label={$tr('TeamDialog.joueurs_connectes')}
    aria-live="polite" hidden={!team.code}>
    {#each team.roster ?? [] as slot (slot.number)}
      {@const status = team.reconnecting && slot.number === team.number ? 'reconnecting' : slot.status}
      <li data-state={status}>
        <span>
          {slot.number === 1 ? $tr('online.host') : $tr('players.seat') + ' ' + slot.number}
          {#if slot.identity?.name} · {slot.identity.name}{/if}
          {#if slot.identity?.player} → {$tr('players.short')}{slot.identity.player}{/if}
          {#if slot.number === team.number} · {$tr('online.you')}{/if}
        </span>
        <span class="presence">
          {$tr('online.' + status)}
        </span>
      </li>
    {/each}
  </ul>
</dialog>
