import { tr, ghostName, locale, decimal, language } from '../i18n/index.js';
import { setupWiki } from './wiki.js';
import { setupRooms } from './rooms.js';
import { setupJournal } from './journal.js';
import { E, checks, lookup, lessons, keys } from '../domain/catalog.js';
import { createInvestigation } from '../domain/investigation.js';
import { createSession } from '../rtc/session.js';
import { settings, storeKey, rewardFor } from '../domain/contracts.js';
import { flushSync } from 'svelte';
const $ = (id) => document.getElementById(id);
const val = (id) => $(id).value;

export function start(view) {
  function plainRead(t) {
    let s = String(t ?? '').trim();
    if (!s) return [];
    s = s
      .replace(/santé mentale/gi, tr('controller.sanite'))
      .replace(/officielle disponible/gi, tr('controller.officielle_libre'))
      .replace(/hors chasse et manifestation/gi, tr('controller.hors_chasse'));
    const bits = s.includes('§') ? s.split('§') : s.split(/(?<=[.!?])\s+/);
    const paras = [];
    let buf = '';
    for (const bit of bits) {
      const p = bit.trim();
      if (!p) continue;
      if (buf && buf.length + p.length > 125) {
        paras.push(buf);
        buf = p;
      } else buf = buf ? buf + ' ' + p : p;
    }
    if (buf) paras.push(buf);
    return paras;
  }
  let states = {},
    seen = new Set();
  const dismissedGhosts = new Set();
  const rules = createInvestigation({
    val,
    checked: (id) => $(id).checked,
    seen,
    dismissedGhosts,
    get states() {
      return states;
    },
    get match() {
      return journal.match;
    },
    get hideExpert() {
      return view.hideExpert;
    },
  });
  const {
    allowed,
    decisive,
    needProof,
    signRules,
    signPool,
    signCaption,
    blockReason,
    selectedChecks,
    related,
    marked,

    rank,
    candidates,
    remaining,
    activePicks,
    proofActions,
    scopeFor,
    canMark,
    favoriteFilter,
    favoriteSubset,
    matchOrdered,
    matchCriteria,
    matchFilterPool,
    mult,
    isFriendly,
    target,
    fmt,
  } = rules;
  try {
    view.hideExpert = localStorage.getItem('phasmo.hideExpert') === '1';
  } catch {}
  function difficulty(check) {
    return { expert: check.expert, filtering: decisive(check) || check.id === 'move' };
  }
  function renderSigns() {
    view.signs = [...seen].map((id) => lookup.get(id)).filter(decisive).map((x) => {
      const reason = blockReason(x.id);
      return {
        id: x.id,
        title: lessons.get(x.id).title,
        caption: reason ? tr('controller.en_pause') + ' ' + reason : signCaption(x),
      };
    });
  }
  function uncheck(id) {
    seen.delete(id);
    skip.delete('check:' + id);
    trail.length = 0;
    draw();
  }
  function setExpertFilter(checked) {
    view.hideExpert = checked;
    try {
      localStorage.setItem('phasmo.hideExpert', checked ? '1' : '0');
    } catch {}
    draw();
    filter();
    if (wiki.learn.open && !wiki.lessonId) wiki.lessonIndex();
  }
  function paintExclusions() {
    view.exclusions = [...dismissedGhosts];
  }
  function restore(name) {
    if (name) dismissedGhosts.delete(name);
    else dismissedGhosts.clear();
    draw();
    moveFocus('result');
  }
  function mindPercent(x) {
    return x === null ? '—' : Number(x.toFixed(2)).toLocaleString(locale()) + ' %';
  }
  for (let id of ['sex', 'factor', 'moon'])
    $(id).oninput = () => {
      if (id === 'sex') trail.length = 0;
      if (id === 'factor' || (id === 'moon' && $('mode').selectedIndex === 5)) changed();

      draw();
    };
  const norm = (t) =>
    t
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  $('obs').onchange = (e) => {
    let x = checks[e.target.value],
      id = x.id;
    if (e.target.checked && !canMark(x, activePicks())) {
      e.target.checked = false;
      return;
    }
    trail.length = 0;
    skip.delete('check:' + id);
    if (e.target.checked) seen.add(id);
    else seen.delete(id);
    draw();
  };
  function showRow(x, a, mode, cat, q) {
    return (
      allowed(x) &&
      (!cat || cat === x.cat) &&
      wiki.searchCheck(x, q) &&
      (mode === 'picked' ? seen.has(x.id) : mode === 'all' || !a.reason)
    );
  }
  function updateGroups(id, all) {
    let groups = new Set(all.map((x) => x.cat));
    for (let opt of $(id).options || []) {
      opt.hidden = opt.disabled = !!opt.value && !groups.has(opt.value);
    }
    if (val(id) && !groups.has(val(id))) $(id).value = '';
  }
  function filter(reset = true) {
    let found = 0,
      group = val('groupCheck'),
      s = val('search'),
      mode = val('scope'),
      r = activePicks(),
      outside = 0;
    updateGroups(
      'groupCheck',
      checks.filter((x) => showRow(x, scopeFor(x, r), mode, '', '')),
    );
    group = val('groupCheck');
    view.traits = checks.map((x) => {
      const checked = seen.has(x.id),
        a = scopeFor(x, r),
        show = showRow(x, a, mode, group, s);
      if (checked && a.reason) outside++;
      if (show) found++;
      return {
        checked,
        show,
        disabled: !checked && !!(blockReason(x.id) || (a.reason && !a.mimic)),
        filtering: difficulty(x).filtering,
        detail:
          a.reason || checked || decisive(x)
            ? wiki.scopeText(x, a)
            : mode
              ? ''
              : a.direct.map(ghostName).join(' · '),
      };
    });
    $('obsHint').textContent =
      found +
      (' ' + tr('controller.tests_affiches')) +
      hiddenNote() +
      (outside ? ' · ' + outside + (' ' + tr('controller.observation_s_cochee_s_hors_filtre')) : '') +
      (r.some((g) => g.name === 'Le Mimic')
        ? ' ' + tr('controller.imitations_du_mimic_a_verifier_dans')
        : '');
    if (reset) $('obs').scrollTop = 0;
    $('empty').hidden = !!found;
  }
  $('scope').onchange = $('groupCheck').onchange = $('search').oninput = () => filter();
  $('mode').onchange = () => {
    resetGuide();
    let i = $('mode').selectedIndex;
    if (i < 5) {
      $('factor').value = 100;
      $('moon').checked = false;
      current = '';
      dirty = false;
      pending = '';
      $('nickname').value = '';
      for (let id of settings.map((x) => x[0])) $(id).value = '';
      refresh('');
      info('');
      preset(i);
    }
    updateBar();
    draw();
  };
  $('limit').onchange = () => {
    resetGuide();
    changed();
    draw();
  };
  $('proofResult').onclick = () => moveFocus('result');
  function resetRound() {
    if (session.visiting) return;
    if (!confirm(tr('controller.commencer_une_nouvelle_enquete_les_indices'))) return;
    peerResetRound();
    dismissedGhosts.clear();
    rooms.resetRooms();
    journal.matchReset();
    resetGuide();
    view.panel = 'proof';
    states = {};
    held = {};
    contractSignature = '';
    seen.clear();
    $('sex').selectedIndex = 0;
    if ($('mode').selectedIndex !== 5) $('moon').checked = false;

    $('search').value = '';
    $('scope').value = '';
    $('groupCheck').value = '';
    filter();
    draw();
  }
  const skip = new Set(),
    trail = [];
  function resetGuide() {
    skip.clear();
    trail.length = 0;
  }
  function hiddenNote() {
    let n = view.hideExpert ? checks.filter((x) => x.expert && seen.has(x.id)).length : 0;
    return n ? ' · ' + tr('hiddenCount', { count: n }) : '';
  }
  function showGuide(r) {
    $('levelNote').textContent = hiddenNote().slice(3);
    const q = rules.nextQuestionFor(r, { skip, rooms });
    const lesson = q?.[0].startsWith('check:') ? q[0].slice(6) : null;
    const check = lesson && lookup.get(lesson);
    view.guide = {
      question: q && {
        key: q[0], title: q[1], help: q[2], buttons: q[3], lesson,
        difficulty: check && difficulty(check),
      },
      showTraits: !q && r.length > 1,
      hideExpert: view.hideExpert,
      retry: skip.size > 0 && r.length > 1,
      undo: trail.length > 0,
    };
  }
  function answer({ q, a, action, id }) {
    if (action === 'learn') {
      wiki.openLearn(id);
      return;
    }
    if (action === 'traits') {
      $('scope').value = '';
      $('groupCheck').value = '';
      $('search').value = '';
      filter();
      view.panel = 'traits';
      flushSync();
      moveFocus('search');
      return;
    }
    if (action === 'retry') {
      resetGuide();
    } else if (action === 'undo') {
      let undo = trail.pop();
      if (undo) undo();
    } else if (a === 'skip' || (a === 'no' && q?.startsWith('check:'))) {
      skip.add(q);
      trail.push(() => skip.delete(q));
    } else if (q?.startsWith('check:')) {
      let id = q.slice(6);
      if (scopeFor(lookup.get(id), activePicks()).reason) return;
      seen.add(id);
      trail.push(() => seen.delete(id));
    } else if (q === 'sex') {
      const old = val(q);
      $(q).value = a;
      trail.push(() => { $(q).value = old; });
    }
    draw();
    flushSync();
    moveFocus($('guide').hidden ? 'result' : 'guide');
  }
  let held = {},
    contractSignature = '';
  function syncEvidence() {
    let n = +val('limit'),
      signature = [n, target(), val('sex')].join('|');
    if (signature === contractSignature) return;
    contractSignature = signature;
    let base = candidates(n, {});
    if (!base.length) return;
    const { next, paused } = rules.restoreProofs(n, states, held, base);
    if (Object.keys(paused).length || Object.keys(held).length) trail.length = 0;
    held = paused;
    states = next;
  }
  function setProof(k, v) {
    let a = proofActions(+val('limit'), k);
    if (!a.show || !(v === 1 ? a.yes : a.no)) return false;
    delete held[k];
    if (states[k] === v) delete states[k];
    else states[k] = v;
    return true;
  }
  function showEvidence(n, r) {
    let available = Object.fromEntries(keys.map((k) => [k, proofActions(n, k)]));
    view.evidence = keys.map((k) => ({ k, ...available[k], selected: states[k] }));
    let info = [];
    if (!r.length && dismissedGhosts.size) info.push(tr('controller.reintegre_une_entite_ou_retire_un'));
    else if (!n)
      info.push(
        r.some((g) => g.name === 'Le Mimic') || states.o
          ? tr('controller.aucune_preuve_ordinaire_seul_le_mimic')
          : tr('controller.aucune_preuve_disponible_utilise_les_comportements'),
      );
    else if (!keys.some((k) => !states[k] && available[k].show) && r.length)
      info.push(tr('controller.aucune_preuve_supplementaire_possible_compare_les'));
    let implied = [
      ...new Set(
        signRules()
          .map(needProof)
          .filter((k) => k && states[k] !== 1),
      ),
    ];
    if (implied.length)
      info.push(
        tr('controller.preuves_requises_par_les_comportements') +
          ' ' +
          implied.map((k) => E[k]).join(', ') +
          '.',
      );
    if (Object.keys(held).length)
      info.push(
        tr('controller.en_pause_apres_changement_de_contrat') +
          ' ' +
          Object.keys(held)
            .map((k) => E[k] + (held[k] > 0 ? ' ' + tr('controller.vue') : ' ' + tr('controller.exclue')))
            .join(', ') +
          '.',
      );
    $('proofHelp').textContent = info.join(' ');
    $('clearPaused').hidden = !Object.keys(held).length;
  }
  $('clearPaused').onclick = () => {
    held = {};
    trail.length = 0;
    draw();
  };
  function toggleField(id, off) {
    let el = $(id);
    el.disabled = !!off;
    if (el.parentElement) el.parentElement.hidden = !!off;
  }
  function liveHint(g) {
    let options = checks.filter(
      (x) => allowed(x) && x.types.includes(g.name) && x.w > 0 && !scopeFor(x, [g]).reason,
    );
    let hint = options.sort((a, b) => a.expert - b.expert || b.w - a.w)[0];
    return hint
      ? { label: hint.label, ...difficulty(hint) }
      : null;
  }
  function draw() {
    syncEvidence();
    let n = +val('limit'),
      proofPool = candidates(n, states),
      roomsPool = favoriteSubset(proofPool),
      rules = signRules(),
      rawPicks = signPool(roomsPool, rules);
    constraints();
    toggleField('factor', isFriendly());
    syncProfile();
    const orderedEvents = matchOrdered(),
      timelineCriteria = matchCriteria(orderedEvents);
    const timelineResult = matchFilterPool(rawPicks, timelineCriteria);
    let r = remaining(timelineResult.pool)
        .map((ghost) => rank(ghost, timelineResult))
        .sort((a, b) => b.score - a.score),
      c = r.length;
    journal.matchPaint(timelineResult, orderedEvents, timelineCriteria, c);
    showEvidence(n, dismissedGhosts.size ? r : proofPool);
    renderSigns();
    paintExclusions();
    let count = keys.filter((k) => states[k] === 1).length;
    let orbBonus = states.o === 1 && proofPool.length && proofPool.every((g) => g.name === 'Le Mimic');
    if (orbBonus) count--;
    $('progress').textContent =
      tr('clueCount', { count }) +
      (' ' + tr('controller.sur') + ' ') +
      n +
      (orbBonus ? ' ' + tr('controller.orbes_bonus') : '');
    $('total').textContent = seen.size + ' / ' + checks.length;
    let picked = selectedChecks(),
      conflict = picked.some((x) => x.w > 0 && !canMark(x, r));
    let matches = r.filter((g) => marked(g.name)),
      mim = r.some((g) => g.name === 'Le Mimic');
    let title =
      c === 1
        ? ghostName(r[0].name)
        : c
          ? c + (' ' + tr('controller.entites_compatibles'))
          : rawPicks.length
            ? tr('controller.toutes_les_pistes_sont_exclues')
            : tr('controller.indices_incompatibles');
    $('proofResult').textContent = tr('controller.diagnostic') + ' ' + title;
    $('count').textContent = title;
    $('baseline').textContent =
      tr('controller.vitesse_standard_avant_detection') +
      ' ' +
      fmt(1.7 * mult()) +
      (' ' + tr('controller.m_s_multiplicateur_total') + ' ') +
      String(+mult().toFixed(4)).replace('.', decimal()) +
      '.';
    let msg = [];
    if (!timelineResult.conflict) {
      for (const [name, reason] of timelineResult.trends)
        if (r.some((g) => g.name === name)) msg.push(ghostName(name) + ' · ' + reason);
    }
    if (favoriteFilter() && proofPool.some((g) => g.name === 'Goryo'))
      msg.push(tr('controller.goryo_ecarte_par_le_changement_spontane'));
    if (seen.has('move') && !favoriteFilter())
      msg.push(tr('controller.filtre_de_changement_de_piece_suspendu'));
    if (seen.size > picked.length) msg.push(tr('controller.certaines_observations_sont_desactivees_par_les'));
    if (picked.some((x) => x.id === 'near')) msg.push(tr('controller.une_chasse_debute_souvent_la_ou'));
    if (picked.some((x) => x.id === 'Aswang'))
      msg.push(tr('controller.aswang_la_protection_concerne_les_cachettes'));
    let against = r.filter((g) => related(g.name).some((x) => x.w < 0)).map((g) => g.name);
    if (against.length)
      msg.push(tr('controller.indices_contradictoires_pour') + ' ' + against.map(ghostName).join(', ') + '.');
    if (target())
      msg.push(
        tr('controller.choix_manuel_du_contrat') +
          ' ' +
          ghostName(target()) +
          (' ' + tr('controller.gain_0')),
      );
    if (val('friendly') === 'Oui') msg.push(tr('controller.entite_amicale_les_mesures_et_les'));
    if (!isFriendly() && val('breaker') === 'Cassé')
      msg.push(tr('controller.disjoncteur_casse_bonus_du_djinn_indisponible'));
    if (n && val('uvChance') && val('uvChance') !== '100 %' && states.u !== 1)
      msg.push(
        tr('controller.empreintes_a') +
          ' ' +
          val('uvChance') +
          (' ' + tr('controller.un_seul_controle_negatif_ne_suffit')),
      );
    if (val('sex') === 'm') msg.push(tr('controller.sexe_masculin_banshee_et_dayan_exclues'));

    if (c > 1 && r[0].score > r[1].score && r[0].score > 0)
      msg.push(tr('controller.premiere_piste') + ' ' + ghostName(r[0].name) + '.');

    if (!c && rawPicks.length) msg.push(tr('controller.les_exclusions_manuelles_ecartent_toutes_les'));
    else if (!c && roomsPool.length && !rawPicks.length) {
      msg.push(tr('controller.aucune_piste_ne_correspond_a_la'));
    } else if (!c && proofPool.length && !roomsPool.length) {
      msg.push(tr('controller.seul_le_goryo_correspond_aux_autres'));
    } else if (!c) {
      msg.push(tr('controller.aucune_combinaison_possible_verifie_le_sexe'));
      let fix = keys.filter((k) => states[k] && candidates(n, { ...states, [k]: 0 }).length);
      if (fix.length)
        msg.push(
          tr('controller.a_reverifier_en_priorite') +
            ' ' +
            fix.map((k) => E[k]).join(' ' + tr('investigation.ou') + ' ') +
            '.',
        );
    } else {
      if (c === 1)
        msg.push(
          timelineResult.pool.length > 1
            ? tr('controller.seule_piste_restante_apres_les_exclusions')
            : timelineResult.removed
              ? tr('controller.seule_piste_affichee_avec_les_filtres')
              : rawPicks.length > 1
                ? tr('controller.seule_piste_affichee_avec_le_filtre')
                : rules.length
                  ? tr('controller.seule_piste_compatible_avec_les_comportements')
                  : proofPool.length > 1
                    ? tr('controller.seule_piste_restante_apres_le_changement')
                    : target()
                      ? tr('controller.entite_imposee_par_le_contrat_les')
                      : tr('controller.seule_entite_compatible_avec_les_preuves'),
        );
      else if (matches.length)
        msg.push(
          tr('controller.observations_concordantes') +
            ' ' +
            matches.map((g) => ghostName(g.name)).join(', ') +
            '.',
        );
      if (conflict) msg.push(tr('controller.certaines_observations_pointent_vers_des_entites'));
      if (mim && (states.o === 1 || seen.size || n === 0))
        msg.push(tr('controller.le_mimic_peut_copier_une_autre'));
    }
    showGuide(r);
    $('cards').hidden = !c;
    $('notice').className = !c || conflict || against.length > 0 ? 'warn' : '';
    $('notice').textContent = msg.join(' ');
    view.cards = r.map((g) => ({
      name: g.name,
      marked: marked(g.name),
      info: isFriendly() ? [] : plainRead(g.info),
      hint: liveHint(g),
      notes: g.notes.join(' · '),
      proofs: [...(g.code + (g.name === 'Le Mimic' ? 'o' : ''))]
        .filter((k) => g.options.some((v) => v.includes(k)))
        .map((k) => ({
          confirmed: states[k] === 1,
          label:
            E[k] +
            (signRules().map(needProof).includes(k) && states[k] !== 1
              ? ' ' + tr('controller.deduite')
              : '') +
            (k === 'o' && g.name === 'Le Mimic'
              ? ' ' + tr('controller.bonus')
              : n > 0 && n < 3 && g.force === k
                ? ' ' + tr('controller.imposee')
                : ''),
        })),
    }));
    rooms.roomDisplay();
    $('list').scrollTop = 0;
  }

  const rewardNames = {
    get startSan() {
      return tr('controller.sante_mentale_initiale');
    },
    get meds() {
      return tr('controller.sante_mentale_recuperee');
    },
    get drain() {
      return tr('controller.taux_de_perte_de_sante_mentale');
    },
    get run() {
      return tr('controller.sprint');
    },
    get player() {
      return tr('controller.vitesse_du_joueur');
    },
    get light() {
      return tr('controller.lampes_de_poche');
    },
    get keep() {
      return tr('controller.perte_des_objets_et_des_consommables');
    },
    get chosen() {
      return tr('ProfileDialog.entite');
    },
    get factor() {
      return tr('App.vitesse_de_l_entite');
    },
    get roam() {
      return tr('controller.frequence_de_deplacement');
    },
    get room() {
      return tr('controller.changement_de_piece_preferee');
    },
    get inter() {
      return tr('controller.niveau_d_activite');
    },
    get event() {
      return tr('controller.frequence_des_evenements');
    },
    get friendly() {
      return tr('contracts.entite_amicale');
    },
    get grace() {
      return tr('controller.periode_de_grace_s');
    },
    get duration() {
      return tr('controller.duree_des_chasses_s');
    },
    get extend() {
      return tr('controller.mourir_augmente_la_duree_des_chasses');
    },
    get limit() {
      return tr('App.preuves_apportees');
    },
    get uvChance() {
      return tr('controller.probabilite_des_empreintes');
    },
    get uvTime() {
      return tr('controller.duree_des_empreintes_s');
    },
    get setup() {
      return tr('controller.temps_de_preparation_s');
    },
    get weather() {
      return tr('controller.meteo');
    },
    get doors() {
      return tr('controller.portes_ouvertes_en_debut_de_partie');
    },
    get hiding() {
      return tr('controller.caches');
    },
    get monitor() {
      return tr('controller.moniteur_de_sante_mentale');
    },
    get activity() {
      return tr('controller.moniteur_d_activite');
    },
    get breaker() {
      return tr('controller.disjoncteur_au_debut_du_contrat');
    },
    get fusemap() {
      return tr('controller.disjoncteur_visible_sur_la_carte');
    },
    get curse() {
      return tr('controller.objets_maudits');
    },
  };
  function fieldName(k) {
    return rewardNames[k] || tr('controller.objet_maudit') + k.slice(4);
  }
  function gameText(k, v) {
    if (!v) return tr('contracts.non_renseigne');
    if (k === 'chosen' && v !== 'Aléatoire') return ghostName(v);

    if (k === 'keep') return v === 'Oui' ? 'Off' : 'On';
    if (k === 'factor') return v + ' %';
    if (k === 'extend' && v === 'Aucune') return 'Off';
    if (v === 'Oui') return 'On';
    if (v === 'Non') return 'Off';
    return /^\d/.test(v) ? v : tr('option.' + v);
  }
  const times = (v) =>
    v == null ? tr('controller.a_completer') : '×' + (v / 100).toFixed(2).replace('.', decimal());
  function singleLeads(p, target) {
    const hits = [];
    for (let [k, , opts] of [
      ...settings,
      ['factor', '', ['50', '75', '100', '125', '150']],
      ['limit', '', ['0', '1', '2', '3']],
    ]) {
      if (
        k === 'extend' ||
        (k === 'fusemap' && p.breaker === 'Cassé') ||
        (k.startsWith('uv') && !+p.limit) ||
        (k.startsWith('item') && (+k.slice(4) > +p.curse || +p.curse === 7))
      )
        continue;
      for (let v of opts) {
        if (v === p[k]) continue;
        if (
          k.startsWith('item') &&
          v !== 'Aléatoire' &&
          Array.from({ length: +p.curse }, (_, i) => p['item' + (i + 1)]).includes(v)
        )
          continue;
        let q = { ...p, [k]: v };
        if (rewardFor(q).value === target) {
          hits.push([k, v]);
          if (k === 'chosen') break;
        }
      }
    }
    return hits;
  }
  function rewardCompare(r) {
    view.rewardLeads = null;
    $('rewardSmall').textContent = r.zero.length
      ? tr('contracts.gain_nul')
      : r.missing.length
        ? tr('controller.reglages_manquants')
        : tr('ProfileDialog.multiplicateur_estime');
    const t = val('lobbyValue')
      .trim()
      .replace(/^[x×]\s*|\s*[x×]$/gi, '')
      .replace(',', '.');
    let out = $('comparisonReward');
    out.dataset.state = '';
    if (!t) {
      out.textContent = tr('controller.saisis_le_multiplicateur_de_difficulte_du');
      return;
    }
    if (!/^\d{1,2}(\.\d{1,2})?$/.test(t) || Number(t) > 15) {
      out.textContent = tr('controller.saisis_une_valeur_entre_0_et');
      return;
    }
    if (r.value === null) {
      out.textContent = tr('controller.complete_les_reglages_indiques_pour_comparer');
      return;
    }
    const diff = Math.round(Number(t) * 100) - r.value;
    out.dataset.state = diff ? 'diff' : 'same';
    $('rewardSmall').textContent = diff
      ? tr('controller.ecart_de') + ' ' + times(Math.abs(diff))
      : tr('controller.meme_multiplicateur');
    if (diff && !$('rewardPage').hidden && !r.missing.length) {
      const hits = singleLeads(capture(''), r.value + diff);
      view.rewardLeads = hits.map(([k, v]) => ({
        key: k, title: fieldName(k), effect: '↗',
        detail: gameText(k, val(k)) + ' → ' +
          (k === 'chosen' && v !== 'Aléatoire' ? tr('contracts.entite_imposee') : gameText(k, v)),
      }));
    }
    out.textContent = diff
      ? tr('controller.ecart_de') +
        ' ' +
        times(Math.abs(diff)) +
        ' · ' +
        tr(diff > 0 ? 'lobbyHigher' : 'lobbyLower') +
        (Math.abs(diff) === 1 ? ' ' + tr('controller.verifie_aussi_l_arrondi') : '')
      : tr('controller.meme_multiplicateur_verifie_aussi_les_reglages');
  }
  function refreshReward() {
    let p = capture(''),
      r = rewardFor(p),
      price = times(r.value);
    $('liveReward').textContent = price;
    $('rewardTotal').textContent = price;
    $('rewardSmall').textContent = r.zero.length
      ? tr('contracts.gain_nul')
      : r.missing.length
        ? tr('controller.reglages_manquants')
        : tr('ProfileDialog.multiplicateur_estime');
    rewardCompare(r);
    if ($('rewardPage').hidden) return;
    const format = (v) =>
      (v / 100)
        .toFixed(6)
        .replace(/(\.\d\d\d*?)0+$/, '$1')
        .replace('.', decimal());
    let note = r.zero.length
      ? r.zero.join(' · ')
      : r.missing.length
        ? tr('controller.a_renseigner') + ' ' + r.missing.map(fieldName).join(' · ')
        : tr('controller.base_1_00_somme') +
          ' ' +
          format(r.base) +
          (r.adjusted !== r.base
            ? ' ' +
              tr('controller.moitie_du_surplus_au_dela_de') +
              ' ' +
              format(r.cut) +
              ' = ' +
              format(r.adjusted)
            : '') +
          (r.scale !== 1
            ? ' ' + tr('controller.facteur') + String(r.scale).replace('.', decimal()) + ' = ' + format(r.raw)
            : '') +
          (r.raw > r.cap
            ? ' ' + tr('controller.plafond') + ' ' + format(r.cap)
            : r.raw < 0
              ? ' ' + tr('controller.minimum_0_00')
              : '');
    $('rewardExplain').textContent = note;
    const headings = {
      startSan: tr('ProfileDialog.joueur'),
      chosen: tr('ProfileDialog.entite'),
      setup: tr('ProfileDialog.lieu'),
    };
    view.rewardRows = r.rows.map(({ k, points, show, ratio, why, pending }) => {
      const effect = pending
        ? '?'
        : why === tr('contracts.gain_nul')
          ? tr('controller.0')
          : ratio !== 1
            ? '×' + String(ratio).replace('.', decimal())
            : points
              ? (points > 0 ? '+' : '−') + format(Math.abs(points))
              : '—';
      const state = pending
        ? 'wait'
        : why === tr('contracts.gain_nul') || points < 0 || ratio < 1
          ? 'neg'
          : points > 0
            ? 'pos'
            : '';
      return {
        key: k, title: fieldName(k), heading: headings[k], effect, state,
        detail: (show && show !== p[k] ? show : gameText(k, p[k])) + (why ? ' · ' + why : ''),
      };
    });
  }
  $('lobbyValue').oninput = () => rewardCompare(rewardFor(capture('')));
  $('rewardBtn').onclick = () => {
    chooseScreen('rewardPage');
    refreshReward();
    moveFocus('rewardHead');
  };
  function editReward(k) {
    if (!+val('limit') && ['uvChance', 'uvTime'].includes(k)) k = 'limit';
    if (k === 'fusemap' && val('breaker') === 'Cassé') k = 'breaker';
    if (isFriendly() && ['factor', 'duration', 'grace', 'extend'].includes(k)) k = 'friendly';
    const el = $(k);
    chooseScreen(el.closest('.pPage').id);
    moveFocus(el.id);
  }
  const profileSections = [
    [
      ['Tracker.sante_mentale', 'startSan meds drain'],
      ['controller.deplacement', 'run player'],
      ['controller.equipement', 'light keep'],
    ],
    [
      ['controller.comportement', 'chosen roam room inter event'],
      ['App.chasse', 'friendly grace duration extend'],
      ['App.preuves', 'uvChance uvTime'],
    ],
    [
      ['controller.debut_du_contrat', 'setup weather doors hiding'],
      ['controller.moniteurs_et_electricite', 'monitor activity breaker fusemap'],
      ['controller.objets_maudits', 'curse item1 item2 item3 item4 item5 item6 item7'],
    ],
  ];
  // The option values are shared by saved profiles and WebRTC peers.
  // Change only the text when switching languages.
  const profileLabels = [];
  for (const [i, sections] of profileSections.entries()) {
    const page = document.createElement('div');
    page.id = 'p' + i;
    page.className = 'pPage';
    page.hidden = true;
    for (const [title, keys] of sections) {
      const group = document.createElement('div');
      group.className = 'profileGroup';
      const subtitle = document.createElement('h3');
      const fields = document.createElement('div');
      fields.className = 'fields';
      group.append(subtitle, fields);
      page.append(group);
      profileLabels.push(() => {
        subtitle.textContent = tr(title);
      });
      for (const id of keys.split(' ')) {
        const label = document.createElement('label');
        const text = document.createTextNode('');
        const select = document.createElement('select');
        select.id = id;
        label.append(text, select);
        fields.append(label);
        profileLabels.push(() => {
          text.data = fieldName(id);
        });
        const values = settings.find(([name]) => name === id)[2];
        for (const value of ['', ...values]) select.add(new Option('', value));
        profileLabels.push(() => {
          for (const option of select.options) option.textContent = gameText(id, option.value);
        });
      }
    }
    $('custom').append(page);
  }
  function translateSettings() {
    for (const update of profileLabels) update();
  }
  translateSettings();
  let saved = [],
    current = '',
    dirty = false,
    temporary = false,
    pending = '';
  function info(t) {
    $('status').textContent = t;
  }
  function updateBar() {
    $('pCurrent').textContent =
      current || $('mode').selectedOptions[0]?.textContent.trim() || tr('controller.personnalise');
    $('pState').textContent = [
      dirty ? tr('controller.modifications_non_enregistrees') : '',
      temporary ? tr('controller.session_uniquement') : '',
    ]
      .filter(Boolean)
      .join(' · ');
    $('backup').disabled = !saved.length;
    renderSaved();
  }
  function refresh(name) {
    $('pick').value = name || '';
    $('nickname').replaceChildren(
      new Option(tr('controller.newProfile'), ''),
      ...saved.map((profile) => new Option(profile.name, profile.name)),
    );
    $('nickname').value = current;
    updateBar();
  }
  function capture(name) {
    return {
      name,
      limit: val('limit'),
      factor: val('factor'),
      moon: $('moon').checked,
      memo: saved.find((profile) => profile.name === name)?.memo ?? '',
      ...Object.fromEntries(settings.map(([id]) => [id, val(id)])),
    };
  }
  const presetList = {
    startSan: [0, 0, 0, 0, 1],
    meds: [7, 6, 5, 4, 3],
    drain: [2, 3, 4, 4, 4],
    run: 0,
    player: 2,
    light: 0,
    keep: 1,
    friendly: 1,
    roam: [1, 1, 2, 2, 2],
    room: [0, 0, 1, 2, 3],
    inter: [2, 1, 0, 0, 0],
    event: [0, 1, 1, 2, 2],
    duration: [0, 1, 2, 2, 2],
    grace: [5, 4, 3, 2, 2],
    extend: [0, 0, 0, 1, 1],
    uvChance: 3,
    uvTime: [4, 4, 4, 4, 2],
    setup: [6, 3, 0, 0, 0],
    weather: 0,
    doors: [0, 1, 2, 3, 3],
    hiding: [4, 3, 2, 1, 1],
    breaker: [0, 1, 1, 1, 1],
    fusemap: [0, 0, 0, 1, 1],
    monitor: [0, 0, 0, 1, 1],
    activity: [0, 0, 0, 1, 1],
    curse: [1, 1, 1, 1, 0],
    chosen: 0,
  };
  function preset(i) {
    for (let [id, , opts] of settings) {
      let v = presetList[id];
      $(id).value = opts[Array.isArray(v) ? v[i] : v] || '';
    }
    if (i !== 4) $('item1').value = 'Aléatoire';
    $('limit').value = String([3, 3, 3, 2, 1][i]);
    $('factor').value = '100';
    $('moon').checked = false;
  }
  function constraints() {
    let f = isFriendly(),
      n = +val('limit'),
      used = new Set();
    for (let [id] of settings) {
      let off =
        (f && ['duration', 'grace', 'extend'].includes(id)) ||
        (!n && ['uvChance', 'uvTime'].includes(id)) ||
        (id === 'fusemap' && val('breaker') === 'Cassé');
      if (id.startsWith('item')) {
        off = +id.slice(4) > +val('curse');
        let x = val(id);
        if (!off && used.has(x)) $(id).value = '';
        for (let option of $(id).options || []) option.disabled = used.has(option.value);
        if (!off && val(id) && val(id) !== 'Aléatoire') used.add(val(id));
      }
      toggleField(id, off);
    }
    filter(false);
  }
  function migrate(p) {
    if (!p || typeof p !== 'object') return false;
    if (p.meds === '15 %') {
      p.meds = '';
      p.memo = (tr('controller.ancien_reglage_de_medicament_a_15') + ' ' + (p.memo || '')).slice(0, 1200);
    }
    for (let k of ['chosen', ...Array.from({ length: 7 }, (_, i) => 'item' + (i + 1))])
      if (p[k] === undefined) p[k] = '';
    return valid(p);
  }
  function valid(p) {
    return (
      p &&
      typeof p.name === 'string' &&
      p.name.trim() === p.name &&
      p.name.length > 0 &&
      p.name.length <= 60 &&
      ['0', '1', '2', '3'].includes(p.limit) &&
      ['50', '75', '100', '125', '150'].includes(p.factor) &&
      typeof p.moon === 'boolean' &&
      typeof p.memo === 'string' &&
      p.memo.length <= 1200 &&
      settings.every(([k, , opts]) => p[k] === '' || opts.includes(p[k]))
    );
  }
  function persist(msg) {
    try {
      localStorage.setItem(storeKey, JSON.stringify({ version: 1, profiles: saved, last: current }));
      temporary = false;
      info(msg);
    } catch {
      temporary = true;
      info(tr('controller.stockage_indisponible_les_profils_restent_dans'));
    }
    updateBar();
  }
  function applyProfile(p) {
    $('lobbyValue').value = '';
    $('mode').selectedIndex = 5;
    for (let id of ['limit', 'factor', ...settings.map((s) => s[0])]) $(id).value = p[id];
    $('moon').checked = p.moon;
    current = p.name;
    dirty = false;
    pending = '';
    refresh(current);
    resetGuide();
    draw();
  }
  function changed() {
    $('mode').selectedIndex = 5;
    dirty = true;
    pending = '';
    info(tr('controller.modifications_a_enregistrer'));
    updateBar();
  }
  function confirmAction(key, msg) {
    if (pending === key) {
      pending = '';
      return true;
    }
    pending = key;
    info(msg);
    return false;
  }
  function saveProfile() {
    let name = val('nickname').trim();
    if (!name) {
      let number = 1;
      do {
        name = tr('controller.profileLabel') + ' ' + number++;
      } while (saved.some((profile) => profile.name === name));
    }
    let i = saved.findIndex((p) => p.name === name);
    if (
      i >= 0 &&
      !confirmAction(
        'save' + name,
        tr('controller.clique_encore_sur_enregistrer_pour_remplacer') + ' ' + name + ' ».',
      )
    )
      return;
    let p = capture(name);
    if (i < 0) saved.push(p);
    else saved[i] = p;
    current = name;
    dirty = false;
    pending = '';
    $('mode').selectedIndex = 5;
    refresh(name);
    persist(tr('controller.profil') + ' ' + name + (' ' + tr('controller.enregistre_dans_ce_navigateur')));
    draw();
  }
  $('save').onclick = saveProfile;
  $('nickname').oninput = () => {
    pending = '';
  };

  function loadChosen() {
    let p = saved.find((x) => x.name === val('pick'));
    if (!p || (dirty && !confirmAction('load' + p.name, tr('controller.clique_de_nouveau_sur_charger_pour'))))
      return;
    applyProfile(p);
    persist(tr('controller.profil_charge_les_observations_actuelles_sont'));
  }
  function removeChosen() {
    let n = val('pick');
    if (
      !n ||
      !confirmAction('remove' + n, tr('controller.clique_de_nouveau_sur_supprimer_pour') + ' ' + n + ' ».')
    )
      return;
    saved = saved.filter((p) => p.name !== n);
    if (current === n) {
      current = '';
      dirty = true;
    }
    refresh(current);
    persist(tr('controller.profil_supprime_les_reglages_affiches_restent'));
  }
  $('backup').onclick = () => {
    let url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, profiles: saved, last: current }, null, 2)], {
        type: 'application/json',
      }),
    );
    let a = document.createElement('a');
    a.href = url;
    a.download = tr('controller.phasmophobia_profils_json');
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  $('restore').onclick = () => $('upload').click();
  function importProfiles(obj) {
    if (
      obj.version !== 1 ||
      !Array.isArray(obj.profiles) ||
      !obj.profiles.length ||
      !obj.profiles.every(migrate)
    )
      throw Error();
    let count = 0;
    for (let p of obj.profiles) {
      if (!saved.some((x) => x.name === p.name)) {
        saved.push(p);
        count++;
      }
    }
    refresh(count ? saved.at(-1).name : current);
    persist(count + (' ' + tr('controller.profil_s_ajoute_s_doublons_ignores')));
  }
  $('upload').onchange = async () => {
    let f = $('upload').files[0];
    if (!f) return;
    try {
      if (f.size > 5000000) throw Error();
      importProfiles(JSON.parse(await f.text()));
    } catch {
      info(tr('controller.import_impossible_verifie_le_fichier_json'));
    } finally {
      $('upload').value = '';
    }
  };
  for (let id of settings.map((x) => x[0]))
    $(id).oninput = () => {
      changed();
      draw();
    };
  function startup() {
    try {
      let raw = localStorage.getItem(storeKey);
      if (raw) {
        let obj = JSON.parse(raw);
        if (obj.version !== 1 || !Array.isArray(obj.profiles) || !obj.profiles.every(migrate)) throw Error();
        saved = obj.profiles;
        let p = saved.find((x) => x.name === obj.last);
        if (p) {
          applyProfile(p);
          info(tr('controller.dernier_profil_charge'));
          return;
        }
      }
    } catch {
      temporary = true;
      info(tr('controller.impossible_de_lire_le_stockage_local'));
    }
    refresh('');
    draw();
  }

  const wiki = setupWiki({
    difficulty,
    view,
    rules,
    $,
    val,
    plainRead,
    seen,
    dismissedGhosts,
    norm,
    updateGroups,
    skip,
    trail,
    draw,
    moveFocus,
    get states() {
      return states;
    },
  });

  const profiles = $('profiles');
  function chooseScreen(key) {
    $('rewardBtn').setAttribute('aria-pressed', String(key === 'rewardPage'));
    if (pending) {
      pending = '';
      info('');
    }
    view.screen = key;
    for (let screen of profiles.querySelectorAll('.pPage')) screen.hidden = screen.id !== key;
    $('pBody').scrollTop = 0;
    profiles.scrollTop = 0;
  }
  function syncProfile() {
    $('pCurrent').textContent =
      current || $('mode').selectedOptions[0]?.textContent.trim() || tr('controller.personnalise');
    refreshReward();
  }
  function openProfiles() {
    pending = '';
    $('lobbyValue').value = '';
    syncProfile();
    renderSaved();
    chooseScreen('base');
    profiles.showModal();
  }
  profiles.onclose = () => {
    pending = '';
    if (!temporary) info(dirty ? tr('controller.reglages_appliques_a_cette_enquete_profil') : '');
  };
  $('copyProfile').onclick = () => {
    pending = '';
    $('nickname').value = '';
    chooseScreen('base');
    $('nickname').focus();
    info(tr('controller.choisis_un_nouveau_nom_pour_enregistrer'));
  };
  function renderSaved() {
    view.profiles = saved.map((p) => ({
      name: p.name,
      active: current === p.name,
      dirty,
      summary: [
        times(rewardFor(p).value),
        tr('evidenceCount', { count: +p.limit }),
        (p.friendly === 'Oui' ? tr('contracts.entite_amicale') : p.factor + ' %') +
          (p.moon ? ' ' + tr('controller.lune_de_sang') : ''),
      ].join(' · '),
    }));
  }
  function profileAction(name, action) {
    if (!saved.some((p) => p.name === name)) return;
    $('pick').value = name;
    if (action === 'load') {
      loadChosen();
      if (!pending) {
        chooseScreen('base');
        moveFocus('mode');
      }
    } else {
      removeChosen();
      if (!pending) moveFocus('savedCards');
    }
  }

  function moveFocus(id) {
    let el = $(id);
    if (el && !el.hidden) {
      el.focus?.({ preventScroll: true });
      el.scrollIntoView?.({
        block: ['entryPanel', 'result', 'cards', 'matchJump'].includes(id) ? 'start' : 'nearest',
      });
    }
  }
  function navigate(target) {
    if (target === 'matchTracker') journal.matchOpen();
    else moveFocus(target === 'cards' && $('cards').hidden ? 'result' : target);
  }

  // Recherche de la pièce favorite. Les notes locales ne pilotent jamais le solveur.
  const rooms = setupRooms({
    view,
    rules,
    $,
    val,
    seen,
    norm,
    skip,
    trail,
    resetGuide,
    setProof,
    draw,
    moveFocus,
    peerChanged,
    get states() {
      return states;
    },
  });
  const journal = setupJournal({
    rules,
    $,
    val,
    mindPercent,
    draw,
    moveFocus,
    peerChanged,
    view,
    get session() {
      return session;
    },
  });

  // L’hôte applique les modifications sur la dernière version de la partie.
  const peerOptions = [...new Set(['mode', 'limit', 'factor', 'sex', ...settings.map(([id]) => id)])];
  let peerApplying = false;
  function peerChanged() {
    if (!peerApplying) session.peerChanged();
  }
  function peerResetRound() {
    session.peerResetRound();
  }
  const session = createSession({
    options: peerOptions,
    validOption: (id, value) => Array.from($(id).options).some((option) => option.value === value),
    peerSnapshot,
    peerApply,
    matchSave: journal.matchSave,
    peerSetStatus,
    saveLocal() {
      view.locked = true;
      return {
        state: peerSnapshot(),
        selected: rooms.roomSelected,
        roomSerial: rooms.roomSerial,
        current,
        dirty,
        nickname: val('nickname'),
      };
    },
    restoreLocal(local) {
      journal.matchClose(false);
      rooms.roomSelected = local.selected;
      current = local.current;
      dirty = local.dirty;
      view.locked = false;
      peerApply(local.state);
      rooms.roomSerial = local.roomSerial;
      refresh(current);
      $('nickname').value = local.nickname;
    },
    roundChanged(pending) {
      if (pending || journal.matchEditor) journal.matchClose(false);
    },
    conflict() {
      $('peerBadge').textContent = tr('controller.partie_synchronisee_modification_en_conflit');
    },
    interrupted() {
      if (!$('peerBadge').textContent) $('peerBadge').textContent = tr('controller.connexion_interrompue');
    },
    render(team) {
      view.team = team;
      $('peerBadge').textContent = team.ready
        ? tr('controller.partie_synchronisee')
        : team.members.length
          ? team.members.length + 1 + (' ' + tr('controller.joueurs'))
          : '';
    },
    focus(id) {
      flushSync();
      $(id).focus();
    },
    clearInput() {
      $('peerInput').value = '';
    },
  });

  function peerSnapshot() {
    const keysOf = (values) => Object.fromEntries([...values].map((k) => [k, true]));
    return structuredClone({
      options: { ...Object.fromEntries(peerOptions.map((id) => [id, val(id)])), moon: $('moon').checked },
      proof: Object.fromEntries(
        keys.filter((k) => states[k] || held[k]).map((k) => [k, states[k] || held[k] * 2]),
      ),
      observations: keysOf(seen),
      exclusions: keysOf(dismissedGhosts),
      rooms: {
        book: rooms.roomBook,
        past: rooms.roomPast,
        known: rooms.favoriteKnown,
        favorite: rooms.favoriteId,
        change: rooms.favoriteChange,
      },
      clock: {
        elapsed: journal.match.elapsed,
        since: journal.match.since === null ? null : journal.match.since - session.offset,
        active: journal.match.active,
      },
      journal: Object.fromEntries(journal.match.events.map((event) => [event.id, event])),
    });
  }
  function peerApply(snapshot) {
    const options = snapshot.options;
    peerApplying = true;
    try {
      for (const id of peerOptions) $(id).value = options[id];
      $('moon').checked = options.moon;
      states = {};
      held = {};
      for (const [k, v] of Object.entries(snapshot.proof)) {
        if (Math.abs(v) === 2) held[k] = v / 2;
        else states[k] = v;
      }
      contractSignature = [val('limit'), target(), val('sex')].join('|');
      if (!candidates(+val('limit'), states).length) contractSignature = '';
      seen.clear();
      for (const id of Object.keys(snapshot.observations)) seen.add(id);
      dismissedGhosts.clear();
      for (const name of Object.keys(snapshot.exclusions)) dismissedGhosts.add(name);
      const incoming = snapshot.rooms;
      rooms.roomBook = structuredClone(incoming.book);
      rooms.roomPast = structuredClone(incoming.past);
      rooms.roomSerial = [...rooms.roomBook, ...rooms.roomPast.flatMap((p) => p.book)].reduce(
        (max, room) => Math.max(max, room.id),
        0,
      );
      if (rooms.roomSelected && !rooms.roomBook.some((room) => room.id === rooms.roomSelected))
        rooms.roomSelected = rooms.roomBook[0]?.id || 0;
      rooms.favoriteKnown = incoming.known;
      rooms.favoriteId = incoming.favorite;
      rooms.favoriteChange = incoming.change;
      journal.match = {
        ...snapshot.clock,
        since: snapshot.clock.since === null ? null : snapshot.clock.since + session.offset,
        events: structuredClone(Object.values(snapshot.journal)),
      };
      if (
        journal.matchEditor?.id &&
        !journal.match.events.some((event) => event.id === journal.matchEditor.id)
      )
        journal.matchClose(false);
      trail.length = 0;
      draw();
    } finally {
      peerApplying = false;
    }
  }

  // Les codes échangent les descriptions WebRTC. Le carnet voyage sur le canal de données.

  function peerSetStatus(message, error = false) {
    $('peerStatus').textContent = message;
    $('peerStatus').toggleAttribute('data-error', error);
  }
  function openTeam() {
    session.peerRender();
    $('peerDialog').showModal();
  }
  $('peerInvite').onclick = session.invite;
  $('peerJoin').onclick = session.join;
  $('peerCancel').onclick = session.cancel;
  $('peerLeave').onclick = session.leave;
  $('peerForm').onsubmit = (event) => {
    event.preventDefault();
    session.submit(val('peerInput'));
  };

  $('peerCopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(val('peerCode'));
      peerSetStatus(
        view.team.flow?.role === 'host'
          ? tr('controller.invitation_copiee_envoie_la_au_joueur')
          : tr('controller.reponse_copiee_renvoie_la_a_l'),
      );
    } catch {
      $('peerCode').focus();
      $('peerCode').select();
      peerSetStatus(tr('controller.code_selectionne_copie_le_avec_le'));
    }
  };

  preset(2);
  startup();
  let activeLanguage = document.documentElement.lang;
  const unsubscribe = language.subscribe((code) => {
    if (activeLanguage === code) return;
    activeLanguage = code;
    queueMicrotask(() => {
      translateSettings();
      info('');
      updateBar();
      draw();
    });
  });
  return {
    wiki,
    answer,
    navigate,
    resetRound,
    toggleClock: journal.toggleClock,
    selectEvent: journal.selectEvent,
    openProfiles,
    openTeam,
    uncheck,
    restore,
    setExpertFilter,
    editReward,
    removeRoom: rooms.removeRoom,
    undoPass: rooms.undoPass,
    profileAction,
    chooseScreen,
    proof(k, v) {
      if (setProof(k, v)) {
        trail.length = 0;
        draw();
      }
    },
    destroy() {
      unsubscribe();
      clearInterval(journal.clockTimer);
      session.destroy();
    },
  };
}
