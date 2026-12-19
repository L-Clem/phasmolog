<script lang="ts">
  import Counter from './components/ui/Counter.svelte';
  import Feedback from './components/ui/Feedback.svelte';
  import Button from './components/ui/Button.svelte';
  import Guide from './components/Guide.svelte';
  import MobileNav from './components/MobileNav.svelte';
  import Title from './components/ui/Title.svelte';
  import ExpertFilter from './components/ui/ExpertFilter.svelte';
  import ActiveFilters from './components/ActiveFilters.svelte';
  import { translate as tr } from './i18n/index.ts';
  import { onMount } from 'svelte';
  import { start } from './ui/controller.ts';
  import Evidence from './components/Evidence.svelte';
  import GhostCard from './components/GhostCard.svelte';
  import GhostDialog from './components/GhostDialog.svelte';
  import BehaviorDialog from './components/BehaviorDialog.svelte';
  import RoomDialog from './components/RoomDialog.svelte';
  import ProfileDialog from './components/ProfileDialog.svelte';
  import ReviewDialog from './components/ReviewDialog.svelte';
  import TeamDialog from './components/TeamDialog.svelte';
  import Header from './components/Header.svelte';
  import Tracker from './components/Tracker.svelte';
  import TraitsPanel from './components/TraitsPanel.svelte';

  const view = $state({
    evidence: [], cards: [], traits: [], rows: [], signs: [], exclusions: [], profiles: [],
    panel: 'proof', screen: 'base', guide: {}, directory: [], ghostPage: null, lesson: null, groups: [],
    rewardRows: [], rewardLeads: null, rooms: [], roomId: null, history: [], canUndo: false,
    signals: { checked: [], paused: [] }, favorite: { choices: [], id: 0 },
    entityFrame: null, spatial: {}, trackerOpen: false, newEvent: null, entry: null,
    readings: [], hideExpert: false, clock: 'ready', locked: false,
    monitor:false, hiddenSigns:[], eventConflict:null, review:null, reviewVersion:0, team: { roster: [] }, players: { members: {}, roster: null },
  });
  const expertFilter = $derived({
    checked: view.hideExpert,
    onchange: (checked) => controller.setExpertFilter(checked),
  });
  let controller;
  onMount(() => {
    controller = start(view);
    return controller.destroy;
  });
</script>

