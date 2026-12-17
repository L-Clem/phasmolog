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
      range.setAttribute('aria-valuetext', v === null ? 'Non renseignée' : mindPercent(v));
      $(k).setAttribute('aria-invalid', String(invalid));
    }
    $('mindEffect').textContent = before
      ? natural
        ? 'La moyenne juste avant le déclenchement permet de filtrer les pistes.'
        : 'Une chasse maudite ou incertaine ne filtre aucune piste.'
      : m.when === 'now'
        ? 'Ce point suit l’évolution de l’équipe, sans écarter de piste.'
        : 'Ce point affine la vitesse du Moroï, sans filtrer les seuils de chasse.';
    $('mindError').textContent = bad
      ? 'Saisis une valeur entre 0 et 100 %.'
      : m.avg === null
        ? m.count > 1
          ? 'Renseigne tous les joueurs en vie, y compris ceux dans le camion.'
          : 'Déplace le curseur ou saisis une valeur de 0 à 100 %.'
        : 'Le point ajouté deviendra le relevé actif du diagnostic.';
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
        ' H' +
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
        line += (line ? ' L' : 'M') + a + ' ' + b;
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
        (p.id ? '#' + p.id : 'Départ') +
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
    $('mindSize').textContent = n + ' relevé' + (n === 1 ? '' : 's');
    $('mindPreview').textContent =
      (n ? '' : 'Ajouter un relevé · ') +
      (m.id ? '#' + m.id + ' · ' : '') +
      mindTimes[m.when] +
      ' · ' +
      mindPercent(m.avg) +
      (m.on ? (clash ? ' · Filtre suspendu' : ' · Filtre actif') : '');
    $('mindActive').textContent =
      'Diagnostic · ' + (m.id ? '#' + m.id + ' · ' : '') + mindTimes[m.when] + ' · ' + mindPercent(m.avg);
    let html = points
      .map((p) => {
        let name = (p.id ? '#' + p.id + ' · ' : '') + mindTimes[p.when];
        let info =
          p.time +
          (p.when === 'before' ? (p.hunt === 'natural' ? ' · Naturelle' : ' · Maudite ou incertaine') : '');
        if (p.count) info += ' · ' + p.values.map((v, i) => 'J' + (i + 1) + ' ' + mindPercent(v)).join(' / ');
        if (p.when === 'before' && p.lower === 'cible' && p.count !== 1 && p.victim !== null)
          info += ' · Cible ' + (p.count ? 'J' + p.who : mindPercent(p.victim));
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
          (active ? '<small>Actif</small>' : '') +
          '</strong></button>' +
          (p.id
            ? '<button class="dropPoint" type="button" data-drop="' +
              p.id +
              '" aria-label="Supprimer le relevé ' +
              p.id +
              '">×</button>'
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
    if (start)
      hint =
        'Le départ sert de repère. Seul un relevé juste avant une chasse naturelle peut filtrer les pistes.';
    else if (m.avg === null)
      hint =
        (m.count > 1
          ? 'Renseigne tous les joueurs en vie, y compris ceux dans le camion. '
          : 'Déplace le curseur ou saisis une valeur de 0 à 100 %. ') +
        'Seul un relevé juste avant une chasse naturelle peut filtrer les pistes.';
    else if (m.when === 'during')
      hint = pool.some((g) => g.name === 'Moroï')
        ? 'La vitesse du Moroï est affinée pour cette poursuite. Aucun seuil de déclenchement ne s’applique.'
        : 'Cette mesure ne permet pas de déduire le seuil au départ de la chasse.';
    else if (m.when === 'now') {
      hint = 'Relevé hors chasse. Aucune piste écartée.';
      list = pool
        .filter((g) =>
          g.name === 'Banshee'
            ? m.victim === null
              ? m.avg <= 89.5
              : m.victim <= 52
            : m.avg <= mindCap(g.name, false) + 2,
        )
        .map((g) => g.name);
      title = 'Chasse envisageable selon la santé (' + list.length + ')';
      hint +=
        ' Les capacités spéciales sont incluses. Le délai de préparation et les autres conditions restent à vérifier.';
    } else if (!m.pre)
      hint = 'Chasse maudite, incertaine ou contexte différent dans Chasse. Aucun filtre de santé.';
    else if (!m.on) hint = 'Filtre désactivé. Le relevé est conservé.';
    else {
      let excluded = pool.filter((g) => !mindAllowed(g.name, m));
      let clash = pool.length && excluded.length === pool.length;
      hint =
        (clash
          ? 'Aucune piste ne correspond à ce relevé. Toutes les pistes issues des preuves restent affichées. Vérifie le moment et le type de chasse.'
          : shown.length +
            ' sur ' +
            pool.length +
            ' pistes affichées. Marge de 2 points. Les preuves sont conservées.') +
        (banshee
          ? ' Banshee · ' +
            (m.lower === 'inconnue'
              ? 'cible inconnue, hypothèse prudente jusqu’à 4 joueurs'
              : (m.lower === 'cible' ? 'santé de la cible' : 'minimum si cible inconnue') +
                ' ' +
                mindPercent(m.victim)) +
            '.'
          : '');
      list = excluded.map(
        (g) => g.name + ' (' + mindCap(g.name) + ' %' + (g.name === 'Banshee' ? ' de la cible' : '') + ')',
      );
      title = (clash ? 'Seuils à vérifier' : 'Pistes masquées') + ' (' + list.length + ')';
    }
    $('mindSummary').textContent = title;
    $('mindNames').textContent = list.join(' · ') || 'Aucune de ces pistes pour ce relevé.';
    $('mindList').hidden = !title || (!list.length && m.when !== 'now');
    $('mindHint').textContent = hint;
  }
  function clearDraft() {
    for (let k of mindKeys) $(k).value = '';
    $('mindWho').value = '0';
  }
  function cancelClear() {
    context.clearArmed = false;
    $('mindClear').textContent = 'Effacer les relevés';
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
    p.time = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    context.mindHistory.push(p);
    clearDraft();
    selectReading(
      p.id,
      'Relevé #' + p.id + ' ajouté. Sélectionne un point de la liste pour l’utiliser dans le diagnostic.',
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
      if (context.mindIndex === id) selectReading(0, 'Relevé supprimé. Retour au début de partie.');
      else {
        cancelClear();
        $('mindFeedback').textContent = 'Relevé #' + id + ' supprimé.';
        draw();
      }
    } else if (b.dataset.point !== undefined && +b.dataset.point !== context.mindIndex) {
      selectReading(+b.dataset.point, 'Le diagnostic utilise le point sélectionné.');
    }
    $('mindPoints').querySelector?.('[aria-pressed="true"]')?.focus({ preventScroll: true });
  };
  $('mindClear').onclick = () => {
    if (!context.clearArmed) {
      context.clearArmed = true;
      $('mindClear').textContent = 'Confirmer la suppression de tous les relevés';
      return;
    }
    mindReset();
    draw();
    $('mindFeedback').textContent = 'Historique effacé.';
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
