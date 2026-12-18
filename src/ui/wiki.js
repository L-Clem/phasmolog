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
    view,
    difficulty,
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
  function compare(t, u) {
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
    const quota = both ? tr('wiki.preuves_restantes_qui_departagent_quota')
      : tr('wiki.comparaison_theorique_hors_observations_quota');
    return {
      entities: [t, u].map((name) => ({ name: ghostName(name), title: book[name].title })),
      rows: [
        [quota + ' ' + n + '/3', exclusive(a, b), exclusive(b, a)],
        [tr('wiki.vitesse_du_contrat'), speedsFor(t), speedsFor(u)],
        [tr('wiki.seuil_de_chasse'), threshold(t), threshold(u)],
        [tr('wiki.test_de_terrain'), book[t].test, book[u].test],
      ],
    };
  }
  function indexWiki() {
    let query = norm(val('wikiQuery').trim()),
      found = names.filter((t) =>
        norm([ghostName(t), ...clueList(t), ...Object.values(book[t])].join(' ')).includes(query),
      );
    view.directory = found.map((name) => ({
      name, title: ghostName(name), description: book[name].title,
    }));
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
  function wikiPage(t, history) {
    activeName = t;
    $('wikiScroll').scrollTop = 0;
    dialog.scrollTop = 0;
    if (!t) {
      view.ghostPage = null;
      indexWiki();
      flushSync();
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
    view.ghostPage = {
      name: t, title: w.title, possible, clues: clueList(t), proofLine, steps, history,
      speed: speedsFor(t), threshold: threshold(t), acceleration, how: w.how, trap: w.trap,
      sex: female.includes(t) ? tr('wiki.feminin_seulement') : tr('wiki.homme_ou_femme'),
      related: w.links, selected,
      options: links.map((name) => ({
        name, label: ghostName(name) + (viable.includes(name) ? ' ' + tr('wiki.ok') : ''),
      })),
      tests: applicable.map((x) => ({
        id: x.id, label: x.label, checked: seen.has(x.id), difficulty: difficulty(x),
        disabled: !canMark(x, live) && !seen.has(x.id), scope: scopeText(x, scopeFor(x, live)),
      })),
    };
    flushSync();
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
  $('wikiQuery').oninput = indexWiki;
  function backToGhosts() {
    let entry = backStack.pop();
    wikiPage(entry?.name || '', entry);
    moveFocus(entry?.name ? 'wikiBack' : 'wikiQuery');
    $('wikiScroll').scrollTop = entry?.scroll || 0;
    dialog.scrollTop = entry?.scroll || 0;
  }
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
      const test = view.ghostPage.tests.find((item) => item.id === id);
      test.checked = seen.has(id);
      test.disabled = !canMark(lookup.get(id), activePicks()) && !test.checked;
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
  const learn = $('learn');
  let lessonId = '',
    listPos = 0;
  function lessonIndex() {
    lessonId = '';
    view.lesson = null;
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
    view.groups = cats.map((category) => ({
      category,
      entries: items.filter((x) => x.cat === category).map((x) => ({
        id: x.id, difficulty: difficulty(x), checked: seen.has(x.id),
        title: lessons.get(x.id).title, kit: lessons.get(x.id).kit,
        description: (mode === 'live' ? scopeFor(x, r).direct : x.types).map(ghostName).join(' · '),
      })),
    })).filter((group) => group.entries.length);
    flushSync();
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
    let relatedItems = checks
      .filter(
        (z) =>
          allowed(z) &&
          z !== x &&
          z.types.some((t) => x.types.includes(t)) &&
          (val('learnMode') !== 'live' || !scopeFor(z, r).reason),
      )
      .slice(0, 4);
    view.lesson = {
      category: x.cat, difficulty: difficulty(x), title: l.title, types: x.types,
      description: plainRead(x.label), caption: plainRead(signCaption(x)), kit: plainRead(l.kit),
      test: plainRead(l.test), trap: plainRead(l.trap), scope: plainRead(scopeText(x, a)),
      mimic: a.mimic, checked: on, disabled: !on && !!(locked || (a.reason && !a.mimic)),
      related: relatedItems.map((z) => ({ id: z.id, title: lessons.get(z.id).title })),
    };
    flushSync();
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
  function backToBehaviors() {
    lessonIndex();
    $('learnScroll').scrollTop = listPos;
    learn.scrollTop = listPos;
    moveFocus('learnSearch');
  }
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
    openWiki,
    compare,
    backToGhosts,
    backToBehaviors,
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
