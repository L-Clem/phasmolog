import { tr, ghostName } from '../i18n/index.js';
import {
  E,
  data,
  female,
  speeds,
  ranges,
  fixed,
  limits,
  checks,
  lookup,
  book,
  lessons,
  keys,
} from '../domain/catalog.js';
import { flushSync } from 'svelte';
export function setupWiki(context) {
  const {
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
  } = context;
  const { solve, allowed, decisive, signCaption, blockReason, activePicks, scopeFor, canMark, mult, fmt } =
    context.rules;
  const names = data.map((d) => d[0]),
    dialog = $('wiki');
  let activeName = '',
    backStack = [];
  const tagList = (a) => a.map((v) => '<span>' + v + '</span>').join('');
  const speedsFor = (t) =>
    t === 'Le Mimic'
      ? tr('wiki.selon_imitation')
      : (speeds[t] || [1.7])
          .map((x) => fmt(x * mult()))
          .join(ranges.includes(t) ? ' ' + tr('Tracker.a') + ' ' : ' / ') + ' m/s';
  const threshold = (t) =>
    t === 'Le Mimic'
      ? tr('wiki.selon_imitation')
      : limits[t]?.[1]
        ? tr(limits[t][1])
        : (limits[t]?.[0] ?? 50) + ' %';
  function clueList(t) {
    let [, code, must] = data.find((d) => d[0] === t),
      n = +val('limit');
    return [...code]
      .map((k) => E[k] + (must === k && n > 0 && n < 3 ? ' ' + tr('controller.imposee') : ''))
      .concat(t === 'Le Mimic' ? [tr('wiki.orbes_bonus')] : []);
  }
  function comp(t, u) {
    let n = +val('limit'),
      live = solve(n, context.states),
      both = [t, u].every((name) => live.some((g) => g.name === name)),
      all = both ? live : solve(n, {}),
      possible = (name) =>
        keys.filter(
          (k) =>
            (!both || !context.states[k]) &&
            all.find((g) => g.name === name).options.some((v) => v.includes(k)),
        );
    let a = possible(t),
      b = possible(u),
      exclusive = (x, y) =>
        x
          .filter((k) => !y.includes(k))
          .map((k) => E[k])
          .join(', ') || tr('option.Aucune');
    let one = (name) => '<div><strong>' + ghostName(name) + '</strong><p>' + book[name].title + '</p></div>';
    let line = (label, x, y) =>
      '<div class="wlabel">' +
      label +
      '</div><div class="twocol"><div><span class="compareName">' +
      ghostName(t) +
      '</span>' +
      x +
      '</div><div><span class="compareName">' +
      ghostName(u) +
      '</span>' +
      y +
      '</div></div>';
    return (
      '<div class="twocol">' +
      one(t) +
      one(u) +
      '</div>' +
      line(
        (both
          ? tr('wiki.preuves_restantes_qui_departagent_quota') + ' '
          : tr('wiki.comparaison_theorique_hors_observations_quota') + ' ') + n + '/3',
        exclusive(a, b),
        exclusive(b, a),
      ) +
      line(tr('wiki.vitesse_du_contrat'), speedsFor(t), speedsFor(u)) +
      line(tr('wiki.seuil_de_chasse'), threshold(t), threshold(u)) +
      line(tr('wiki.test_de_terrain'), book[t].test, book[u].test) +
      ('<p>' + tr('wiki.les_preuves_exclusives_distinguent_ces_deux') + '</p><button data-entity="') +
      u +
      ('">' + tr('wiki.ouvrir_la_fiche') + ' ') +
      ghostName(u) +
      '</button>'
    );
  }
  function indexWiki() {
    let query = norm(val('wikiQuery').trim()),
      found = names.filter((t) =>
        norm([ghostName(t), ...clueList(t), ...Object.values(book[t])].join(' ')).includes(query),
      );
    $('directory').innerHTML =
      found
        .map(
          (t) =>
            '<button data-entity="' +
            t +
            '"><strong>' +
            ghostName(t) +
            '</strong><span>' +
            book[t].title +
            '</span></button>',
        )
        .join('') || '<p>' + tr('wiki.aucune_fiche_trouvee') + '</p>';
  }
  function proofText(g) {
    let rem = keys.filter((k) => !context.states[k] && g.options.some((v) => v.includes(k)));
    return rem.length
      ? tr('wiki.a_chercher_encore') +
          ' ' +
          rem
            .map((k) => E[k] + (g.name === 'Le Mimic' && k === 'o' ? ' ' + tr('controller.bonus') : ''))
            .join(', ') +
          '.'
      : tr('wiki.plus_de_preuve_a_chercher_pour');
  }
  function wikiPage(t) {
    activeName = t;
    $('wikiBack').hidden = !t;
    $('wikiIndex').hidden = !!t;
    $('wikiBody').hidden = !t;
    $('wikiTitle').textContent = t ? ghostName(t) : tr('GhostDialog.wiki_des_entites');
    $('wikiScroll').scrollTop = 0;
    dialog.scrollTop = 0;
    if (!t) {
      indexWiki();
      return;
    }
    let live = activePicks(),
      w = book[t],
      n = +val('limit'),
      remaining = solve(n, context.states).find((g) => g.name === t),
      viable = live.map((g) => g.name),
      others = names.filter((x) => x !== t),
      links = [...new Set([...w.links, ...viable.filter((x) => x !== t), ...others])];
    let applicable = checks.filter(
      (x) =>
        allowed(x) &&
        x.types.includes(t) &&
        ((scopeFor(x, live).direct.includes(t) && canMark(x, live)) || seen.has(x.id)),
    );
    let selected = w.links.find((x) => viable.includes(x)) || viable.find((x) => x !== t) || links[0];
    const quota = n === 0 ? tr('wiki.ce_contrat_n_affiche_aucune_preuve')
      : n < 3 ? tr('contractEvidence', { count: n }) : '';
    const proofLine = [
      quota,
      t === 'Le Mimic' && quota ? tr('wiki.orbes_bonus_en_plus') : '',
      remaining && (n || t === 'Le Mimic') && keys.some((k) => context.states[k])
        ? proofText(remaining) : '',
    ].filter(Boolean).join(' ');
    const acceleration = t === 'Le Mimic' ? '' : fixed.includes(t)
      ? tr('investigation.pas_d_acceleration_progressive_en_te')
      : tr('investigation.peut_accelerer_en_te_voyant');
    const possible = viable.includes(t);
    const steps = w.test.split(/(?<=[.!?])\s+/);
    $('wikiBody').innerHTML =
      `<div class="ghostOverview">
        <div class="ghostHeadline">
          <h3>${w.title}</h3>
          <span class="ghostStatus" data-possible="${possible}">${possible ? tr('wiki.encore_possible') : tr('wiki.ecartee_ici')}</span>
        </div>
        <dl class="ghostFacts">
          <div class="ghostEvidence">
            <dt>${tr('wiki.preuves_du_wiki')}</dt>
            <dd class="wchips">${tagList(clueList(t))}</dd>
            ${proofLine ? '<dd class="proofNote">' + proofLine + '</dd>' : ''}
          </div>
          <div><dt>${tr('wiki.vitesse_contrat')}</dt><dd>${speedsFor(t)}</dd></div>
          <div><dt>${tr('wiki.chasse_naturelle')}</dt><dd>${threshold(t)}</dd></div>
        </dl>
        <p>${acceleration} ${female.includes(t) ? tr('wiki.feminin_seulement') : tr('wiki.homme_ou_femme')}</p>
      </div>
      <h3>${tr('wiki.comment_verifier')}</h3>
      <ol class="fieldTest">${steps.map((step) => '<li>' + step + '</li>').join('')}</ol>
      <h3>${tr('wiki.en_bref')}</h3>
      <p>${w.how}</p>
      <div class="pitfalls"><h3>${tr('wiki.a_ne_pas_confondre')}</h3>
      <p>${w.trap}</p>
      <div class="relatedEntities">` +
      w.links.map((u) => '<button data-entity="' + u + '">' + ghostName(u) + ' ↗</button>').join('') +
      ('</div></div><details id="wikiChecks"><summary>' + tr('wiki.tests_du_carnet') +
        ' (' + applicable.length + ')</summary><div class="wchecks">') +
      (applicable.length
        ? ''
        : '<p class="readPara">' + tr('wiki.aucun_test_disponible_avec_ces_filtres') + '</p>') +
      applicable
        .map(
          (x) =>
            '<button data-mark="' +
            x.id +
            '" aria-pressed="' +
            seen.has(x.id) +
            '" ' +
            (!canMark(x, live) && !seen.has(x.id) ? 'disabled' : '') +
            '>' +
            (seen.has(x.id) ? '✓ ' : '') +
            x.label +
            '<small>' +
            badge(x) +
            scopeText(x, scopeFor(x, live)) +
            '</small></button><button class="lessonLink" data-read="' +
            x.id +
            ('">' + tr('wiki.guide_pas_a_pas') + '</button>'),
        )
        .join('') +
      ('</div></details><details id="wikiCompare"><summary>' +
        tr('wiki.comparer') +
        '</summary><select aria-label="' +
        tr('compareGhost') +
        '" id="versus">') +
      links
        .map(
          (u) =>
            '<option value="' +
            u +
            '" ' +
            (u === selected ? 'selected' : '') +
            '>' +
            ghostName(u) +
            (viable.includes(u) ? ' ' + tr('wiki.ok') : '') +
            '</option>',
        )
        .join('') +
      '</select><div id="comparison">' +
      comp(t, selected) +
      '</div></details>';
    $('versus').onchange = () => {
      $('comparison').innerHTML = comp(t, val('versus'));
    };
  }
  function openWiki(t = '') {
    backStack = [];
    $('wikiQuery').value = '';
    wikiPage(t);
    dialog.showModal();
    $('wikiScroll').scrollTop = 0;
    if (!t) moveFocus('wikiQuery');
    else moveFocus('wikiTitle');
  }
  $('openWiki').onclick = () => openWiki();
  $('wikiClose').onclick = () => dialog.close();
  $('wikiQuery').oninput = indexWiki;
  $('wikiBack').onclick = () => {
    let entry = backStack.pop();
    wikiPage(entry?.name || '');
    if (entry?.other) {
      $('wikiCompare').open = entry.compare;
      $('wikiChecks').open = entry.checks;
      $('versus').value = entry.other;
      $('versus').onchange();
    }
    $('wikiScroll').scrollTop = entry?.scroll || 0;
    dialog.scrollTop = entry?.scroll || 0;
  };
  $('wikiScroll').onclick = (e) => {
    let learnButton = e.target.closest('button[data-read]');
    if (learnButton) {
      dialog.close();
      openLearn(learnButton.dataset.read);
      return;
    }
    let mark = e.target.closest('button[data-mark]');
    if (mark) {
      let id = mark.dataset.mark;
      trail.length = 0;
      skip.delete('check:' + id);
      if (seen.has(id)) seen.delete(id);
      else if (canMark(lookup.get(id), activePicks())) seen.add(id);
      mark.setAttribute('aria-pressed', seen.has(id));
      mark.firstChild.textContent = (seen.has(id) ? '✓ ' : '') + lookup.get(id).label;
      mark.disabled = !canMark(lookup.get(id), activePicks()) && !seen.has(id);
      let pos = $('list').scrollTop;
      draw();
      $('list').scrollTop = pos;
      return;
    }
    let b = e.target.closest('button[data-entity]');
    if (!b) return;
    backStack.push({
      name: activeName,
      other: activeName ? val('versus') : '',
      compare: $('wikiCompare')?.open,
      checks: $('wikiChecks')?.open,
      scroll: $('wikiScroll').scrollTop + dialog.scrollTop,
    });
    wikiPage(b.dataset.entity);
    $('wikiBack').focus();
  };
  $('list').onclick = (e) => {
    let btn = e.target.closest('[data-dismiss]');
    if (btn) {
      let list = $('list'),
        pos = list.scrollTop,
        idx = Array.from(list.querySelectorAll('[data-dismiss]')).indexOf(btn);
      dismissedGhosts.add(btn.dataset.dismiss);
      draw();
      list.scrollTop = pos;
      flushSync();
      let next = list.querySelectorAll('[data-dismiss]');
      if (next.length) next[Math.min(idx, next.length - 1)].focus({ preventScroll: true });
      else moveFocus('result');
      return;
    }
    let card = e.target.closest('article');
    if (card) openWiki(card.querySelector('[data-dismiss]').dataset.dismiss);
  };

  function scopeText(x, a) {
    if (decisive(x))
      return a.mimic && !a.direct.length
        ? tr('wiki.seul_le_mimic_peut_encore_reproduire')
        : a.reason || signCaption(x);
    let msg =
      a.reason ||
      (x.w < 0 ? tr('wiki.va_contre') + ' ' : tr('wiki.piste') + ' ') + a.direct.map(ghostName).join(', ');
    if (a.mimic) msg += ' ' + tr('wiki.imitation_possible_par_le_mimic');
    return msg;
  }
  function searchCheck(x, q) {
    let lesson = lessons.get(x.id),
      hay = norm(
        [
          lesson.title,
          x.label,
          tr('category.' + x.cat),
          ...x.types.map(ghostName),
          lesson.kit,
          lesson.test,
          lesson.trap,
          x.id === 'near' || x.id.startsWith('tele') ? tr('wiki.spawn_teleportation_apparition_loin') : '',
        ].join(' '),
      );
    return norm(q.trim())
      .split(/\s+/)
      .every((word) => hay.includes(word));
  }
  const cats = [...new Set(checks.map((x) => x.cat))];
  function translateCategories() {
    $('learnCat').innerHTML =
      '<option value="">' +
      tr('TraitsPanel.tous_les_themes') +
      '</option>' +
      cats.map((c) => '<option value="' + c + '">' + tr('category.' + c) + '</option>').join('');
  }
  translateCategories();
  const learn = $('learn');
  let lessonId = '',
    listPos = 0;
  function lessonIndex() {
    lessonId = '';
    $('learnBack').hidden = true;
    $('learnTitle').hidden = false;
    $('learnTools').hidden = false;
    let r = activePicks(),
      cat = val('learnCat'),
      q = val('learnSearch'),
      mode = val('learnMode');
    let pool = checks
      .filter(allowed)
      .filter((x) => (mode === 'live' ? !scopeFor(x, r).reason : mode === 'picked' ? seen.has(x.id) : true));
    updateGroups('learnCat', pool);
    cat = val('learnCat');
    let items = pool.filter((x) => (!cat || x.cat === cat) && searchCheck(x, q));
    $('learnCount').textContent = items.length + ' / ' + checks.length + (' ' + tr('wiki.fiches'));
    $('learnContent').innerHTML =
      cats
        .map((c) => {
          let rows = items.filter((x) => x.cat === c);
          if (!rows.length) return '';
          return (
            '<h3>' +
            tr('category.' + c) +
            '</h3><div class="learnGrid">' +
            rows
              .map(
                (x) =>
                  '<button data-lesson="' +
                  x.id +
                  '"><strong>' +
                  badge(x) +
                  (seen.has(x.id) ? '✓ ' : '') +
                  lessons.get(x.id).title +
                  '</strong><span>' +
                  (mode === 'live' ? scopeFor(x, r).direct : x.types).map(ghostName).join(' · ') +
                  '</span><em>' +
                  lessons.get(x.id).kit +
                  '</em></button>',
              )
              .join('') +
            '</div>'
          );
        })
        .join('') || '<p>' + tr('wiki.aucune_fiche_pour_ces_filtres') + '</p>';
    $('learnScroll').scrollTop = 0;
  }
  function lessonPage(id) {
    let x = lookup.get(id),
      l = lessons.get(id),
      r = activePicks(),
      a = scopeFor(x, r),
      on = seen.has(id),
      locked = blockReason(id);
    if (!lessonId) listPos = $('learnScroll').scrollTop + learn.scrollTop;
    learn.scrollTop = 0;
    lessonId = id;
    $('learnTools').hidden = true;
    $('learnBack').hidden = false;
    $('learnTitle').hidden = true;
    let relatedItems = checks
      .filter(
        (z) =>
          allowed(z) &&
          z !== x &&
          z.types.some((t) => x.types.includes(t)) &&
          (val('learnMode') !== 'live' || !scopeFor(z, r).reason),
      )
      .slice(0, 4);
    $('learnContent').innerHTML =
      '<div class="whero"><small>' +
      tr('category.' + x.cat).toUpperCase() +
      '</small><h2>' +
      badge(x) +
      l.title +
      '</h2>' +
      plainRead(x.label) +
      '<div class="wchips">' +
      tagList(x.types.map(ghostName)) +
      '</div>' +
      plainRead(signCaption(x)) +
      ('</div><h3>' + tr('wiki.materiel') + '</h3>') +
      plainRead(l.kit) +
      ('<h3>' + tr('wiki.etapes') + '</h3>') +
      plainRead(l.test) +
      ('<div class="pitfalls"><h3>' + tr('wiki.attention') + '</h3>') +
      plainRead(l.trap) +
      ('</div><h3>' + tr('wiki.dans_ton_enquete') + '</h3>') +
      plainRead(scopeText(x, a)) +
      (a.mimic ? plainRead(tr('wiki.le_mimic_peut_imiter_ce_signe')) : '') +
      '<button id="learnToggle" ' +
      (!on && (locked || (a.reason && !a.mimic)) ? 'disabled' : '') +
      '>' +
      (on ? tr('wiki.retirer_cette_observation') : tr('wiki.ajouter_aux_observations')) +
      ('</button><h3>' + tr('wiki.entites_liees') + '</h3><div class="wtools">') +
      x.types.map((t) => '<button data-open="' + t + '">' + ghostName(t) + ' ↗</button>').join('') +
      '</div>' +
      (relatedItems.length
        ? '<h3>' +
          tr('wiki.tests_proches') +
          '</h3><div class="wtools">' +
          relatedItems
            .map((z) => '<button data-lesson="' + z.id + '">' + lessons.get(z.id).title + '</button>')
            .join('') +
          '</div>'
        : '');
    $('learnScroll').scrollTop = 0;
  }
  function openLearn(id, mode = 'live') {
    $('learnSearch').value = '';
    $('learnCat').value = '';
    $('learnMode').value = mode;
    learn.scrollTop = 0;
    lessonIndex();
    learn.showModal();
    if (id) {
      lessonPage(id);
      moveFocus('learnBack');
    } else moveFocus('learnSearch');
  }
  $('learnHeader').onclick = () => openLearn('', '');
  $('learnClose').onclick = () => learn.close();
  $('learnBack').onclick = () => {
    lessonIndex();
    $('learnScroll').scrollTop = listPos;
    learn.scrollTop = listPos;
    moveFocus('learnSearch');
  };
  $('learnSearch').oninput = $('learnCat').onchange = $('learnMode').onchange = lessonIndex;
  $('learnContent').onclick = (e) => {
    let b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.lesson) {
      lessonPage(b.dataset.lesson);
      $('learnBack').focus();
      return;
    }
    if (b.dataset.open) {
      learn.close();
      openWiki(b.dataset.open);
      return;
    }
    if (b.id === 'learnToggle') {
      let y = $('learnScroll').scrollTop + learn.scrollTop;
      trail.length = 0;
      skip.delete('check:' + lessonId);
      if (seen.has(lessonId)) seen.delete(lessonId);
      else if (canMark(lookup.get(lessonId), activePicks())) seen.add(lessonId);
      draw();
      lessonPage(lessonId);
      $('learnScroll').scrollTop = y;
      learn.scrollTop = y;
      moveFocus('learnToggle');
    }
  };
  $('obs').onclick = (e) => {
    let b = e.target.closest('button[data-lesson]');
    if (b) openLearn(b.dataset.lesson);
  };
  return {
    translateCategories,
    scopeText,
    searchCheck,
    learn,
    get lessonId() {
      return lessonId;
    },
    lessonIndex,
    openLearn,
  };
}
