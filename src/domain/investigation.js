import { tr as translate, decimal } from './messages.js';
import {
  checks,
  data,
  female,
  speeds,
  ranges,
  fixed,
  limits,
  lookup,
  distinctive,
  keys,
} from './catalog.js';
import { matchTime } from './journal.js';
import { chaseMaximum, compareHunts, moroiSpeed as speedAt } from './hunts.js';
export function createInvestigation(state, tr = translate) {
  const ghostName = id => tr('ghost.' + id);
  const { val, checked, seen, dismissedGhosts } = state;
  const fmt = (x) => (Math.round((x + 1e-10) * 100) / 100).toFixed(2).replace('.', (state.decimal ?? decimal)()),
    mult = () => (+val('factor') / 100) * (checked('moon') ? 1.15 : 1);
  function weightHint(w) {
    if (w < 0) return tr('investigation.affaiblit_les_pistes_listees');
    if (w === 0) return tr('investigation.seul_cet_indice_ne_change_pas');
    if (w < 6) return tr('investigation.indice_faible_recoupe_avec_un_autre');
    return tr('investigation.indice_fort_a_confirmer_avec_un');
  }
  function solve(n, s) {
    return data
      .map(([name, code, force]) => {
        let options = [];
        for (let m = 0; m < 8; m++) {
          let v = [...code].filter((k, i) => m & (1 << i));
          if (v.length !== n || (n && force && !v.includes(force))) continue;
          if (name === 'Le Mimic') v.push('o');
          if (keys.every((k) => !s[k] || v.includes(k) === (s[k] === 1))) options.push(v);
        }
        return { name, code, force, options };
      })
      .filter((g) => g.options.length);
  }
  function num(id, max) {
    let s = val(id).trim().replace(',', '.');
    return /^\d*\.?\d+$/.test(s) && +s <= max ? +s : null;
  }
  function allowed(x) {
    return !state.hideExpert || !x.expert;
  }

  // Seules les observations dont le libellé décrit un test spécifique filtrent.
  // Le poids sert au classement des autres observations.
  function decisive(x) {
    return distinctive.has(x.id);
  }
  function needProof(x) {
    return x.flags.match(/[usd]/)?.[0];
  }
  function mimicCan(x) {
    return (
      x.w > 0 &&
      x.id !== 'Goryo' &&
      !x.types.includes('Le Mimic') &&
      !(val('sex') === 'm' && x.types.every((t) => female.includes(t)))
    );
  }
  function signAdmits(x, t) {
    if (x.w < 0) return !x.types.includes(t);
    return x.types.includes(t) || (t === 'Le Mimic' && mimicCan(x));
  }
  function signRules() {
    return selectedChecks().filter(decisive);
  }
  function signPool(pool, rules = signRules()) {
    if (!rules.length) return pool;
    let needed = [...new Set(rules.map(needProof).filter(Boolean))];
    let out = [];
    for (let g of pool) {
      if (!rules.every((x) => signAdmits(x, g.name))) continue;
      let options = g.options.filter((v) => needed.every((k) => v.includes(k)));
      if (options.length) out.push({ ...g, options });
    }
    return out;
  }
  function signCaption(x) {
    if (x.id === 'move') return tr('investigation.un_changement_spontane_confirme_ecarte_le');
    if (!decisive(x)) return weightHint(x.w);
    let requirement = needProof(x);
    return (
      (x.w < 0 ? tr('investigation.ecarte') + ' ' : tr('investigation.retient') + ' ') +
      x.types
        .map(ghostName)
        .join(x.w < 0 ? ' ' + tr('investigation.et') + ' ' : ' ' + tr('investigation.ou') + ' ') +
      '.' +
      (mimicCan(x) ? ' ' + tr('investigation.le_mimic_reste_possible_si_ses') : '') +
      (requirement ? ' ' + tr('investigation.necessite_la_preuve') + ' ' + tr('evidence.' + requirement) + '.' : '')
    );
  }
  function blockReason(id) {
    let f = lookup.get(id).flags;
    if (id === 'copy' && state.states.o === -1) return tr('investigation.orbes_exclus');
    if (val('monitor') !== 'Oui' && ['drain', 'fastHunt', 'curse', 'voice', 'loss', 'Yurei'].includes(id))
      return tr('investigation.ecran_de_sante_mentale_desactive');
    if (val('drain') === '0 %' && id === 'curse')
      return tr('investigation.perte_passive_de_sante_desactivee');
    if (val('run') === 'Désactivé' && id === 'blind') return tr('investigation.sprint_desactive');
    if (val('breaker') === 'Cassé' && ['switch', 'Cauchemar', 'curse'].includes(id))
      return tr('investigation.eclairage_electrique_indisponible');
    if (f.includes('h') && isFriendly()) return tr('contracts.entite_amicale');
    if (f.includes('c') && val('hiding') === 'Aucune')
      return tr('investigation.aucune_cachette_officielle_disponible');
    if (f.includes('g') && val('grace') === '0 s') return tr('investigation.delai_de_grace_nul');
    if (id === 'move' && !val('room')) return tr('investigation.parametre_de_changement_de_piece_non');
    if (f.includes('r') && val('room') === 'Aucune') return tr('investigation.changement_de_piece_desactive');
    if ((f.includes('b') || ['blackout', 'powerOn', 'drain'].includes(id)) && val('breaker') === 'Cassé')
      return tr('contracts.disjoncteur_casse');
    if (f.includes('l') && val('light') === 'Non') return tr('investigation.lampes_desactivees');
    if (f.includes('m') && val('meds') === '0 %') return tr('investigation.medicament_sans_effet');
    if (
      f.includes('o') &&
      +val('curse') < 7 &&
      val('curse') !== '' &&
      !Array.from({ length: +val('curse') }, (_, i) => val('item' + (i + 1))).some(
        (v) => !v || v === 'Aléatoire' || v === 'Planche Ouija',
      )
    )
      return tr('investigation.pas_de_planche_ouija_dans_ce');
    for (let k of ['u', 'd', 's'])
      if (f.includes(k) && (!+val('limit') || state.states[k] === -1))
        return tr('evidence.' + k) + (' ' + tr('investigation.indisponible_ou_exclue'));
    return '';
  }
  function usable(id) {
    return !blockReason(id);
  }
  function selectedChecks() {
    return [...seen].filter(usable).map((id) => lookup.get(id));
  }
  function related(t) {
    return selectedChecks().filter((x) => x.types.includes(t) && x.w !== 0);
  }
  function marked(t) {
    return related(t).some((x) => x.w > 0);
  }
  function weight(t) {
    let hits = related(t),
      pos = hits
        .filter((x) => x.w > 0)
        .map((x) => x.w)
        .sort((a, b) => b - a),
      neg = hits.filter((x) => x.w < 0).map((x) => x.w);
    return (
      (pos[0] || 0) +
      Math.min(
        4,
        pos.slice(1).reduce((a, b) => a + b * 0.35, 0),
      ) +
      Math.min(0, ...neg)
    );
  }
  // Les tests de preuves restent disponibles dans les panneaux de saisie manuelle.
  const manualTests = new Set(['tele', 'telehunt', 'head', 'stalk', 'drain', 'Hantu', 'copy']);
  // Une tentative bloquée ou l'absence de chasse reste observable avant la première chasse.
  const beforeHunt = new Set(['Esprit', 'Onryo', 'early', 'candle']);
  const betweenHunts = new Set([
    'focus', 'return', 'grace', 'resetSpeed', 'dual', 'Gallu', 'Les Jumeaux', 'Le Mimic', 'Thayé',
  ]);
  function loggedHunts() {
    // L'option de filtrage ne change pas le nombre de chasses observées.
    return state.match.events.filter((event) => event.kind === 'hunt');
  }
  function guideEligible(x, hunts = loggedHunts()) {
    if (needProof(x) || manualTests.has(x.id)) return false;
    if (!x.flags.includes('h') || beforeHunt.has(x.id)) return true;
    if (x.id === 'quick') return hunts.length > 0;
    if (x.flags.includes('n') && !hunts.some((hunt) => hunt.trigger !== 'cursed')) return false;
    return hunts.length >= (betweenHunts.has(x.id) ? 2 : 1);
  }
  function rank(g, timeline) {
    let t = g.name,
      m = mult(),
      a = speeds[t] || [1.7],
      range = ranges.includes(t),
      los = !fixed.includes(t),
      [cap, label] = limits[t] || [50],
      notes = related(t)
        .filter(allowed)
        .map(
          (x) =>
            (x.w < 0 ? tr('investigation.contradiction') + ' ' : tr('investigation.indice') + ' ') + tr('sign.' + x.id),
        ),
      score = weight(t);
    if (t === 'Le Mimic') {
      if (!timeline.conflict && timeline.trends.has(t)) {
        score += 3;
        notes.unshift(timeline.trends.get(t));
      }
      return { ...g, score, info: tr('investigation.vitesse_et_seuil_selon_ce_qu'), notes };
    }
    let info =
      (female.includes(t) ? tr('investigation.feminin') + ' ' : '') +
      (tr('investigation.vitesse') + ' ') +
      a.map((v) => fmt(v * m)).join(range ? ' ' + tr('Tracker.a') + ' ' : ' / ') +
      (' ' + tr('investigation.m_s') + ' ') +
      (los
        ? tr('investigation.peut_accelerer_en_te_voyant')
        : tr('investigation.pas_d_acceleration_progressive_en_te')) +
      (' ' + tr('investigation.chasse_naturelle_vers') + ' ') +
      (label ? tr(label) : cap + ' %') +
      '.';
    if (isFriendly() || timeline.conflict) return { ...g, info, score, notes };
    let total = 0, measured = 0;
    for (const { hunt, health, context } of timeline.hunts) {
      const result = scoreHunt(t, hunt, health, context?.[t]);
      if (hunt.observation.pace || hunt.observation.los) {
        total += result.score;
        measured++;
      }
      if (result.notes.length) notes.push(matchTime(hunt.at) + ' · ' + result.notes.join(' · '));
    }
    if (measured) score += total / measured;
    if (timeline.trends.has(t)) {
      score += 3;
      notes.unshift(timeline.trends.get(t));
    }
    return { ...g, info, score, notes };
  }
  function scoreHunt(t, hunt, health, profile) {
    const o = hunt.observation, p = o.phase, m = mult(), los = !fixed.includes(t);
    let a = speeds[t] || [1.7], range = ranges.includes(t), score = 0;
    const notes = [];
    if (t === 'Djinn' && (val('breaker') === 'Cassé' || p === 'base' || o.power === 'off')) a = [1.7];

    if (t === 'Raiju') {
      if (o.gear === 'off') {
        a = [1.7];
      }
      if (o.gear === 'on') a = [2.5];
    }
    if (t === 'Revenant' && p !== 'any') a = [p === 'base' ? 1 : 3];
    if (t === 'Kormos' && p === 'base') a = [1.7];
    if (t === 'Hantu') {
      a = state.hantuSpeeds?.(o.temp) ?? [1.4, 1.75, 2.1, 2.3, 2.4, 2.5, 2.7];
      range = false;
    }
    if (t === 'Thayé') {
      a = Array.from({ length: 11 }, (_, i) => 2.75 - i * 0.175);
      range = false;
    }
    const sanity = mindEnabled() ? o.during ?? hunt.sanity ?? health?.avg ?? null : null;
    if (t === 'Moroï' && sanity !== null) {
      a = [...new Set([-2, 0, 2].map((d) => speedAt(sanity + d)))];
      range = false;
      notes.push(
        tr('investigation.vitesse_de_base_estimee_a') +
          ' ' +
          fmt(speedAt(sanity) * m) +
          (' ' + tr('investigation.m_s_pour_ce_releve')),
      );
    }

    if (profile?.speed != null && !(t === 'Djinn' && (p === 'base' || o.power === 'off')) &&
        !(t === 'Raiju' && (o.gear === 'off' || o.gear === 'on'))) {
      a = [profile.speed];
      range = false;
    }
    let pace = o.pace,
      v = o.speed;
    if (pace && (pace !== 'exact' || v > 0)) {
      let accel = los && p !== 'base' && o.los !== 'no';
      let bases = t === 'Dayan' || t === 'Djinn' || t === 'Raiju' ? a.filter((x) => x === 1.7) : a;
      let fits = (lo, hi) =>
        pace === 'slow'
          ? lo < 1.6
          : pace === 'fast'
            ? hi > 1.8
            : pace === 'normal'
              ? lo <= 1.8 && hi >= 1.6
              : v / m >= lo - 0.09 && v / m <= hi + 0.09;
      let direct = range ? fits(a[0], a[1]) : a.some((x) => fits(x, x));
      if (direct) {
        score += range || a.length > 4 ? 2 : 4;
        notes.push(tr('investigation.vitesse_compatible'));
      } else if (accel && bases.some((x) => fits(x, chaseMaximum(t, x)))) {
        score++;
        notes.push(tr('investigation.possible_avec_acceleration'));
      } else {
        score -= 3;
        notes.push(tr('investigation.vitesse_atypique'));
      }
    }
    if (
      o.los &&
      !(t === 'Raiju' && o.gear === 'on') &&
      !(t === 'Dayan' || (t === 'Djinn' && o.power !== 'off' && val('breaker') !== 'Cassé'))
    ) {
      let ok = (o.los === 'yes') === los;
      score += ok ? 2 : -1;
      notes.push(
        ok ? tr('investigation.acceleration_coherente') : tr('investigation.acceleration_a_verifier'),
      );
    }
    if (health && t === 'Onryo' && health.avg > (o.flame === 'yes' ? 40 : 60))
      notes.push(tr('investigation.verifier_le_cycle_des_flammes'));
    if (health && t === 'Démon' && health.avg > 70)
      notes.push(tr('investigation.pouvoir_du_demon_possible'));
    return { score, notes };
  }
  function candidates(n, s) {
    return solve(n, s).filter(
      (g) => (!target() || target() === g.name) && (val('sex') !== 'm' || !female.includes(g.name)),
    );
  }
  const mindEnabled = () => val('monitor') === 'Oui' && !isFriendly();
  function mindCap(t, context = {}) {
    if (t === 'Le Mimic' || t === 'Démon' || t === 'Onryo') return 100;
    if (t === 'Kormos' && (val('run') === 'Désactivé' || context.sprinting === 'no')) return 50;
    if (t === 'Cauchemar' && context.lit === 'yes') return 40;
    if ((t === 'Yokaï' && context.talk === 'no') || (t === 'Raiju' && context.gear === 'off')) return 50;
    return (limits[t] || [50])[0];
  }
  function mindAllowed(t, m, context = {}, profile) {
    if (t === 'Le Mimic' && profile?.model) {
      t = profile.model;
      // Une Banshee imitée choisit sa propre cible à la première tentative.
      // Seules les mesures de cette chasse permettent de borner sa santé.
      if (t === 'Banshee') {
        const victim = context.target ?? (context.players?.length ? Math.min(...context.players) : null);
        m = { ...m, victim };
      }
    }
    if (t === 'Banshee' && m.victim === null) {
      // Même si tous les autres sont à 100 %, la cible doit être à 50 % ou moins.
      return m.avg === null || m.avg <= 100 - 50 / (profile?.living || 4) + 2;
    }
    let x = t === 'Banshee' ? m.victim : m.avg;
    return x === null || x <= (profile?.threshold ?? mindCap(t, context)) + 2;
  }
  function remaining(pool) {
    return pool.filter((g) => !dismissedGhosts.has(g.name));
  }
  function activePicks() {
    const pool = signPool(favoriteSubset(candidates(+val('limit'), state.states)));
    return remaining(matchFilterPool(pool).pool);
  }
  function proofActions(n, k, filterTimeline = matchFilterPool) {
    let rest = { ...state.states };
    delete rest[k];
    let pool = candidates(n, rest);
    if (dismissedGhosts.size) pool = remaining(filterTimeline(signPool(favoriteSubset(pool))).pool);
    let yes = pool.some((g) => g.options.some((o) => o.includes(k))),
      no = pool.some((g) => g.options.some((o) => !o.includes(k)));
    return {
      show: !!state.states[k] || yes,
      yes: state.states[k] === 1 || yes,
      no: state.states[k] === -1 || (yes && no),
    };
  }
  const isFriendly = () => val('friendly') === 'Oui',
    target = () => (val('chosen') === 'Aléatoire' ? '' : val('chosen'));
  function scopeFor(x, r) {
    let reason = blockReason(x.id),
      k = x.flags.match(/[usd]/)?.[0],
      linked = r.filter((g) => x.types.includes(g.name));
    let ok = (g) => !k || g.options.some((v) => v.includes(k));
    let direct = linked.filter(ok).map((g) => g.name);
    let mimic = !reason && mimicCan(x) && r.some((g) => g.name === 'Le Mimic' && ok(g));
    if (!reason && decisive(x) && seen.has(x.id)) return { direct: x.types, reason: '', mimic };
    if (!reason && decisive(x) && !signPool(r, [x]).length)
      return { direct: [], reason: tr('investigation.incompatible_avec_les_pistes_ou_le'), mimic: false };
    if (!reason && x.id === 'draw' && !direct.length && r.some((g) => !ok(g)))
      return { direct: x.types, reason: '', mimic: false };
    if (!reason && x.id === 'move' && seen.has('move'))
      return { direct: ['Goryo'], reason: '', mimic: false };
    if (!reason && !direct.length)
      reason =
        linked.length && k
          ? tr('investigation.le_quota_ne_permet_plus_cette')
          : tr('investigation.aucune_piste_associee_parmi_les_entites');
    return { direct, reason, mimic };
  }
  function canMark(x, r) {
    let a = scopeFor(x, r);
    return !a.reason || a.mimic;
  }
  function favoriteFilter() {
    return seen.has('move') && !!val('room') && val('room') !== 'Aucune';
  }
  function favoriteSubset(pool) {
    return favoriteFilter() ? pool.filter((g) => g.name !== 'Goryo') : pool;
  }
  function roomOrder(book, rules) {
    let ranked = book
      .map((x) => {
        let keys = x.checks.filter((k) => rules[k] !== false),
          direct = keys.filter((k) => k === 'orb' || k === 'mirror');
        let pair = x.temps.slice(-2),
          others = book.filter((y) => y !== x && y.temps.length >= 2);
        let colder =
          pair.length === 2 &&
          others.length > 0 &&
          others.every((y) => pair.every((v, i) => v + 2 <= y.temps.slice(-2)[i]));
        let stable = colder || keys.includes('cold'),
          repeated = keys.includes('activity'),
          returns = keys.includes('returns');
        let evidence = [stable, repeated, returns].filter(Boolean).length;
        let score = direct.length ? 100 : evidence * 10 + (stable ? 1 : 0);
        return { ...x, keys, direct, stable, colder, evidence, score, paused: x.checks.length - keys.length };
      })
      .sort((a, b) => b.score - a.score || a.id - b.id);
    let first = ranked[0],
      tops = ranked.filter((x) => x.score && x.score === first.score),
      conflict = tops.length > 1 && !!first.direct.length;
    return { ranked, tops, conflict, winner: tops.length === 1 ? first : null };
  }
  function matchOrdered() {
    // Comme dans eventLog, une fumigation à la seconde du départ précède la chasse.
    return state.match.events.filter(event => event.kind !== 'note').sort((a, b) =>
      a.at - b.at || Number(a.kind === 'hunt') - Number(b.kind === 'hunt') || a.id - b.id);
  }
  function matchCriteria(ordered = matchOrdered(), timing = null) {
    const criteria = new Map();
    let priorHunt, latestIncense;
    for (const event of ordered) {
      const signs = [],
        labels = [];
      let health = null,
        spacing = null;
      const sample = timing?.states?.[event.id];
      const context = sample?.context;
      if (event.kind === 'hunt') {
        if (sample?.cooldownFrom != null) spacing = event.at - sample.cooldownFrom;
        else if (priorHunt?.end != null && priorHunt.end <= event.at) spacing = event.at - priorHunt.end;
        if (!isFriendly() && (event.observation?.pace || event.observation?.los))
          labels.push(tr('investigation.vitesse_et_comportement'));
        if (event.trigger === 'natural' && !isFriendly()) {
          if (context?.Ombre?.blocked) labels.push(tr('journal.spatialContext'));
          const average = event.sanity ?? sample?.average ?? null;
          if ((average !== null || sample?.targetSanity != null || event.observation?.target != null || event.observation?.players.length) && mindEnabled()) {
            const o = event.observation;
            const victim = sample?.targetSanity ?? o?.target ?? (o?.players.length ? Math.min(...o.players) : null);
            health = { avg: average, victim };
            labels.push(tr('investigation.seuils_de_sante_mentale'));
          }
          if (timing && spacing !== null && spacing < 25) labels.push(tr('journal.cooldown'));
          else if (priorHunt?.trigger === 'natural' && spacing !== null && spacing >= 20 && spacing < 25) {
            signs.push(lookup.get('quick'));
            labels.push(tr('investigation.chasses_espacees_de') + ' ' + spacing + ' s');
          }
          const sinceIncense = latestIncense ? event.at - latestIncense.at : null;
          if (timing?.incense.has(event.id)) labels.push(tr('journal.incenseWindow'));
          else if (!timing && latestIncense?.confirmed && sinceIncense > 0 && sinceIncense < 180) {
            signs.push(lookup.get('early'));
            labels.push(tr('App.chasse') + ' ' + sinceIncense + (' ' + tr('investigation.s_apres_l_encens')));
          }
        }
        priorHunt = event;
      }
      if (event.kind === 'incense') latestIncense = event;
      if (event.kind === 'sighting' && event.sighting && !blockReason(event.sighting)) {
        const sign = lookup.get(event.sighting);
        signs.push(sign);
        labels.push(signCaption(sign));
      }
      criteria.set(event.id, { id:event.id, context, signs, health, labels, spacing, hunt: event.kind === 'hunt' ? event : null });
    }
    return criteria;
  }
  function matchFilterPool(pool, criteria = matchCriteria()) {
    const enabled = state.match.events.filter((e) => e.enabled);
    const active = enabled.map((e) => criteria.get(e.id)).filter((test) => test?.labels.length);
    const hunts = isFriendly() ? [] : [...criteria.values()].filter(
      (test) => test.hunt?.enabled && test.hunt.observation,
    );
    const comparison = compareHunts(hunts, mult(), mindEnabled(), tr);
    const signs = active.flatMap((test) => test.signs);
    const rejected = {};
    const admitted = signPool(pool, signs);
    for (const ghost of pool) {
      if (admitted.some(g => g.name === ghost.name)) continue;
      const cause = active.find(test => !signPool([ghost],test.signs).length);
      rejected[ghost.name] = {kind:'sighting', id:cause?.id};
    }
    const filtered = admitted.filter(ghost => {
      if (!comparison.allows(ghost.name)) {
        rejected[ghost.name] = {kind:'speed'};
        return false;
      }
      return active.every(test => {
        const profile = test.context?.[ghost.name];
        const blocked = test.hunt?.trigger === 'natural' && profile?.blocked;
        if (!blocked && (!test.health || mindAllowed(ghost.name, test.health, test.hunt.observation, profile)))
          return true;
        rejected[ghost.name] = {kind:blocked ? 'occupied' : 'sanity', id:test.hunt.id};
        return false;
      });
    });
    return {
      rejected, pool: filtered.length ? filtered : pool,
      active: active.length,
      paused: enabled.length - active.length,
      conflict: pool.length > 0 && !filtered.length,
      hunts, trends: comparison.trends,
      removed: filtered.length ? pool.length - filtered.length : 0,
    };
  }
  function nextQuestionFor(r, { skip, rooms }) {
    function followUp(r) {
      const hunts = loggedHunts();
      let pool = checks
        .filter(
          (x) =>
            guideEligible(x, hunts) &&
            allowed(x) &&
            !seen.has(x.id) &&
            !skip.has('check:' + x.id) &&
            (x.id !== 'move' || rooms.favoriteChange === 'unknown'),
        )
        .map((x) => ({ x, a: scopeFor(x, r) }))
        .filter(({ a }) => !a.reason && a.direct.length < r.length);
      let order = [];
      if (rooms.favoriteKnown && rooms.favoriteChange === 'unknown' && val('room') !== 'Aucune')
        order.push('move');
      if (seen.has('near') && usable('near')) order.push('twins');
      if (seen.has('Aswang') && usable('Aswang')) order.push('return', 'grace');
      if (seen.has('tele')) order.push('Spectre', 'salt');
      if (seen.has('roam')) order.push('focus');
      if (seen.has('Spectre')) order.push('saltCycle');
      function priority({ x, a }) {
        let ix = order.indexOf(x.id);
        if (ix >= 0) return 10000 - ix;
        let split = Math.min(a.direct.length, r.length - a.direct.length);
        return (
          (x.expert ? 0 : 1000) +
          Math.abs(x.w) * 4 +
          split * 5 +
          (r[0]?.score > 0 && a.direct.includes(r[0].name) ? 8 : 0)
        );
      }
      pool = pool.filter(({ x }) => !decisive(x) || signPool(r, [x]).length < r.length);
      let best = pool.sort((a, b) => priority(b) - priority(a))[0];
      if (!best) return null;
      let { x, a } = best;
      if (decisive(x)) {
        let left = signPool(r, [x]);
        return [
          'check:' + x.id,
          tr('question.' + x.id),
          (x.w < 0
            ? tr('investigation.ecarte') +
              ' ' +
              a.direct.map(ghostName).join(' ' + tr('investigation.et') + ' ')
            : tr('investigation.pistes_conservees') +
              ' ' +
              left.map((g) => ghostName(g.name)).join(' ' + tr('investigation.ou') + ' ')) +
            '. ' +
            tr('skipIfUnsure'),
          [
            ['yes', tr('investigation.oui_confirme'), r.length - left.length],
            ['no', tr('investigation.non_observe'), 0],
          ],
        ];
      }
      if (x.id === 'move')
        return [
          'check:move',
          tr('question.' + x.id),
          tr('investigation.un_changement_spontane_confirme_ecarte_le_2'),
          [
            ['yes', tr('investigation.oui_confirme'), 1],
            ['no', tr('investigation.non_observe'), 0],
          ],
        ];
      return [
        'check:' + x.id,
        tr('question.' + x.id),
        (x.w < 0
          ? tr('investigation.affaiblit_la_piste_de') + ' '
          : x.w
            ? tr('investigation.oriente_vers') + ' '
            : tr('investigation.a_recouper_pour') + ' ') +
          a.direct.map(ghostName).join(', ') +
          '. ' +
          (a.mimic ? tr('investigation.le_mimic_peut_imiter_ce_signe') + ' ' : '') +
          tr('investigation.un_signe_non_observe_n_ecarte'),
        [
          ['yes', tr('investigation.oui_observe')],
          ['no', tr('investigation.non_observe')],
        ],
      ];
    }

    function nextQuestion(r) {
      const c = r.length;
      if (c < 2) return null;
      const available = (k) => !skip.has(k) && !val(k);
      const women = r.filter((g) => female.includes(g.name)).length;
      if (available('sex') && women && women < c)
        return [
          'sex',
          tr('investigation.quel_est_le_sexe_de_l'),
          tr('investigation.verifie_l_icone_du_journal_les'),
          [
            ['m', tr('App.masculin'), women],
            ['f', tr('App.feminin'), 0],
          ],
        ];
      return followUp(r);
    }

    return nextQuestion(r);
  }
  function restoreProofs(n, states, held, base) {
    let remembered = { ...held, ...states },
      next = {},
      paused = {};
    let order = [...new Set([...Object.keys(states), ...Object.keys(held)])].filter((k) => remembered[k]);
    order.sort((a, b) => remembered[b] - remembered[a]);
    for (let k of order) {
      let v = remembered[k],
        tryNext = { ...next, [k]: v };
      if (base.some((g) => g.options.some((o) => o.includes(k))) && candidates(n, tryNext).length)
        next[k] = v;
      else paused[k] = v;
    }

    return { next, paused };
  }
  return {
    restoreProofs,
    nextQuestionFor,
    weightHint,
    solve,
    num,
    allowed,
    decisive,
    needProof,
    mimicCan,
    signAdmits,
    signRules,
    signPool,
    signCaption,
    blockReason,
    usable,
    selectedChecks,
    related,
    marked,
    weight,
    guideEligible,
    rank,
    candidates,
    remaining,
    activePicks,
    proofActions,
    scopeFor,
    canMark,
    favoriteFilter,
    favoriteSubset,
    roomOrder,
    matchOrdered,
    matchCriteria,
    matchFilterPool,
    mult,
    isFriendly,
    target,
    mindEnabled,
    fmt,
  };
}
