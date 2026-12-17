import { tr, locale, ghostName } from '../i18n/index.js';
import { mindKeys } from '../domain/investigation.js';
export function setupSanity(context) {
  const { $, val, mindTimes, mindPercent, draw, moveFocus } = context;
  const { num, candidates, mindStart, mindRead, mindDraft, mindCap, mindAllowed, mindEnabled } =
    context.rules;
  function paintDraft(pool) {
    let m = mindDraft(),
      before = m.when === 'before',
      natural = before && m.hunt === 'natural',
      banshee = natural && m.count !== 1 && pool.some((g) => g.name === 'Banshee');
    $('mindAvg').textContent = mindPercent(m.avg);
    $('mindTriggerLabel').hidden = !before;
    $('mindTarget').hidden = !banshee;
    $('mindChoice').hidden = !m.count;
    for (let opt of $('mindWho').options || []) opt.hidden = opt.disabled = +opt.value > m.count;
    let bad = false;
    for (let k of mindKeys) {
      let active = k === 'targetSan' ? banshee && !m.count : m.fields.includes(k);
      $(k + 'Row').hidden = !active;
      $(k).disabled = $(k + 'Range').disabled = !active;
      let v = num(k, 100),
        range = $(k + 'Range'),
        invalid = active && !!val(k) && v === null;
      bad = bad || invalid;
      range.dataset.empty = String(v === null);
      range.value = v === null ? 50 : Math.round(v);
      range.setAttribute('aria-valuetext', v === null ? tr('sanity.non_renseignee') : mindPercent(v));
      $(k).setAttribute('aria-invalid', String(invalid));
    }
    $('mindEffect').textContent = before
      ? natural
        ? tr('sanity.la_moyenne_juste_avant_le_declenchement')
        : tr('sanity.une_chasse_maudite_ou_incertaine_ne')
      : m.when === 'now'
        ? tr('sanity.ce_point_suit_l_evolution_de')
        : tr('sanity.ce_point_affine_la_vitesse_du');
    $('mindError').textContent = bad
      ? tr('sanity.saisis_une_valeur_entre_0_et')
      : m.avg === null
        ? m.count > 1
          ? tr('sanity.renseigne_tous_les_joueurs_en_vie')
          : tr('sanity.deplace_le_curseur_ou_saisis_une')
        : tr('sanity.le_point_ajoute_deviendra_le_releve');
    $('mindAdd').disabled = !mindEnabled() || bad || m.avg === null;
    return m;
  }
  function mindChart(points) {
    const w = Math.max(300, points.length * 58 + 38),
      x = (i) => 52 + (i * (w - 80)) / Math.max(3, points.length - 1),
      y = (v) => 15 + (100 - v) * 0.94;
    let svg =
      '<svg aria-hidden="true" width="' +
      w +
      '" height="140" viewBox="0 0 ' +
      w +
      ' 140" xmlns="http://www.w3.org/2000/svg">';
    for (let v of [100, 50, 0])
      svg +=
        '<text x="1" y="' +
        (y(v) + 4) +
        '">' +
        v +
        '%</text><path d="M42 ' +
        y(v) +
        (' ' + 'H') +
        (w - 10) +
        '" stroke="#38545a" stroke-dasharray="4 4"/>';
    let line = '',
      dots = '',
      zones = '';
    points.forEach((p, i) => {
      let a = x(i),
        b = y(p.avg),
        color = p.id === context.mindIndex ? '#ffcf85' : '#99f1d2';
      zones +=
        '<rect data-point="' +
        p.id +
        '" x="' +
        (a - 25) +
        '" y="0" width="50" height="140" fill="transparent" style="cursor:pointer"><title>' +
        mindTimes[p.when] +
        ' · ' +
        mindPercent(p.avg) +
        '</title></rect>';
      if (p.avg !== null) {
        line += (line ? ' ' + 'L' : 'M') + a + ' ' + b;
        dots +=
          '<circle cx="' +
          a +
          '" cy="' +
          b +
          '" r="' +
          (p.id === context.mindIndex ? 6 : 4) +
          '" fill="' +
          color +
          '" stroke="#0a171c" stroke-width="2"/>';
      }
      dots +=
        '<text x="' +
        a +
        '" y="132" text-anchor="middle" fill="' +
        color +
        '">' +
        (p.id ? '#' + p.id : tr('sanity.depart')) +
        '</text>';
    });
    $('mindChart').style?.setProperty('--plotSize', w + 'px');
    $('mindChart').innerHTML =
      svg +
      '<path stroke="#74d2b6" stroke-width="2.4" fill="none" d="' +
      line +
      '"/>' +
      dots +
      zones +
      '</svg>';
  }
  function mindHistoryPaint(m, pool) {
    let points = [mindStart(), ...context.mindHistory],
      n = context.mindHistory.length,
      clash = m.on && pool.length && !pool.some((g) => mindAllowed(g.name, m));
    $('mindSize').textContent = n + (' ' + tr('sanity.releve')) + (n === 1 ? '' : 's');
    $('mindPreview').textContent =
      (n ? '' : tr('sanity.ajouter_un_releve') + ' ') +
      (m.id ? '#' + m.id + ' · ' : '') +
      mindTimes[m.when] +
      ' · ' +
      mindPercent(m.avg) +
      (m.on ? (clash ? ' ' + tr('rooms.filtre_suspendu') : ' ' + tr('sanity.filtre_actif')) : '');
    $('mindActive').textContent =
      tr('controller.diagnostic') +
      ' ' +
      (m.id ? '#' + m.id + ' · ' : '') +
      mindTimes[m.when] +
      ' · ' +
      mindPercent(m.avg);
    let html = points
      .map((p) => {
        let name = (p.id ? '#' + p.id + ' · ' : '') + mindTimes[p.when];
        let info =
          p.time +
          (p.when === 'before'
            ? p.hunt === 'natural'
              ? ' ' + tr('sanity.naturelle')
              : ' ' + tr('sanity.maudite_ou_incertaine')
            : '');
        if (p.count)
          info +=
            ' · ' + p.values.map((v, i) => tr('playerInitial') + (i + 1) + ' ' + mindPercent(v)).join(' / ');
        if (p.when === 'before' && p.lower === 'cible' && p.count !== 1 && p.victim !== null)
          info += ' ' + tr('sanity.cible') + ' ' + (p.count ? 'J' + p.who : mindPercent(p.victim));
        let active = p.id === context.mindIndex;
        return (
          '<div class="mindItem"><button type="button" class="mindPoint" data-point="' +
          p.id +
          '" aria-pressed="' +
          active +
          '"><span>' +
          name +
          '<small>' +
          info +
          '</small></span><strong>' +
          mindPercent(p.avg) +
          (active ? '<small>' + tr('controller.actif') + '</small>' : '') +
          '</strong></button>' +
          (p.id
            ? '<button class="dropPoint" type="button" data-drop="' +
              p.id +
              '" aria-label="' +
              tr('removeReading') +
              ' ' +
              p.id +
              ('">' + '×' + '</button>')
            : '') +
          '</div>'
        );
      })
      .reverse()
      .join('');
    if ($('mindPoints').innerHTML !== html) $('mindPoints').innerHTML = html;
    mindChart(points);
    $('mindClear').hidden = !n;
    $('mindFilterLabel').hidden = !m.pre;
    $('mindFilter').disabled = !m.pre;
  }
  function mindPaint(pool, shown) {
    let m = mindRead();
    $('mindPanel').hidden = !m.meter;
    if (!m.meter) {
      $('mindPanel').open = false;
      cancelClear();
      return;
    }
    paintDraft(pool);
    mindHistoryPaint(m, pool);
    let start = m.when === 'start',
      banshee = m.pre && m.count !== 1 && pool.some((g) => g.name === 'Banshee');
    let hint = '',
      list = [],
      title = '';
    if (start) hint = tr('sanity.le_depart_sert_de_repere_seul');
    else if (m.avg === null)
      hint =
        (m.count > 1
          ? tr('sanity.renseigne_tous_les_joueurs_en_vie') + ' '
          : tr('sanity.deplace_le_curseur_ou_saisis_une') + ' ') +
        tr('sanity.seul_un_releve_juste_avant_une');
    else if (m.when === 'during')
      hint = pool.some((g) => g.name === 'Moroï')
        ? tr('sanity.la_vitesse_du_moroi_est_affinee')
        : tr('sanity.cette_mesure_ne_permet_pas_de');
    else if (m.when === 'now') {
      hint = tr('sanity.releve_hors_chasse_aucune_piste_ecartee');
      list = pool
        .filter((g) =>
          g.name === 'Banshee'
            ? m.victim === null
              ? m.avg <= 89.5
              : m.victim <= 52
            : m.avg <= mindCap(g.name, false) + 2,
        )
        .map((g) => g.name);
      title = tr('sanity.chasse_envisageable_selon_la_sante') + list.length + ')';
      hint += ' ' + tr('sanity.les_capacites_speciales_sont_incluses_le');
    } else if (!m.pre) hint = tr('sanity.chasse_maudite_incertaine_ou_contexte_different');
    else if (!m.on) hint = tr('sanity.filtre_desactive_le_releve_est_conserve');
    else {
      let excluded = pool.filter((g) => !mindAllowed(g.name, m));
      let clash = pool.length && excluded.length === pool.length;
      hint =
        (clash
          ? tr('sanity.aucune_piste_ne_correspond_a_ce')
          : shown.length +
            (' ' + tr('controller.sur') + ' ') +
            pool.length +
            (' ' + tr('sanity.pistes_affichees_marge_de_2_points'))) +
        (banshee
          ? ' ' +
            tr('sanity.banshee') +
            ' ' +
            (m.lower === 'inconnue'
              ? tr('sanity.cible_inconnue_hypothese_prudente_jusqu_a')
              : (m.lower === 'cible'
                  ? tr('sanity.sante_de_la_cible')
                  : tr('sanity.minimum_si_cible_inconnue')) +
                ' ' +
                mindPercent(m.victim)) +
            '.'
          : '');
      list = excluded.map(
        (g) =>
          ghostName(g.name) +
          ' (' +
          mindCap(g.name) +
          ' %' +
          (g.name === 'Banshee' ? ' ' + tr('sanity.de_la_cible') : '') +
          ')',
      );
      title =
        (clash ? tr('sanity.seuils_a_verifier') : tr('sanity.pistes_masquees')) + ' (' + list.length + ')';
    }
    $('mindSummary').textContent = title;
    $('mindNames').textContent = list.join(' · ') || tr('sanity.aucune_de_ces_pistes_pour_ce');
    $('mindList').hidden = !title || (!list.length && m.when !== 'now');
    $('mindHint').textContent = hint;
  }
  function clearDraft() {
    for (let k of mindKeys) $(k).value = '';
    $('mindWho').value = '0';
  }
  function cancelClear() {
    context.clearArmed = false;
    $('mindClear').textContent = tr('HuntPanel.effacer_les_releves');
  }
  function mindReset() {
    context.mindHistory = [];
    context.mindNext = 1;
    context.mindIndex = 0;
    cancelClear();
    $('mindWhen').value = 'now';
    $('mindTrigger').value = val('hunt') || 'natural';
    $('mindCount').value = '0';
    $('mindFilter').checked = true;
    $('mindList').open = false;
    $('mindFeedback').textContent = '';
    clearDraft();
  }
  function selectReading(id, feedback) {
    context.mindIndex = id;
    cancelClear();
    let point = context.mindHistory.find((p) => p.id === id);
    if (point?.when === 'before') $('hunt').value = point.hunt;
    $('mindList').open = false;
    $('mindFilter').checked = true;
    $('mindFeedback').textContent = feedback;
    draw();
    let idx = id ? context.mindHistory.findIndex((p) => p.id === id) + 1 : 0;
    const chart = $('mindChart');
    chart.scrollLeft = idx ? Math.max(0, idx * 58 + 52 - chart.clientWidth / 2) : 0;
  }
  $('mindAdd').onclick = () => {
    if (!mindEnabled() || $('mindAdd').disabled) return;
    let p = mindDraft();
    if (p.avg === null) return;
    p.id = context.mindNext++;
    p.time = new Date().toLocaleTimeString(locale(), {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    context.mindHistory.push(p);
    clearDraft();
    selectReading(
      p.id,
      tr('controller.releve') + p.id + (' ' + tr('sanity.ajoute_selectionne_un_point_de_la')),
    );
    $('mindPoints').scrollTop = 0;
    $('mindChart').scrollLeft = $('mindChart').scrollWidth;
    $('mindPoints')
      .querySelector?.('[data-point="' + p.id + '"]')
      ?.focus({ preventScroll: true });
    $('mindSize').scrollIntoView?.({ block: 'nearest' });
  };
  $('mindChart').onclick = $('mindPoints').onclick = (e) => {
    let b = e.target.closest('[data-point],[data-drop]');
    if (!b || !mindEnabled()) return;
    if (b.dataset.drop !== undefined) {
      let id = +b.dataset.drop;
      context.mindHistory = context.mindHistory.filter((p) => p.id !== id);
      if (context.mindIndex === id) selectReading(0, tr('sanity.releve_supprime_retour_au_debut_de'));
      else {
        cancelClear();
        $('mindFeedback').textContent = tr('controller.releve') + id + (' ' + tr('sanity.supprime'));
        draw();
      }
    } else if (b.dataset.point !== undefined && +b.dataset.point !== context.mindIndex) {
      selectReading(+b.dataset.point, tr('sanity.le_diagnostic_utilise_le_point_selectionne'));
    }
    $('mindPoints').querySelector?.('[aria-pressed="true"]')?.focus({ preventScroll: true });
  };
  $('mindClear').onclick = () => {
    if (!context.clearArmed) {
      context.clearArmed = true;
      $('mindClear').textContent = tr('sanity.confirmer_la_suppression_de_tous_les');
      return;
    }
    mindReset();
    draw();
    $('mindFeedback').textContent = tr('sanity.historique_efface');
    moveFocus('mindWhen');
  };
  function draftChanged() {
    cancelClear();
    $('mindFeedback').textContent = '';
    paintDraft(candidates(+val('limit'), context.states));
  }
  $('mindWhen').onchange = () => {
    $('mindTrigger').value = val('hunt');
    draftChanged();
  };
  $('mindCount').onchange = () => {
    $('mindWho').value = '0';
    draftChanged();
  };
  $('mindTrigger').onchange = $('mindWho').onchange = draftChanged;
  $('mindFilter').onchange = () => draw();
  for (let k of mindKeys) {
    $(k).oninput = draftChanged;
    $(k + 'Range').oninput = () => {
      $(k).value = val(k + 'Range');
      draftChanged();
    };
    $(k + 'Range').onclick = () => {
      if (!val(k)) $(k + 'Range').oninput();
    };
  }
  return { mindPaint, mindReset };
}
