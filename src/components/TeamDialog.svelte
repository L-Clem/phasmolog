<script>
  import { translate as tr } from '../i18n/index.js';
  let { team } = $props();
  const flow = $derived(team.flow);
  const pending = $derived(!!flow);
  const host = $derived(flow?.role === 'host');
</script>

<dialog id="peerDialog" aria-labelledby="peerTitle">
  <div class="flex items-center justify-between gap-2 [&>h2]:text-xl">
    <h2 id="peerTitle">{$tr("TeamDialog.partie_en_equipe")}</h2>
    <button id="peerClose" type="button" aria-label="{$tr("TeamDialog.fermer_la_fenetre")}">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M6 6l12 12M6 18L18 6" />
      </svg>
    </button>
  </div>
  <p>{$tr("TeamDialog.partage_le_carnet_en_direct_chaque")}</p>
  <div class="flex flex-wrap items-center gap-2">
    <button
      id="peerInvite"
      type="button"
      hidden={team.guest || pending}
      disabled={pending || team.total >= 3}
    >
      {team.total ? $tr("TeamDialog.inviter_un_autre_joueur") : $tr("TeamDialog.creer_une_invitation")}
    </button>
    <button id="peerJoin" type="button" hidden={team.guest || pending || team.total > 0} disabled={pending}>
      {$tr("TeamDialog.rejoindre_une_partie")}
    </button>
    <button id="peerLeave" type="button" hidden={!team.ready && !team.members.length}>
      {team.guest ? $tr("TeamDialog.quitter_la_partie_partagee") : $tr("TeamDialog.arreter_le_partage")}
    </button>
  </div>
  <p id="peerStatus" role="status"></p>
  <div id="peerExchange" class="mt-3 border-t border-line pt-3" hidden={!pending}>
    <div id="peerOutput" hidden={!flow?.code}>
      <label for="peerCode" id="peerCodeLabel">
        {host ? $tr("TeamDialog.code_d_invitation_a_transmettre") : $tr("TeamDialog.code_de_reponse_a_renvoyer_a")}
      </label>
      <textarea id="peerCode" rows="3" readonly value={flow?.code || ''} spellcheck="false"></textarea>
      <button id="peerCopy" type="button">{$tr("TeamDialog.copier_le_code")}</button>
    </div>
    <form id="peerForm" hidden={flow?.phase !== 'input'}>
      <label for="peerInput" id="peerInputLabel">
        {host ? $tr("TeamDialog.code_de_reponse_recu_du_joueur") : $tr("TeamDialog.code_d_invitation_recu_de_l")}
      </label>
      <textarea id="peerInput" rows="3" required disabled={!!flow?.busy} maxlength="64000" spellcheck="false"
      ></textarea>
      <button id="peerSubmit" type="submit" disabled={!!flow?.busy}>
        {host ? $tr("TeamDialog.connecter_le_joueur") : $tr("TeamDialog.generer_la_reponse")}
      </button>
    </form>
    <button id="peerCancel" type="button">{$tr("TeamDialog.annuler_l_echange")}</button>
  </div>
  <ul id="peerMembers" class="mb-0 ps-5" aria-label="{$tr("TeamDialog.joueurs_connectes")}" hidden={!team.members.length}>
    {#each team.members as number}<li>{$tr("ProfileDialog.joueur")} {number} {$tr("TeamDialog.connecte")}</li>{/each}
  </ul>
</dialog>
