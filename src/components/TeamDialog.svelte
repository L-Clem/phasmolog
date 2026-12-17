<script>
  let { team } = $props();
  const flow = $derived(team.flow);
  const pending = $derived(!!flow);
  const host = $derived(flow?.role === 'host');
</script>

<dialog id="peerDialog" aria-labelledby="peerTitle">
  <div class="peerHeader">
    <h2 id="peerTitle">Partie en équipe</h2>
    <button id="peerClose" type="button" aria-label="Fermer la fenêtre">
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
  <p>Partage le carnet en direct. Chaque joueur peut saisir des indices et des événements.</p>
  <div class="peerActions">
    <button
      id="peerInvite"
      type="button"
      hidden={team.guest || pending}
      disabled={pending || team.total >= 3}
    >
      {team.total ? 'Inviter un autre joueur' : 'Créer une invitation'}
    </button>
    <button id="peerJoin" type="button" hidden={team.guest || pending || team.total > 0} disabled={pending}>
      Rejoindre une partie
    </button>
    <button id="peerLeave" type="button" hidden={!team.ready && !team.members.length}>
      {team.guest ? 'Quitter la partie partagée' : 'Arrêter le partage'}
    </button>
  </div>
  <p id="peerStatus" role="status"></p>
  <div id="peerExchange" hidden={!pending}>
    <div id="peerOutput" hidden={!flow?.code}>
      <label for="peerCode" id="peerCodeLabel">
        {host ? 'Code d’invitation à transmettre' : 'Code de réponse à renvoyer à l’hôte'}
      </label>
      <textarea id="peerCode" rows="3" readonly value={flow?.code || ''} spellcheck="false"></textarea>
      <button id="peerCopy" type="button">Copier le code</button>
    </div>
    <form id="peerForm" hidden={flow?.phase !== 'input'}>
      <label for="peerInput" id="peerInputLabel">
        {host ? 'Code de réponse reçu du joueur' : 'Code d’invitation reçu de l’hôte'}
      </label>
      <textarea id="peerInput" rows="3" required disabled={!!flow?.busy} maxlength="64000" spellcheck="false"
      ></textarea>
      <button id="peerSubmit" type="submit" disabled={!!flow?.busy}>
        {host ? 'Connecter le joueur' : 'Générer la réponse'}
      </button>
    </form>
    <button id="peerCancel" type="button">Annuler l’échange</button>
  </div>
  <ul id="peerMembers" aria-label="Joueurs connectés" hidden={!team.members.length}>
    {#each team.members as number}<li>Joueur {number} connecté</li>{/each}
  </ul>
</dialog>