<main>
  <a class="skipTo" href="#entryPanel">{$tr("App.aller_a_la_saisie")}</a><a class="skipTo" href="#result">
    {$tr("App.aller_au_diagnostic")}
  </a>
  <div class="col-span-full min-w-0 max-wide:mb-(--gap)">
    <Header onghosts={() => controller.wiki.openWiki()} onbehaviors={() => controller.wiki.openLearn('', '')} />
    <Tracker hiddenSigns={view.hiddenSigns} monitor={view.monitor} conflict={view.eventConflict} onreview={() => controller.openReview()} frame={view.entityFrame} team={view.team} spatial={view.spatial} rooms={view.rooms} players={view.players} onsaveplayers={(draft) => controller.savePlayers(draft)}
      bind:expanded={view.trackerOpen} newEvent={view.newEvent} entry={view.entry}
      onselect={(kind, button) => controller.selectEvent(kind, button)}
      rows={view.rows} clock={view.clock} locked={view.locked}
      onteam={() => controller.openTeam()} ontoggle={() => controller.toggleClock()}
      onsettings={() => controller.openProfiles()} onreset={() => controller.resetRound()} />
  </div>
  <MobileNav count={view.cards.length} onnavigate={(target) => controller.navigate(target)} />
  <div class="flex max-w-full flex-col gap-(--gap) dashboard:grid dashboard:grid-cols-2 dashboard:items-start wide:col-span-full wide:row-start-2 wide:grid-cols-subgrid">
    <div class="frame" id="entryPanel" tabindex="-1" role="region" aria-label="{$tr("App.saisie_des_indices")}">
      <Title icon="filters">{$tr("App.filtres")}
        <Counter id="progress" />
        <Counter id="total" />
      </Title>
      <nav class="mx-(--pad) grid grid-cols-2 gap-2 border-0 bg-surface p-0 shadow-none" aria-label="{$tr("App.observations")}">
        {#each [['proof', 'App.preuves'], ['traits', 'App.comportements']] as [id, label]}
          <Button variant="neutral" class="px-1" selected={view.panel === id} data-panel={id} aria-controls={id}
            onclick={() => view.panel = id}>{$tr(label)}</Button>
        {/each}
      </nav>
      <section id="proof" hidden={view.panel !== 'proof'} aria-label={$tr("App.preuves")}>
        <p id="proofHelp"></p>
        <Button variant="warning" id="clearPaused" hidden>{$tr("App.oublier_les_choix_en_pause")}</Button><Evidence
          rows={view.evidence}
          onproof={(k, v) => controller.proof(k, v)}
        /><Button structured variant="link" id="proofResult" type="button" aria-controls="result">{$tr("App.diagnostic")}</Button>
      </section>
      <TraitsPanel hidden={view.panel !== 'traits'} rows={view.traits} {expertFilter} onobserve={(id, checked) => controller.observe(id, checked)} />
    </div>
    <div id="right">
      <section id="result" tabindex="-1" aria-label="{$tr("App.diagnostic")}">
        <Title icon="results">{$tr("App.diagnostic")}
          <Counter id="count" />
        </Title>
        <ActiveFilters exclusions={view.exclusions} signs={view.signs}
          onrestore={(name) => controller.restore(name)} onuncheck={(id) => controller.uncheck(id)} />
        <Guide guide={view.guide} onanswer={(action) => controller.answer(action)} />
        <Feedback id="notice" />
        <div class="diagnosticTools">
          <Button variant="link" id="matchDiagnostic" type="button" aria-controls="matchTracker" hidden>
            {$tr("App.suivi_de_partie")}
          </Button>
          <Button structured variant="link" id="findRoom" type="button" aria-haspopup="dialog" aria-controls="roomsDialog">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M3 21h18M5 21V4l11-2v19M16 5h3v16m-7-8v1" />
            </svg><span>{$tr("App.piece_favorite")}<small id="roomLine">{$tr("App.localiser_la_piece")}</small></span><b
              aria-hidden="true"
            >
              ›
            </b>
          </Button>
          <ExpertFilter id="hideGuide" {...expertFilter} />
          <Feedback id="levelNote" />
        </div>
      </section>
      <section id="cards" tabindex="-1" aria-label="{$tr("App.fiches_des_entites_compatibles")}">
        <Title icon="folder">{$tr("App.fiches_des_entites")}
        </Title>
        <div id="list">
          {#each view.cards as ghost (ghost.name)}<GhostCard {ghost} />{/each}
        </div>
      </section>
    </div>
  </div>
  <footer>
    <span>{$tr("App.catalogueChecked")}</span>
    <a
      href="https://www.kineticgames.co.uk/news/Phasmophobia%20v0.21.1.0%20-%20Patch%20Notes"
      target="_blank"
      rel="noopener"
    >
      Version 0.21.1.0
    </a>
    <a href="https://www.kineticgames.co.uk/news/phasmophobia-hotfix-v0.21.0.1" target="_blank" rel="noopener">
      {$tr("App.hotfix", { version: '0.21.0.1' })}
    </a>
    <a href="https://davoltamedia.com/en/phasmophobia/ghosts.html" target="_blank" rel="noopener">
      {$tr("App.vitesses_et_preuves_imposees")}
    </a>
    <a href="https://phasmophobia.fandom.com/wiki/Difficulty" target="_blank" rel="noopener">{$tr("App.contrats")}</a>
    <a
      href="https://game.antewise.com/guides/phasmophobia-evidence-cheat-sheet/"
      target="_blank"
      rel="noopener"
    >
      {$tr("App.preuves")}
    </a>
    <a
      href="https://steamcommunity.com/sharedfiles/filedetails/?id=3635613545"
      target="_blank"
      rel="noopener"
    >
      {$tr("App.comportements")}
    </a>
    <a href="https://phasmophobia.wattle.wiki/wiki/Ghost_model" target="_blank" rel="noopener">{$tr("App.sexe")}</a>
  </footer>
</main>
<GhostDialog directory={view.directory} page={view.ghostPage} compare={(a, b) => controller.wiki.compare(a, b)}
  onback={() => controller.wiki.backToGhosts()} />
<BehaviorDialog {expertFilter} lesson={view.lesson} groups={view.groups} onback={() => controller.wiki.backToBehaviors()} />
<RoomDialog signals={view.signals} favorite={view.favorite} readings={view.readings} rooms={view.rooms} roomId={view.roomId}
  history={view.history} canUndo={view.canUndo}
  onremove={(id) => controller.removeRoom(id)} onundo={() => controller.undoPass()} />
<ProfileDialog rewardRows={view.rewardRows} rewardLeads={view.rewardLeads}
  onedit={(key) => controller.editReward(key)} screen={view.screen} onselect={(id) => controller.chooseScreen(id)}
  profiles={view.profiles} onaction={(name, action) => controller.profileAction(name, action)} />
{#if view.review}
  <ReviewDialog source={view.review} changed={view.reviewVersion !== view.review.version} onclose={() => view.review = null} />
{/if}
<TeamDialog onresolve={(id,retry) => controller.resolveConflict(id,retry)} team={view.team} players={view.players} onidentify={(name,id) => controller.identify(name,id)} />
