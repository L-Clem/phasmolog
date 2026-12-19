<script lang="ts">
  import { translate as tr } from '../i18n/index.ts';
  import BehaviorFilters from './BehaviorFilters.svelte';
  import WikiEntry from './WikiEntry.svelte';
  import BehaviorArticle from './BehaviorArticle.svelte';
  import WikiDialog from './ui/WikiDialog.svelte';
  import ExpertFilter from './ui/ExpertFilter.svelte';
  let { onback, expertFilter, lesson, groups } = $props();
</script>

<WikiDialog id="learn" detail={!!lesson} hideTitle={!!lesson}
  title={$tr('BehaviorDialog.wiki_des_comportements')}
  closeLabel={$tr('BehaviorDialog.fermer_le_wiki_des_comportements')} {onback}>
  <div id="learnTools" hidden={!!lesson}>
    <ExpertFilter id="hideWiki" {...expertFilter} />
    <p>
      {$tr("BehaviorDialog.recherche_un_signe_une_entite_ou")}
    </p>
    <input
      type="search"
      id="learnSearch"
      placeholder="{$tr("BehaviorDialog.ex_cri_sel_emf_cachette")}"
      aria-label="{$tr("BehaviorDialog.recherche_dans_le_wiki_des_comportements")}"
    />
    <BehaviorFilters wiki />
    <p id="learnCount" aria-live="polite"></p>
  </div>
  <div id="learnContent">
    {#if lesson}
      <BehaviorArticle {lesson} />
    {:else}
      {#each groups as group (group.category)}
        <h3>{$tr('category.' + group.category)}</h3>
        <div class="learnGrid">
          {#each group.entries as entry (entry.id)}
            <WikiEntry {entry} data-lesson={entry.id} />
          {/each}
        </div>
      {:else}
        <p>{$tr('wiki.aucune_fiche_pour_ces_filtres')}</p>
      {/each}
    {/if}
  </div>
</WikiDialog>
