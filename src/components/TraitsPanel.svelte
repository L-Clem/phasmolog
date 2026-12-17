<script>
  import { checks } from '../domain/catalog.js';
  import Difficulty from './Difficulty.svelte';
  let { rows } = $props();
  const groups = [...new Set(checks.map((x) => x.cat))];
</script>

<section hidden id="traits" tabindex="-1">
  <div class="top">
    <h2>Comportements</h2>
    <b id="total"></b>
  </div>
  <p>
    Les signes « Filtrant » écartent les entités incompatibles. Coche-les seulement si le test est confirmé.
    Les autres indices ajustent le classement.
  </p>
  <label class="levelFilter"><input type="checkbox" id="hideList" />Masquer les comportements experts</label>
  <p>
    <strong>Normal</strong> : tu le vois ou l’entends directement.<br /><strong>Expert</strong> : il faut mesurer,
    chronométrer ou comparer plusieurs chasses.
  </p>
  <button id="learnTab">Wiki des comportements</button><select id="scope" aria-label="Périmètre des tests">
    <option value="">Pistes restantes</option><option value="all">Tous les tests</option><option
      value="picked"
    >
      Observations cochées
    </option>
  </select><select id="groupCheck" aria-label="Catégorie de comportement">
    <option value="">Tous les thèmes</option>{#each groups as group}<option>{group}</option>{/each}
  </select><input
    type="search"
    id="search"
    placeholder="Ex. Aswang, cachette, téléportation…"
    aria-label="Filtrer les comportements"
  />
  <p id="obsHint" aria-live="polite"></p>
  <p hidden id="empty">Aucun comportement trouvé.</p>
  <div id="obs" class="obs">
    {#each rows as row, i}
      {@const check = checks[i]}
      <div class="traitRow" hidden={!row.show}>
        <label>
          <input type="checkbox" value={i} checked={row.checked} disabled={row.disabled} /><span>
            <Difficulty expert={check.expert} filtering={row.filtering} />{check.label}<small>
              {row.detail}
            </small>
          </span>
        </label><button data-lesson={check.id} aria-label="Fiche · {check.label}">Fiche</button>
      </div>
    {/each}
  </div>
</section>
