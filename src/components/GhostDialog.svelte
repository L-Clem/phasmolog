<script lang="ts">
  import { translate as tr } from '../i18n/index.ts';
  import WikiEntry from './WikiEntry.svelte';
  import GhostArticle from './GhostArticle.svelte';
  import WikiDialog from './ui/WikiDialog.svelte';
  let { onback, directory, page, compare } = $props();
</script>

<WikiDialog id="wiki" detail={!!page}
  title={page ? $tr('ghost.' + page.name) : $tr('GhostDialog.wiki_des_entites')}
  closeLabel={$tr('GhostDialog.fermer_le_wiki_des_entites')} {onback}>
  <div id="wikiIndex" hidden={!!page}>
    <input
      type="search"
      id="wikiQuery"
      aria-label="{$tr("GhostDialog.recherche_dans_le_wiki")}"
      placeholder="{$tr("GhostDialog.nom_preuve_ou_comportement")}"
    />
    <div id="directory">
      {#each directory as entry (entry.name)}
        <WikiEntry {entry} data-entity={entry.name} />
      {:else}
        <p>{$tr('wiki.aucune_fiche_trouvee')}</p>
      {/each}
    </div>
  </div>
  <div id="wikiBody" hidden={!page}>
    {#if page}{#key page}<GhostArticle {page} {compare} />{/key}{/if}
  </div>
  <footer>
    {$tr("GhostDialog.vitesses_des_fiches_ajustees_au_contrat")} <a
      href="https://steamcommunity.com/sharedfiles/filedetails/?id=3635613545"
      target="_blank"
      rel="noopener"
    >
      {$tr("GhostDialog.guide_des_mecaniques")}
    </a>
    ·
    <a href="https://www.phasmophobia-fr.com/les-entites/" target="_blank" rel="noopener">
      {$tr("GhostDialog.phasmophobia_fr")}
    </a>
  </footer>
</WikiDialog>
