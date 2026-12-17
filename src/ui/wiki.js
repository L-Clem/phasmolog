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
      ? 'Selon imitation'
      : (speeds[t] || [1.7]).map((x) => fmt(x * mult())).join(ranges.includes(t) ? ' à ' : ' / ') + ' m/s';
  const threshold = (t) =>
    t === 'Le Mimic' ? 'Selon imitation' : limits[t]?.[1] || (limits[t]?.[0] ?? 50) + ' %';
  function clueList(t) {
    let [, code, , must] = data.find((d) => d[0] === t),
      n = +val('limit');
    return [...code]
      .map((k) => E[k] + (must === k && n > 0 && n < 3 ? ' (imposée)' : ''))
      .concat(t === 'Le Mimic' ? ['Orbes bonus'] : []);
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
          .join(', ') || 'Aucune';
    let one = (name) => '<div><strong>' + name + '</strong><p>' + book[name].title + '</p></div>';
    let line = (label, x, y) =>
      '<div class="wlabel">' +
      label +
      '</div><div class="twocol"><div><span class="compareName">' +
      t +
      '</span>' +
      x +
      '</div><div><span class="compareName">' +
      u +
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
          ? 'Preuves restantes qui départagent · quota '
          : 'Comparaison théorique hors observations · quota ') + n,
        exclusive(a, b),
        exclusive(b, a),
      ) +
      line('Vitesse du contrat', speedsFor(t), speedsFor(u)) +
      line('Seuil de chasse', threshold(t), threshold(u)) +
      line('Test de terrain', book[t].test, book[u].test) +
      '<p>Les preuves exclusives distinguent ces deux types si elles apparaissent. Une preuve absente peut être masquée.</p><button data-entity="' +
      u +
      '">Ouvrir la fiche · ' +
      u +
      '</button>'
    );
  }
  function indexWiki() {
    let query = norm(val('wikiQuery').trim()),
      found = names.filter((t) =>
        norm([t, ...clueList(t), ...Object.values(book[t])].join(' ')).includes(query),
      );
    $('directory').innerHTML =
      found
        .map(
          (t) =>
            '<button data-entity="' +
            t +
            '"><strong>' +
            t +
            '</strong><span>' +
            book[t].title +
            '</span></button>',
        )
        .join('') || '<p>Aucune fiche trouvée.</p>';
  }
  function proofText(g) {
    let rem = keys.filter((k) => !context.states[k] && g.options.some((v) => v.includes(k)));
    return rem.length
      ? 'À chercher encore : ' +
          rem.map((k) => E[k] + (g.name === 'Le Mimic' && k === 'o' ? ' (bonus)' : '')).join(', ') +
          '.'
      : 'Plus de preuve à chercher pour cette piste.';
  }
  function wikiPage(t) {
    activeName = t;
    $('wikiBack').hidden = !t;
    $('wikiHome').hidden = !t;
    $('wikiIndex').hidden = !!t;
    $('wikiBody').hidden = !t;
    $('wikiTitle').textContent = t || 'Wiki des entités';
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
    let proofLine =
      (n === 0
        ? 'Ce contrat n’affiche aucune preuve ordinaire.'
        : n < 3
          ? 'Sur ce contrat, ' +
            n +
            ' preuve' +
            (n > 1 ? 's' : '') +
            ' ordinaire' +
            (n > 1 ? 's' : '') +
            ' sur 3.'
          : 'Les 3 preuves ordinaires peuvent apparaître.') +
      (t === 'Le Mimic' ? ' Orbes bonus en plus.' : '') +
      (remaining ? ' ' + proofText(remaining) : '');
    $('wikiBody').innerHTML =
      '<div class="whero"><small>' +
      (viable.includes(t) ? 'Encore possible' : 'Écartée ici') +
      '</small><h2>' +
      w.title +
      '</h2><small>PREUVES DU WIKI</small><div class="wchips">' +
      tagList(clueList(t)) +
      '</div>' +
      plainRead(proofLine) +
      '<div class="twocol"><div><small>VITESSE (CONTRAT)</small>' +
      speedsFor(t) +
      '</div><div><small>CHASSE NATURELLE</small>' +
      threshold(t) +
      '</div></div>' +
      plainRead(
        (female.includes(t) ? 'Féminin seulement.' : 'Homme ou femme.') +
          ' ' +
          (t === 'Le Mimic'
            ? 'Vitesse selon imitation.'
            : fixed.includes(t)
              ? 'Pas d’accélération progressive en te voyant.'
              : 'Peut accélérer en te voyant.'),
      ) +
      '</div><h3>En bref</h3>' +
      plainRead(w.how) +
      '<h3>Comment vérifier</h3>' +
      plainRead(w.test) +
      '<div class="pitfalls"><h3>À ne pas confondre</h3>' +
      plainRead(w.trap) +
      '<div class="relatedEntities">' +
      w.links.map((u) => '<button data-entity="' + u + '">' + u + ' ↗</button>').join('') +
      '</div></div><h3>Tests du carnet</h3><div class="wchecks">' +
      (applicable.length ? '' : '<p class="readPara">Aucun test disponible avec ces filtres.</p>') +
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
            '">Guide pas à pas</button>',
        )
        .join('') +
      '</div><h3>Comparer</h3><select aria-label="Autre entité" id="versus">' +
      links
        .map(
          (u) =>
            '<option value="' +
            u +
            '" ' +
            (u === selected ? 'selected' : '') +
            '>' +
            u +
            (viable.includes(u) ? ' · ok' : '') +
            '</option>',
        )
        .join('') +
      '</select><div id="comparison">' +
      comp(t, selected) +
      '</div>';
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
  $('wikiHome').onclick = () => {
    backStack = [];
    $('wikiQuery').value = '';
    wikiPage('');
  };
  $('wikiBack').onclick = () => {
    let entry = backStack.pop();
    wikiPage(entry?.name || '');
    if (entry?.other) {
      $('versus').value = entry.other;
      $('versus').onchange();
    }
    $('wikiScroll').scrollTop = entry?.scroll || 0;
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
      scroll: $('wikiScroll').scrollTop,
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
    if (card) openWiki(card.querySelector('strong').textContent);
  };

  function scopeText(x, a) {
    if (decisive(x))
      return a.mimic && !a.direct.length
        ? 'Seul le Mimic peut encore reproduire ce signe.'
        : a.reason || signCaption(x);
    let msg = a.reason || (x.w < 0 ? 'Va contre ' : 'Piste : ') + a.direct.join(', ');
    if (a.mimic) msg += ' · Imitation possible par Le Mimic';
    return msg;
  }
  function searchCheck(x, q) {
    let lesson = lessons.get(x.id),
      hay = norm(
        [
          lesson.title,
          x.label,
          x.cat,
          ...x.types,
          lesson.kit,
          lesson.test,
          lesson.trap,
          x.id === 'near' || x.id.startsWith('tele') ? 'spawn téléportation apparition loin' : '',
        ].join(' '),
      );
    return norm(q.trim())
      .split(/\s+/)
      .every((word) => hay.includes(word));
  }
  const cats = [...new Set(checks.map((x) => x.cat))];
  $('learnCat').innerHTML =
    '<option value="">Tous les thèmes</option>' + cats.map((c) => '<option>' + c + '</option>').join('');
  const learn = $('learn');
  let lessonId = '',
    listPos = 0;
  function lessonIndex() {
    lessonId = '';
    $('learnBack').hidden = true;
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
    $('learnCount').textContent = items.length + ' / ' + checks.length + ' fiches';
    $('learnContent').innerHTML =
      cats
        .map((c) => {
          let rows = items.filter((x) => x.cat === c);
          if (!rows.length) return '';
          return (
            '<h3>' +
            c +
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
                  (mode === 'live' ? scopeFor(x, r).direct : x.types).join(' · ') +
                  '</span><em>' +
                  lessons.get(x.id).kit +
                  '</em></button>',
              )
              .join('') +
            '</div>'
          );
        })
        .join('') || '<p>Aucune fiche pour ces filtres.</p>';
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
      x.cat.toUpperCase() +
      '</small><h2>' +
      badge(x) +
      l.title +
      '</h2>' +
      plainRead(x.label) +
      '<div class="wchips">' +
      tagList(x.types) +
      '</div>' +
      plainRead(signCaption(x)) +
      '</div><h3>Matériel</h3>' +
      plainRead(l.kit) +
      '<h3>Étapes</h3>' +
      plainRead(l.test) +
      '<div class="pitfalls"><h3>Attention</h3>' +
      plainRead(l.trap) +
      '</div><h3>Dans ton enquête</h3>' +
      plainRead(scopeText(x, a)) +
      (a.mimic
        ? plainRead(
            'Le Mimic peut imiter ce signe sans prendre les preuves de l’autre entité. Vérifie ses orbes bonus.',
          )
        : '') +
      '<button id="learnToggle" ' +
      (!on && (locked || (a.reason && !a.mimic)) ? 'disabled' : '') +
      '>' +
      (on ? 'Retirer cette observation' : 'Ajouter aux observations') +
      '</button><h3>Entités liées</h3><div class="wtools">' +
      x.types.map((t) => '<button data-open="' + t + '">' + t + ' ↗</button>').join('') +
      '</div>' +
      (relatedItems.length
        ? '<h3>Tests proches</h3><div class="wtools">' +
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
      moveFocus('learnTitle');
    } else moveFocus('learnSearch');
  }
  $('learnHeader').onclick = () => openLearn('', '');
  $('learnTab').onclick = () => openLearn();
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
