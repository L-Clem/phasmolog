<script lang="ts">
  import { translate as tr } from '../i18n/index.ts';
  import Button from './ui/Button.svelte';
  import RemoveButton from './ui/RemoveButton.svelte';
  let { profiles, onaction } = $props();
</script>

<div id="savedCards" tabindex="-1">
  {#each profiles as profile, index (profile.name)}
    <div class="savedRow">
      <div>
        <strong>{profile.name}</strong>
        {#if profile.active}<b> · {profile.dirty ? $tr('controller.modifie') : $tr('controller.actif')}</b>{/if}
        <p>{profile.summary}</p>
      </div>
      <Button variant="confirm" data-action="load" data-index={index} aria-label="{$tr('controller.charger')} {profile.name}"
        onclick={() => onaction(profile.name, 'load')}>{$tr('controller.charger')}</Button>
      <RemoveButton label="{$tr('Tracker.supprimer')} {profile.name}" data-action="remove" data-index={index}
        onclick={() => onaction(profile.name, 'remove')} />
    </div>
  {:else}
    <div class="noProfiles">{$tr('controller.aucun_profil_enregistre_nomme_les_reglages')}</div>
  {/each}
</div>
