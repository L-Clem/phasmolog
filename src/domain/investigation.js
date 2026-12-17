import { tr, ghostName, decimal } from '../i18n/index.js';
import {
  checks,
  E,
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
export const mindKeys = ['san', 'mindP1', 'mindP2', 'mindP3', 'mindP4', 'targetSan'];
export function createInvestigation(state) {
  const { val, checked, seen, dismissedGhosts } = state;
  const fmt = (x) => (Math.round((x + 1e-10) * 100) / 100).toFixed(2).replace('.', decimal()),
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
      (requirement ? ' ' + tr('investigation.necessite_la_preuve') + ' ' + E[requirement] + '.' : '')
    );
  }
  function blockReason(id) {
    let f = lookup.get(id).flags;
    if (id === 'voice' || id === 'fastHunt') {
      let m = mindRead();
      if (m.on && (m.avg < 48 || m.avg > (id === 'voice' ? 82 : 67)))
        return tr('investigation.en_dehors_de_la_plage_de');
      if (m.on && (id === 'voice' ? val('talk') === 'no' : val('gear') === 'off'))
        return tr('investigation.contexte_incompatible_avec_cette_chasse');
    }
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
    if (f.includes('g') && val('grace') === '0 s' && val('hunt') === 'natural')
      return tr('investigation.delai_de_grace_nul');
    if (f.includes('n') && val('hunt') === 'cursed') return tr('investigation.chasse_maudite_ou_inconnue');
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
        return E[k] + (' ' + tr('investigation.indisponible_ou_exclue'));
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
  function guideEligible(x) {
    return !needProof(x) && !manualTests.has(x.id);
  }
  function rank(g) {
    let t = g.name,
      m = mult(),
      p = val('phase'),
      a = speeds[t] || [1.7],
      range = ranges.includes(t),
      los = !fixed.includes(t),
      [cap, label] = limits[t] || [50],
      notes = related(t)
        .filter(allowed)
        .map(
          (x) =>
            (x.w < 0 ? tr('investigation.contradiction') + ' ' : tr('investigation.indice') + ' ') + x.label,
        ),
      score = weight(t);
    if (t === 'Le Mimic')
      return { ...g, score, info: tr('investigation.vitesse_et_seuil_selon_ce_qu'), notes };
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
    if (isFriendly()) return { ...g, info, score, notes };
    if (t === 'Djinn' && (val('breaker') === 'Cassé' || p === 'base' || val('power') === 'off')) a = [1.7];

    if (t === 'Raiju') {
      if (val('gear') === 'off') {
        a = [1.7];
      }
      if (val('gear') === 'on') a = [2.5];
    }
    if (t === 'Revenant' && p !== 'any') a = [p === 'base' ? 1 : 3];
    if (t === 'Kormos' && p === 'base') a = [1.7];
    if (t === 'Hantu') {
      a = [1.4, 1.75, 2.1, 2.3, 2.4, 2.5, 2.7];
      range = false;
    }
    if (t === 'Thayé') {
      a = Array.from({ length: 11 }, (_, i) => 2.75 - i * 0.175);
      range = false;
    }
    let reading = mindRead();
    if (t === 'Moroï' && reading.when === 'during' && reading.avg !== null) {
      const speedAt = (x) => 1.5 + Math.max(0, 9 - Math.floor(Math.max(0, x) / 5)) / 12;
      a = [...new Set([-2, 0, 2].map((d) => speedAt(reading.avg + d)))];
      range = false;
      notes.push(
        tr('investigation.vitesse_de_base_estimee_a') +
          ' ' +
          fmt(speedAt(reading.avg) * m) +
          (' ' + tr('investigation.m_s_pour_ce_releve')),
      );
    }

    let pace = val('pace'),
      v = num('speed', 8);
    if (pace && (pace !== 'exact' || v > 0)) {
      let accel = los && p !== 'base' && val('los') !== 'no';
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
      } else if (accel && bases.some((x) => fits(x, x * 1.65))) {
        score++;
        notes.push(tr('investigation.possible_avec_acceleration'));
      } else {
        score -= 3;
        notes.push(tr('investigation.vitesse_atypique'));
      }
    }
    if (
      val('los') &&
      !(t === 'Raiju' && val('gear') === 'on') &&
      !(t === 'Dayan' || (t === 'Djinn' && val('power') !== 'off' && val('breaker') !== 'Cassé'))
    ) {
      let ok = (val('los') === 'yes') === los;
      score += ok ? 2 : -1;
      notes.push(
        ok ? tr('investigation.acceleration_coherente') : tr('investigation.acceleration_a_verifier'),
      );
    }
    let san = reading.on
      ? t === 'Banshee' && reading.lower === 'inconnue'
        ? null
        : t === 'Banshee'
          ? reading.victim
          : reading.avg
      : null;
    cap = mindCap(t);
    if (
      t === 'Onryo' &&
      val('hunt') === 'natural' &&
      san !== null &&
      san > (val('flame') === 'yes' ? 40 : 60)
    )
      notes.push(tr('investigation.verifier_le_cycle_des_flammes'));
    if (t === 'Démon' && val('hunt') === 'natural' && san > 70)
      notes.push(tr('investigation.pouvoir_du_demon_possible'));
    if (san !== null && san > cap)
      notes.push(
        san <= cap + 2
          ? tr('investigation.proche_du_seuil_marge_de_lecture')
          : tr('investigation.seuil_a_reverifier'),
      );
    return { ...g, info, score, notes };
  }
  function candidates(n, s) {
    return solve(n, s).filter(
      (g) => (!target() || target() === g.name) && (val('sex') !== 'm' || !female.includes(g.name)),
    );
  }
  const mindEnabled = () => val('monitor') === 'Oui' && !isFriendly();
  function mindStart() {
    let v = parseFloat(val('startSan'));
    return {
      id: 0,
      when: 'start',
      avg: Number.isFinite(v) ? v : null,
      count: 0,
      values: [],
      time: tr('App.contrat'),
    };
  }
  function mindRead() {
    let meter = mindEnabled(),
      point = state.mindHistory.find((x) => x.id === state.mindIndex) || mindStart();
    if (!meter) return { meter: false, avg: null, on: false, pre: false, when: 'start' };
    let pre = point.when === 'before' && point.hunt === 'natural' && val('hunt') === 'natural';
    return { ...point, meter, pre, on: pre && point.avg !== null && checked('mindFilter') };
  }
  function mindDraft() {
    let count = +val('mindCount'),
      fields = count ? mindKeys.slice(1, count + 1) : ['san'],
      values = fields.map((k) => num(k, 100)),
      who = +val('mindWho'),
      when = val('mindWhen'),
      hunt = val('mindTrigger');
    let avg = values.includes(null) ? null : values.reduce((a, b) => a + b, 0) / values.length;
    let victim =
      count === 1
        ? values[0]
        : count
          ? who && who <= count
            ? values[who - 1]
            : avg === null
              ? null
              : Math.min(...values)
          : num('targetSan', 100);
    let lower = !count && victim === null ? 'inconnue' : count > 1 && !who ? 'minimum' : 'cible';
    return { count, fields, values, avg, who, when, hunt, victim, lower };
  }
  function mindCap(t, context = true) {
    if (t === 'Le Mimic' || t === 'Démon' || t === 'Onryo') return 100;
    if (t === 'Kormos' && (val('run') === 'Désactivé' || (context && val('sprinting') === 'no'))) return 50;
    if (context) {
      if (t === 'Cauchemar' && val('lit') === 'yes') return 40;
      if ((t === 'Yokaï' && val('talk') === 'no') || (t === 'Raiju' && val('gear') === 'off')) return 50;
    }
    return (limits[t] || [50])[0];
  }
  function mindAllowed(t, m, context = true) {
    if (!m.on) return true;
    if (t === 'Banshee' && m.victim === null) return m.avg <= 89.5; // (100 + 100 + 100 + 50) / 4, puis marge du moniteur
    let x = t === 'Banshee' ? m.victim : m.avg;
    return x === null || x <= mindCap(t, context) + 2;
  }
  function mindSubset(pool, m = mindRead()) {
    if (!m.on) return pool;
    const keep = pool.filter((g) => mindAllowed(g.name, m));
    return keep.length ? keep : pool;
  }
  function remaining(pool) {
    return pool.filter((g) => !dismissedGhosts.has(g.name));
  }
  function activePicks() {
    const pool = mindSubset(signPool(favoriteSubset(candidates(+val('limit'), state.states))));
    return remaining(matchFilterPool(pool).pool);
  }
  function proofActions(n, k) {
    let rest = { ...state.states };
    delete rest[k];
    let pool = candidates(n, rest);
    if (dismissedGhosts.size) pool = remaining(mindSubset(signPool(favoriteSubset(pool))));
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
    return [...state.match.events].sort((a, b) => a.at - b.at);
  }
  function matchCriteria(ordered = matchOrdered()) {
    const criteria = new Map();
    let priorHunt, latestIncense;
    for (const event of ordered) {
      const signs = [],
        labels = [];
      let health = null,
        spacing = null;
      if (event.kind === 'hunt') {
        if (priorHunt?.end != null && priorHunt.end <= event.at) spacing = event.at - priorHunt.end;
        if (event.trigger === 'natural' && !isFriendly()) {
          if (event.sanity !== null && mindEnabled()) {
            health = { on: true, avg: event.sanity, victim: null };
            labels.push(tr('investigation.seuils_de_sante_mentale'));
          }
          if (priorHunt?.trigger === 'natural' && spacing !== null && spacing >= 20 && spacing < 25) {
            signs.push(lookup.get('quick'));
            labels.push(tr('investigation.chasses_espacees_de') + ' ' + spacing + ' s');
          }
          const sinceIncense = latestIncense ? event.at - latestIncense.at : null;
          if (latestIncense?.confirmed && sinceIncense > 0 && sinceIncense < 180) {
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
      criteria.set(event.id, { signs, health, labels, spacing });
    }
    return criteria;
  }
  function matchFilterPool(pool, criteria = matchCriteria()) {
    const enabled = state.match.events.filter((e) => e.enabled);
    const active = enabled.map((e) => criteria.get(e.id)).filter((test) => test.labels.length);
    if (!active.length || !pool.length)
      return {
        pool,
        active: active.length,
        paused: enabled.length - active.length,
        conflict: false,
        removed: 0,
      };
    const signs = active.flatMap((test) => test.signs);
    const filtered = signPool(pool, signs).filter((ghost) =>
      active.every((test) => !test.health || mindAllowed(ghost.name, test.health, false)),
    );
    return {
      pool: filtered.length ? filtered : pool,
      active: active.length,
      paused: enabled.length - active.length,
      conflict: !filtered.length,
      removed: filtered.length ? pool.length - filtered.length : 0,
    };
  }
  function nextQuestionFor(r, { skip, behavioral, rooms }) {
    function followUp(r) {
      let pool = checks
        .filter(
          (x) =>
            guideEligible(x) &&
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
          x.q,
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
          x.q,
          tr('investigation.un_changement_spontane_confirme_ecarte_le_2'),
          [
            ['yes', tr('investigation.oui_confirme'), 1],
            ['no', tr('investigation.non_observe'), 0],
          ],
        ];
      return [
        'check:' + x.id,
        x.q,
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
      if (behavioral) return followUp(r);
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
      if (['near', 'Aswang', 'tele', 'roam'].some((id) => seen.has(id) && usable(id))) {
        let q = followUp(r);
        if (q && ['twins', 'return', 'grace', 'Spectre', 'salt', 'focus'].includes(q[0].slice(6))) return q;
      }
      if (isFriendly()) return followUp(r);
      if (
        available('pace') &&
        r.some((g) => speeds[g.name]) &&
        new Set(r.map((g) => String(speeds[g.name] || [1.7]))).size > 1
      )
        return [
          'pace',
          tr('investigation.quelle_etait_sa_vitesse_avant_de'),
          tr('investigation.repere_normal_du_contrat') +
            ' ' +
            fmt(mult() * 1.7) +
            (' ' + tr('investigation.m_s_cette_reponse_ajuste_le')),
          [
            ['slow', tr('HuntPanel.lente')],
            ['normal', tr('HuntPanel.normale')],
            ['fast', tr('HuntPanel.rapide')],
          ],
        ];
      if (available('los') && r.some((g) => fixed.includes(g.name)) && r.some((g) => !fixed.includes(g.name)))
        return [
          'los',
          tr('investigation.accelere_t_elle_progressivement_en_gardant'),
          tr('investigation.une_acceleration_soudaine_est_differente_cet'),
          [
            ['yes', 'Oui'],
            ['no', 'Non'],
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
    mindStart,
    mindRead,
    mindDraft,
    mindCap,
    mindAllowed,
    mindSubset,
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
