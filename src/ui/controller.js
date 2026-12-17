import { tr, ghostName, locale, decimal, language } from '../i18n/index.js';
import { setupSanity } from './sanity.js';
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
  let spy;
  function panel(id) {
    for (let b of document.querySelectorAll('nav button')) {
      let on = b.dataset.panel === id;
      b.setAttribute('aria-pressed', on);
      $(b.dataset.panel).hidden = !on;
    }
  }
  for (let b of document.querySelectorAll('nav button')) b.onclick = () => panel(b.dataset.panel);
  function plainRead(t) {
    let s = String(t ?? '').trim();
    if (!s) return '';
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
    return paras.map((p) => '<p class="readPara">' + p + '</p>').join('');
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
    get mindHistory() {
      return mindHistory;
    },
    get mindIndex() {
      return mindIndex;
    },
    get hideExpert() {
      return hideExpert;
    },
  });
  const {
    num,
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
    mindRead,
    mindAllowed,
    mindSubset,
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
  let hideExpert = false,
    behavioral = false;
  try {
    hideExpert = localStorage.getItem('phasmo.hideExpert') === '1';
  } catch {}
  function renderSigns() {
    let rows = [...seen].map((k) => lookup.get(k)).filter(decisive);
    $('signFilters').hidden = !rows.length;
    $('signFilters').innerHTML = rows.length
      ? '<strong>' +
        tr('controller.comportements_filtrants') +
        '</strong>' +
        rows
          .map((x) => {
            let reason = blockReason(x.id);
            return (
              '<button type="button" data-uncheck="' +
              x.id +
              '" aria-label="' +
              tr('RoomDialog.retirer') +
              ' ' +
              escapeLabel(lessons.get(x.id).title) +
              '"><span>' +
              escapeLabel(lessons.get(x.id).title) +
              '<small>' +
              escapeLabel(reason ? tr('controller.en_pause') + ' ' + reason : signCaption(x)) +
              ('</small></span><b aria-hidden="true">' + '×' + '</b></button>')
            );
          })
          .join('')
      : '';
  }
  $('signFilters').onclick = (e) => {
    let btn = e.target.closest('[data-uncheck]');
    if (!btn) return;
    let id = btn.dataset.uncheck;
    seen.delete(id);
    skip.delete('check:' + id);
    trail.length = 0;
    draw();
    $('signFilters').querySelector?.('button')?.focus({ preventScroll: true });
  };
  function badge(x) {
    return (
      '<b class="difficulty' +
      (x.expert ? ' ' + 'expert' : '') +
      '">' +
      (x.expert ? tr('Difficulty.expert') : tr('Difficulty.normal')) +
      '</b>' +
      (decisive(x) || x.id === 'move' ? '<b class="signTag">' + tr('Difficulty.filtrant') + '</b>' : '')
    );
  }
  const toggles = ['hideList', 'hideGuide', 'hideWiki'];
  for (let id of toggles) {
    $(id).checked = hideExpert;
    $(id).onchange = () => {
      hideExpert = $(id).checked;
      for (let other of toggles) $(other).checked = hideExpert;
      try {
        localStorage.setItem('phasmo.hideExpert', hideExpert ? '1' : '0');
      } catch {}
      draw();
      filter();
      if (wiki.learn.open && !wiki.lessonId) wiki.lessonIndex();
    };
  }
  $('behaviorMode').onclick = () => {
    behavioral = !behavioral;
    draw();
    moveFocus('guide');
  };
  const mindTimes = {
    get now() {
      return tr('HuntPanel.hors_chasse');
    },
    get before() {
      return tr('controller.avant_la_chasse');
    },
    get during() {
      return tr('HuntPanel.en_poursuite');
    },
    get start() {
      return tr('controller.debut_de_partie');
    },
  };
  let mindHistory = [],
    mindIndex = 0,
    mindNext = 1,
    clearArmed = false;
  function paintExclusions() {
    let el = $('manualExclusions'),
      n = dismissedGhosts.size;
    el.hidden = !n;
    el.innerHTML = n
      ? '<strong>' +
        tr('controller.exclusions_manuelles') +
        ' ' +
        n +
        '</strong>' +
        [...dismissedGhosts]
          .map(
            (name) =>
              '<button type="button" data-restore="' +
              name +
              '" aria-label="' +
              tr('restore') +
              ' ' +
              ghostName(name) +
              '"><span aria-hidden="true">↶</span> ' +
              ghostName(name) +
              '</button>',
          )
          .join('') +
        (n > 1 ? '<button type="button" data-all>' + tr('controller.tout_reintegrer') + '</button>' : '')
      : '';
  }
  $('manualExclusions').onclick = (e) => {
    let btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.restore) dismissedGhosts.delete(btn.dataset.restore);
    else dismissedGhosts.clear();
    draw();
    moveFocus('result');
  };
  function mindPercent(x) {
    return x === null ? '—' : Number(x.toFixed(2)).toLocaleString(locale()) + ' %';
  }
  const sanity = setupSanity({
    rules,
    $,
    val,
    mindTimes,
    mindPercent,
    draw,
    moveFocus,
    get states() {
      return states;
    },
    get mindHistory() {
      return mindHistory;
    },
    set mindHistory(value) {
      mindHistory = value;
    },
    get mindIndex() {
      return mindIndex;
    },
    set mindIndex(value) {
      mindIndex = value;
    },
    get mindNext() {
      return mindNext;
    },
    set mindNext(value) {
      mindNext = value;
    },
    get clearArmed() {
      return clearArmed;
    },
    set clearArmed(value) {
      clearArmed = value;
    },
  });
  const inputs = [
    'lit',
    'talk',
    'sprinting',
    'flame',
    'sex',
    'pace',
    'speed',
    'phase',
    'los',
    'hunt',
    'power',
    'gear',
  ];
  for (let id of [...inputs, 'factor', 'moon'])
    $(id).oninput = () => {
      if (['sex', 'phase', 'speed', 'los', 'pace'].includes(id)) trail.length = 0;
      if (id === 'factor' || (id === 'moon' && $('mode').selectedIndex === 5)) changed();
      if (id === 'speed') $('pace').value = 'exact';
      if (id === 'hunt') $('mindTrigger').value = val('hunt');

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
        filtering: decisive(x) || x.id === 'move',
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
    if (i === 5) {
      openProfiles('base');
    } else {
      $('factor').value = 100;
      $('moon').checked = false;
      current = '';
      dirty = false;
      pending = '';
      $('nickname').value = '';
      for (let id of ['memo', ...settings.map((x) => x[0])]) $(id).value = '';
      refresh('');
      info('');
    }
    if (i < 5) preset(i);
    updateBar();
    draw();
  };
  $('limit').onchange = () => {
    resetGuide();
    changed();
    draw();
  };
  $('proofResult').onclick = () => moveFocus('result');
  $('toContract').onclick = () => {
    let d = $('contractDetails');
    d.open = true;
    d.querySelector('summary').focus({ preventScroll: true });
    d.scrollIntoView({ block: 'start' });
  };
  $('toEntry').onclick = () => moveFocus('entryPanel');
  $('toGuide').onclick = () => moveFocus('result');
  $('jump').onclick = () => moveFocus($('cards').hidden ? 'result' : 'cards');
  $('reset').onclick = () => {
    if (session.visiting) return;
    if (!confirm(tr('controller.commencer_une_nouvelle_enquete_les_indices'))) return;
    peerResetRound();
    dismissedGhosts.clear();
    rooms.resetRooms();
    sanity.mindReset();
    journal.matchReset();
    behavioral = false;
    resetGuide();
    panel('proof');
    states = {};
    held = {};
    contractSignature = '';
    seen.clear();
    for (let id of inputs) {
      if ($(id).tagName === 'SELECT') $(id).selectedIndex = 0;
      else $(id).value = '';
    }
    $('san').disabled = false;
    if ($('mode').selectedIndex !== 5) $('moon').checked = false;

    $('search').value = '';
    $('scope').value = '';
    $('groupCheck').value = '';
    filter();
    draw();
  };
  const skip = new Set(),
    trail = [];
  function resetGuide() {
    skip.clear();
    trail.length = 0;
  }
  function hiddenNote() {
    let n = hideExpert ? checks.filter((x) => x.expert && seen.has(x.id)).length : 0;
    return n ? ' · ' + tr('hiddenCount', { count: n }) : '';
  }
  const guideIcon = (name) => {
    const paths = {
      skip: 'M5 12h14M13 6l6 6-6 6',
      learn: 'M2 12Q12 -3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
      traits: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
      retry: 'M3 12a9 9 0 1 0 2.4-6.2M3 4v6h6',
      undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 1 1 0 11H12',
    };
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      paths[name] +
      '"/></svg>'
    );
  };
  function showGuide(r) {
    $('levelNote').textContent = hiddenNote().slice(3);
    $('behaviorMode').hidden = r.length < 2 && !behavioral;
    $('behaviorMode').setAttribute?.('aria-pressed', String(behavioral));
    $('behaviorMode').textContent = behavioral
      ? tr('controller.revenir_au_diagnostic_automatique')
      : tr('App.questions_de_comportement');
    const q = rules.nextQuestionFor(r, { skip, behavioral, rooms }),
      c = r.length;
    let html = '';
    if (q) {
      const [key, title, help, buttons] = q;
      html =
        '<h3>' +
        (key.startsWith('check:')
          ? '<span class="questionBadges">' + badge(lookup.get(key.slice(6))) + '</span>'
          : '') +
        title +
        '</h3><p>' +
        help +
        '</p><div class="answers">' +
        buttons
          .map(
            ([v, label, n]) =>
              '<button data-q="' +
              key +
              '" data-a="' +
              v +
              '">' +
              label +
              (n === undefined ? '' : '<span>' + tr('removedCount', { count: n }) + '</span>') +
              '</button>',
          )
          .join('') +
        '</div><button class="link" data-q="' +
        key +
        '" data-a="skip">' +
        guideIcon('skip') +
        ('<span>' + tr('controller.passer_la_question') + '</span></button>');
    } else if (c > 1)
      html =
        '<p>' +
        tr('controller.aucune_autre_question_pour_departager_ces') +
        (hideExpert ? ' ' + tr('controller.reaffiche_les_comportements_experts_pour_elargir') : '') +
        '</p><button class="link" data-action="traits">' +
        guideIcon('traits') +
        ('<span>' + tr('controller.voir_les_comportements') + '</span></button>');
    if (q && q[0].startsWith('check:'))
      html +=
        '<button class="link" data-action="learn" data-id="' +
        q[0].slice(6) +
        '">' +
        guideIcon('learn') +
        ('<span>' +
          tr('controller.comment_le_detecter') +
          '</span></button><button class="link" data-action="traits">') +
        guideIcon('traits') +
        ('<span>' + tr('controller.parcourir_les_observations') + '</span></button>');
    if (skip.size && c > 1)
      html +=
        '<button class="link" data-action="retry">' +
        guideIcon('retry') +
        ('<span>' + tr('controller.revoir_les_questions_passees') + '</span></button>');
    if (trail.length)
      html +=
        '<button class="link" data-action="undo">' +
        guideIcon('undo') +
        ('<span>' + tr('controller.annuler_la_derniere_reponse') + '</span></button>');
    let toolsAt = html.indexOf('<button class="link"');
    if (toolsAt >= 0)
      html = html.slice(0, toolsAt) + '<div class="guideTools">' + html.slice(toolsAt) + '</div>';
    $('guide').hidden = !html;
    if ($('guide').innerHTML !== html) $('guide').innerHTML = html;
  }
  $('guide').onclick = (e) => {
    let btn = e.target.closest('button');
    if (!btn) return;
    let { q, a, action } = btn.dataset;
    if (action === 'learn') {
      wiki.openLearn(btn.dataset.id);
      return;
    }
    if (action === 'traits') {
      $('scope').value = '';
      $('groupCheck').value = '';
      $('search').value = '';
      filter();
      panel('traits');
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
    } else if (['sex', 'pace', 'los'].includes(q)) {
      let old = val(q),
        phase = val('phase');
      $(q).value = a;
      if (q === 'pace') $('phase').value = 'base';
      trail.push(() => {
        $(q).value = old;
        if (q === 'pace') $('phase').value = phase;
      });
    }
    draw();
    moveFocus($('guide').hidden ? 'result' : 'guide');
  };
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
  function conditions(r) {
    let friendly = isFriendly(),
      broken = val('breaker') === 'Cassé',
      natural = val('hunt') === 'natural',
      meter = val('monitor') === 'Oui',
      has = (t) => r.some((g) => g.name === t);
    let only = {
      lit: 'Cauchemar',
      talk: 'Yokaï',
      sprinting: 'Kormos',
      flame: 'Onryo',
      power: 'Djinn',
      gear: 'Raiju',
    };
    for (let id of inputs.filter((id) => id !== 'sex')) {
      let off =
        friendly ||
        (['lit', 'talk', 'sprinting', 'flame'].includes(id) && (!natural || !meter)) ||
        (id === 'power' && broken) ||
        (id === 'sprinting' && val('run') === 'Désactivé') ||
        (only[id] && !has(only[id])) ||
        (id === 'speed' && val('pace') !== 'exact');
      toggleField(id, off);
    }
    toggleField('factor', friendly);
    for (let tab of document.querySelectorAll('nav button'))
      if (tab.dataset.panel === 'chase') {
        tab.hidden = friendly;
        tab.disabled = friendly;
      }
    if (friendly && !$('chase').hidden) panel('proof');
    $('huntHelp').textContent =
      (!meter
        ? tr('controller.moniteur_indisponible') + ' '
        : !natural
          ? tr('controller.chasse_maudite_ou_incertaine_seuils_ignores') + ' '
          : tr('controller.pour_les_seuils_indique_les_conditions') + ' ') +
      (broken ? tr('controller.disjoncteur_casse_precise_la_position_de') + ' ' : '') +
      tr('controller.les_champs_proposes_dependent_des_entites');
  }
  function liveHint(g) {
    let options = checks.filter(
      (x) => allowed(x) && x.types.includes(g.name) && x.w > 0 && !scopeFor(x, [g]).reason,
    );
    let hint = options.sort((a, b) => a.expert - b.expert || b.w - a.w)[0];
    return hint
      ? { label: hint.label, expert: hint.expert, filtering: decisive(hint) || hint.id === 'move' }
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
    conditions(remaining(rawPicks));
    syncProfile();
    let m = mindRead(),
      visible = mindSubset(rawPicks, m);
    sanity.mindPaint(rawPicks, visible);
    const orderedEvents = matchOrdered(),
      timelineCriteria = matchCriteria(orderedEvents);
    const timelineResult = matchFilterPool(visible, timelineCriteria);
    let r = remaining(timelineResult.pool)
        .map(rank)
        .sort((a, b) => b.score - a.score),
      c = r.length;
    journal.matchPaint(timelineResult, orderedEvents, timelineCriteria, c);
    showEvidence(n, dismissedGhosts.size ? r : proofPool);
    renderSigns();
    paintExclusions();
    $('contractSummary').textContent = [
      $('mode').selectedOptions[0]?.textContent.trim(),
      tr('evidenceCount', { count: n }),
      isFriendly() ? tr('controller.amicale') : val('factor') + ' %',
      $('moon').checked ? tr('ProfileDialog.lune_de_sang') : '',
      val('sex') === 'm' ? tr('App.masculin') : val('sex') === 'f' ? tr('App.feminin') : '',
    ]
      .filter(Boolean)
      .join(' · ');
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
          : visible.length
            ? tr('controller.toutes_les_pistes_sont_exclues')
            : tr('controller.indices_incompatibles');
    $('proofResult').textContent = tr('controller.diagnostic') + ' ' + title;
    $('count').textContent = title;
    $('jumpLabel').textContent = c ? tr('App.fiches') : tr('controller.conflit');
    $('jumpCount').textContent = c || '';
    $('jump').setAttribute('aria-label', c ? tr('controller.fiches') + c + ')' : tr('controller.conflit'));
    $('baseline').textContent =
      tr('controller.vitesse_standard_avant_detection') +
      ' ' +
      fmt(1.7 * mult()) +
      (' ' + tr('controller.m_s_multiplicateur_total') + ' ') +
      String(+mult().toFixed(4)).replace('.', decimal()) +
      '.';
    let msg = [];
    if (favoriteFilter() && proofPool.some((g) => g.name === 'Goryo'))
      msg.push(tr('controller.goryo_ecarte_par_le_changement_spontane'));
    if (seen.has('move') && !favoriteFilter())
      msg.push(tr('controller.filtre_de_changement_de_piece_suspendu'));
    if (m.on && rawPicks.length) {
      msg.push(
        tr('controller.releve') +
          m.id +
          ' · ' +
          mindPercent(m.avg) +
          (' ' + tr('controller.avant_la_chasse_2')),
      );
      if (visible.length < rawPicks.length)
        msg.push(
          tr('controller.filtre_de_sante_mentale') +
            ' ' +
            (rawPicks.length - visible.length) +
            (rawPicks.length - visible.length === 1
              ? ' ' + tr('controller.piste_masquee_sur') + ' '
              : ' ' + tr('controller.pistes_masquees_sur') + ' ') +
            rawPicks.length +
            '. ' +
            tr('editableEvidence'),
        );
      else if (!rawPicks.some((g) => mindAllowed(g.name, m)))
        msg.push(tr('controller.releve_incompatible_avec_les_seuils_filtre'));
    }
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
    if (!isFriendly() && val('pace') === 'exact' && !(num('speed', 8) > 0))
      msg.push(tr('controller.saisis_une_vitesse_positive_de_8'));

    if (c > 1 && r[0].score > r[1].score && r[0].score > 0)
      msg.push(tr('controller.premiere_piste') + ' ' + ghostName(r[0].name) + '.');

    if (!c && visible.length) msg.push(tr('controller.les_exclusions_manuelles_ecartent_toutes_les'));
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
      info: isFriendly() ? '' : plainRead(g.info),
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
    $('rewardLeads').hidden = true;
    $('rewardLeads').innerHTML = '';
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
      $('rewardLeads').hidden = false;
      $('rewardLeads').innerHTML = hits.length
        ? '<details open><summary>' +
          tr('controller.ecart_possible_sur_un_seul_reglage') +
          hits.length +
          (')</summary><p>' + tr('controller.chaque_ligne_explique_a_elle_seule') + '</p>') +
          hits
            .map(
              ([k, v]) =>
                '<button class="costRow" data-edit="' +
                k +
                '"><span>' +
                fieldName(k) +
                '<small>' +
                gameText(k, val(k)) +
                ' → ' +
                (k === 'chosen' && v !== 'Aléatoire' ? tr('contracts.entite_imposee') : gameText(k, v)) +
                '</small></span><b>↗</b></button>',
            )
            .join('') +
          '</details>'
        : '<p>' + tr('controller.aucun_reglage_isole_ne_suffit_dans') + '</p>';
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
    let html = '';
    for (let row of r.rows) {
      const { k, points, show, ratio, why, pending } = row;
      if (['startSan', 'chosen', 'setup'].includes(k))
        html +=
          '<h3>' +
          {
            startSan: tr('ProfileDialog.joueur'),
            chosen: tr('ProfileDialog.entite'),
            setup: tr('App.contrat'),
          }[k] +
          '</h3>';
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
      html +=
        '<button type="button" class="costRow" data-edit="' +
        k +
        '"><span>' +
        fieldName(k) +
        '<small>' +
        escapeLabel(show && show !== p[k] ? show : gameText(k, p[k])) +
        (why ? ' · ' + why : '') +
        '</small></span><b class="' +
        state +
        '">' +
        effect +
        '</b></button>';
    }
    $('rewardRows').innerHTML = html;
  }
  $('lobbyValue').oninput = () => rewardCompare(rewardFor(capture('')));
  $('rewardBtn').onclick = () => {
    chooseScreen('rewardPage');
    refreshReward();
    moveFocus('rewardHead');
  };
  $('rewardLeads').onclick = $('rewardRows').onclick = (e) => {
    let btn = e.target.closest('[data-edit]');
    if (!btn) return;
    let k = btn.dataset.edit;
    if (!+val('limit') && ['uvChance', 'uvTime'].includes(k)) k = 'limit';
    if (k === 'fusemap' && val('breaker') === 'Cassé') k = 'breaker';
    if (isFriendly() && ['factor', 'duration', 'grace', 'extend'].includes(k)) k = 'friendly';
    let el = $(k === 'limit' ? 'ghostLimit' : k === 'factor' ? 'ghostFactor' : k);
    chooseScreen(el.closest('.pPage').id);
    moveFocus(el.id);
  };
  const profileSections = [
    [
      ['Tracker.sante_mentale', 'startSan meds drain'],
      ['controller.deplacement', 'run player'],
      ['controller.equipement', 'light keep'],
    ],
    [
      ['controller.identification_et_vitesse', 'chosen ghostFactor'],
      ['controller.comportement', 'roam room inter event'],
      ['App.chasse', 'friendly grace duration extend'],
      ['App.preuves', 'ghostLimit uvChance uvTime'],
    ],
    [
      ['controller.debut_du_contrat', 'setup weather doors hiding'],
      ['controller.moniteurs_et_electricite', 'monitor activity breaker fusemap'],
      ['controller.objets_maudits', 'curse item1 item2 item3 item4 item5 item6 item7'],
    ],
  ];
  // The option values are shared by saved profiles and WebRTC peers.
  // Change only the text when switching languages.
  const profileTitles = ['ProfileDialog.joueur', 'ProfileDialog.entite', 'App.contrat'];
  const profileLabels = [];
  for (const [i, sections] of profileSections.entries()) {
    const page = document.createElement('div');
    page.id = 'p' + i;
    page.className = 'pPage';
    page.hidden = true;
    const heading = document.createElement('h3');
    page.append(heading);
    profileLabels.push(() => {
      heading.textContent = tr(profileTitles[i]);
    });
    for (const [title, keys] of sections) {
      const group = document.createElement('div');
      group.className = 'profileGroup';
      const subtitle = document.createElement('h4');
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
        const key = { ghostLimit: 'limit', ghostFactor: 'factor' }[id] || id;
        label.append(text, select);
        fields.append(label);
        profileLabels.push(() => {
          text.data = fieldName(key);
        });
        // The two mirrored controls are populated from the contract below.
        if (key !== id) continue;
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
    $('active').textContent = [
      current || ($('mode').selectedIndex === 5 ? tr('controller.personnalise') : ''),
      dirty ? tr('controller.non_enregistre') : '',
      temporary ? tr('controller.session_uniquement') : '',
    ]
      .filter(Boolean)
      .join(' · ');
    $('active').title = $('active').textContent;
    $('backup').disabled = !saved.length;
    renderSaved();
  }
  function refresh(name) {
    $('pick').value = name || '';
    updateBar();
  }
  function capture(name) {
    return {
      name,
      limit: val('limit'),
      factor: val('factor'),
      moon: $('moon').checked,
      memo: val('memo'),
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
    for (let id of ['limit', 'factor', 'memo', ...settings.map((s) => s[0])]) $(id).value = p[id];
    $('moon').checked = p.moon;
    $('nickname').value = current = p.name;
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
      info(tr('controller.saisis_un_nom_pour_enregistrer_ces'));
      $('nickname').focus();
      return;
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
  for (let id of ['memo', ...settings.map((x) => x[0])])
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
    rules,
    $,
    val,
    plainRead,
    seen,
    dismissedGhosts,
    badge,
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
    for (let b of profiles.querySelectorAll('[data-screen]'))
      b.setAttribute('aria-pressed', String(b.dataset.screen === key));
    for (let screen of profiles.querySelectorAll('.pPage')) screen.hidden = screen.id !== key;
    $('pBody').scrollTop = 0;
    profiles.scrollTop = 0;
  }
  function syncProfile() {
    $('pCurrent').textContent =
      current || $('mode').selectedOptions[0]?.textContent.trim() || tr('controller.personnalise');
    $('ghostLimit').value = val('limit');
    $('ghostFactor').value = val('factor');
    toggleField('ghostFactor', isFriendly());
    refreshReward();
    $('pLimit').value = val('limit');
    $('pFactor').value = val('factor');
    $('pMoon').checked = $('moon').checked;
    toggleField('pFactor', isFriendly());
  }
  for (let [to, from] of [
    ['pLimit', 'limit'],
    ['pFactor', 'factor'],
    ['ghostLimit', 'limit'],
    ['ghostFactor', 'factor'],
  ])
    $(to).innerHTML = $(from).innerHTML;
  $('pLimit').onchange = () => {
    $('limit').value = val('pLimit');
    $('limit').onchange();
  };
  $('pFactor').onchange = () => {
    $('factor').value = val('pFactor');
    $('factor').oninput();
  };
  $('ghostLimit').onchange = () => {
    $('pLimit').value = val('ghostLimit');
    $('pLimit').onchange();
  };
  $('ghostFactor').onchange = () => {
    $('pFactor').value = val('ghostFactor');
    $('pFactor').onchange();
  };
  $('pMoon').onchange = () => {
    $('moon').checked = $('pMoon').checked;
    changed();
    draw();
  };
  function openProfiles(key = 'base') {
    pending = '';
    $('lobbyValue').value = '';
    syncProfile();
    renderSaved();
    chooseScreen(key);
    if (!profiles.open) profiles.showModal();
  }
  $('openProfiles').onclick = () => openProfiles();
  $('pClose').onclick = $('pDone').onclick = () => profiles.close();
  profiles.onclose = () => {
    pending = '';
    if (!temporary) info(dirty ? tr('controller.reglages_appliques_a_cette_enquete_profil') : '');
  };
  for (let b of profiles.querySelectorAll('[data-screen]')) b.onclick = () => chooseScreen(b.dataset.screen);
  $('copyProfile').onclick = () => {
    pending = '';
    $('nickname').value = '';
    chooseScreen('base');
    $('nickname').focus();
    info(tr('controller.choisis_un_nouveau_nom_pour_enregistrer'));
  };
  const escapeLabel = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  function renderSaved() {
    $('savedNumber').textContent = saved.length;
    $('savedCards').innerHTML =
      saved
        .map(
          (p, i) =>
            '<div class="savedRow"><div><strong>' +
            escapeLabel(p.name) +
            '</strong>' +
            (current === p.name
              ? '<b> · ' + (dirty ? tr('controller.modifie') : tr('controller.actif')) + '</b>'
              : '') +
            '<p>' +
            times(rewardFor(p).value) +
            ' · ' +
            tr('evidenceCount', { count: +p.limit }) +
            ' · ' +
            (p.friendly === 'Oui' ? tr('contracts.entite_amicale') : p.factor + ' %') +
            (p.moon ? ' ' + tr('controller.lune_de_sang') : '') +
            '</p></div><button data-action="load" data-index="' +
            i +
            '" aria-label="' +
            tr('controller.charger') +
            ' ' +
            escapeLabel(p.name) +
            ('">' + tr('controller.charger') + '</button><button data-action="remove" data-index="') +
            i +
            '" aria-label="' +
            tr('Tracker.supprimer') +
            ' ' +
            escapeLabel(p.name) +
            ('">' + tr('Tracker.supprimer') + '</button></div>'),
        )
        .join('') ||
      '<div class="noProfiles">' + tr('controller.aucun_profil_enregistre_nomme_les_reglages') + '</div>';
  }
  $('savedCards').onclick = (e) => {
    let b = e.target.closest('button[data-action]');
    if (!b) return;
    let p = saved[+b.dataset.index];
    if (!p) return;
    $('pick').value = p.name;
    if (b.dataset.action === 'load') {
      loadChosen();
      if (!pending) {
        chooseScreen('base');
        moveFocus('pLimit');
      }
    } else {
      removeChosen();
      if (!pending) moveFocus('savedCards');
    }
  };
  $('nickname').onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveProfile();
    }
  };

  function moveFocus(id) {
    let el = $(id);
    if (el && !el.hidden) {
      el.focus?.({ preventScroll: true });
      el.scrollIntoView?.({
        block: ['entryPanel', 'result', 'cards', 'matchJump'].includes(id) ? 'start' : 'nearest',
      });
    }
  }
  if (typeof IntersectionObserver === 'function') {
    const shortcuts = [...document.querySelectorAll('#mobileNav [data-target]')],
      visible = new Map();
    spy = new IntersectionObserver(
      (entries) => {
        for (let e of entries) visible.set(e.target.id, e.isIntersecting);
        let on = shortcuts.find((b) => visible.get(b.dataset.target));
        for (let b of shortcuts)
          b === on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
      },
      { rootMargin: '-38% 0px -61% 0px' },
    );
    for (let b of shortcuts) spy.observe($(b.dataset.target));
  }

  // Recherche de la pièce favorite. Les notes locales ne pilotent jamais le solveur.
  const rooms = setupRooms({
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
    escapeLabel,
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
  const peerOptions = [...new Set(['mode', 'limit', 'factor', ...inputs, ...settings.map(([id]) => id)])];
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
      $('reset').disabled = true;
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
      $('nickname').value = local.nickname;
      $('reset').disabled = false;
      peerApply(local.state);
      rooms.roomSerial = local.roomSerial;
      refresh(current);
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
      mental: { history: mindHistory, selected: mindIndex, filter: $('mindFilter').checked },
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
      mindHistory = structuredClone(snapshot.mental.history);
      mindIndex = snapshot.mental.selected;
      mindNext = mindHistory.reduce((max, point) => Math.max(max, point.id + 1), 1);
      $('mindFilter').checked = snapshot.mental.filter;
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
  $('peerOpen').onclick = () => {
    session.peerRender();
    $('peerDialog').showModal();
  };
  $('peerClose').onclick = () => $('peerDialog').close();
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

  sanity.mindReset();
  preset(2);
  startup();
  let activeLanguage = document.documentElement.lang;
  const unsubscribe = language.subscribe((code) => {
    if (activeLanguage === code) return;
    activeLanguage = code;
    queueMicrotask(() => {
      translateSettings();
      rooms.translateSignals();
      wiki.translateCategories();
      info('');
      updateBar();
      draw();
    });
  });
  return {
    proof(k, v) {
      if (setProof(k, v)) {
        trail.length = 0;
        draw();
      }
    },
    destroy() {
      unsubscribe();
      clearInterval(journal.clockTimer);
      spy?.disconnect();
      session.destroy();
    },
  };
}
