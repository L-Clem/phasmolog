import { flushSync } from 'svelte';
import { lookup } from '../domain/catalog.js';
import {
  matchKinds,
  matchTriggers,
  matchSightings,
  matchMaxTime,
  freshMatch,
  matchTime,
  matchParseTime,
  matchValidEvent,
} from '../domain/journal.js';
export function setupJournal(context) {
  const { $, val, mindPercent, draw, moveFocus, peerChanged, view } = context;
  const { matchOrdered, matchCriteria, isFriendly } = context.rules;
  // Le journal utilise le temps écoulé de la partie, même après rechargement.
  const matchStore = 'phasmo.fr.match.v1';
  let match = freshMatch();
  let matchEditor = null,
    matchReturn = null,
    matchStorage = true;

  function matchSeconds() {
    return Math.min(
      matchMaxTime,
      Math.floor((match.elapsed + (match.since === null ? 0 : Math.max(0, Date.now() - match.since))) / 1000),
    );
  }
  function matchSave() {
    peerChanged();
    if (context.session.visiting) return;
    try {
      localStorage.setItem(matchStore, JSON.stringify(match));
      matchStorage = true;
    } catch {
      matchStorage = false;
    }
  }
  function matchLoad() {
    try {
      const stored = JSON.parse(localStorage.getItem(matchStore));
      if (!stored || !Array.isArray(stored.events)) return;
      const ids = new Set();
      const events = stored.events.filter((e) => {
        if (!matchValidEvent(e) || ids.has(e.id)) return false;
        ids.add(e.id);
        return true;
      });
      match = {
        elapsed: Number.isFinite(stored.elapsed)
          ? Math.min(matchMaxTime * 1000, Math.max(0, stored.elapsed))
          : 0,
        since: Number.isFinite(stored.since) && stored.since > 0 ? Math.min(stored.since, Date.now()) : null,
        active: events.some((e) => e.id === stored.active && e.kind === 'hunt' && e.end === null)
          ? stored.active
          : null,
        events,
      };
    } catch {
      matchStorage = false;
    }
  }
  function matchAnnounce(message) {
    $('matchFeedback').textContent =
      message + (matchStorage ? '' : ' Le stockage du navigateur est indisponible.');
  }
  function matchNewEvent(kind) {
    const [high, low] = crypto.getRandomValues(new Uint32Array(2));
    return {
      id: 1 + (high & 0xffff) * 0x100000000 + low,
      kind,
      at: matchSeconds(),
      end: null,
      trigger: 'unknown',
      sanity: null,
      sighting: '',
      confirmed: false,
      note: '',
      enabled: false,
    };
  }
  function matchTimeElement(element, seconds) {
    const text = matchTime(seconds);
    if (element.textContent !== text) {
      element.textContent = text;
      element.dateTime = 'PT' + seconds + 'S';
    }
  }
  function matchActiveHunt() {
    return match.events.find((e) => e.id === match.active);
  }
  function matchPaintClock() {
    const seconds = matchSeconds();
    const running = match.since !== null,
      hunt = matchActiveHunt();
    matchTimeElement($('matchClock'), seconds);
    $('matchState').textContent = running
      ? hunt
        ? 'Chasse'
        : 'En cours'
      : seconds || match.events.length
        ? 'En pause'
        : 'Prêt';
    $('matchTracker').toggleAttribute('data-running', running);
    $('matchTracker').toggleAttribute('data-hunting', !!hunt);
    const control = $('matchToggle');
    control.textContent = running ? 'Pause' : seconds || match.events.length ? 'Reprendre' : 'Démarrer';
    control.setAttribute(
      'aria-label',
      running
        ? 'Mettre le chrono en pause'
        : seconds || match.events.length
          ? 'Reprendre le chrono'
          : 'Démarrer le chrono',
    );
    $('matchHunt').textContent = hunt ? 'Fin de chasse' : 'Début de chasse';
    $('matchHunt').disabled = isFriendly() && !hunt;
    $('matchHuntLive').hidden = !hunt;
    if (hunt) matchTimeElement($('matchHuntClock'), Math.max(0, seconds - hunt.at));
  }
  function matchRow(event, test) {
    const active = event.id === match.active;
    let title = matchKinds[event.kind],
      facts = [];
    if (event.kind === 'hunt') {
      facts.push(matchTriggers[event.trigger]);
      if (event.end !== null) facts.push('Durée ' + matchTime(event.end - event.at));
      else if (active) facts.push('En cours');
      else facts.push('Fin inconnue');
      if (event.sanity !== null) facts.push(mindPercent(event.sanity) + ' au départ');
      if (test.spacing !== null) facts.push(test.spacing + ' s depuis la chasse précédente');
    }
    if (event.kind === 'sanity') {
      title += event.player ? ' · Joueur ' + event.player : ' · Moyenne de l’équipe';
      facts.push(mindPercent(event.sanity));
    }
    if (event.kind === 'sighting') facts.push(matchSightings[event.sighting]);
    if (event.kind === 'incense')
      facts.push(event.confirmed ? 'Réussi hors chasse' : 'Effet ou contexte incertain');
    return { event, title, facts, labels: test.labels };
  }
  function matchPaintJournal(ordered = matchOrdered(), criteria = matchCriteria(ordered)) {
    const category = val('matchCategory');
    const shown = [...ordered].reverse().filter((event) => !category || event.kind === category);
    view.rows = shown.map((e) => matchRow(e, criteria.get(e.id)));
    $('matchEmpty').hidden = !!shown.length;
    $('matchEmpty').textContent = match.events.length
      ? 'Aucun événement de ce type.'
      : 'Démarre le chrono, puis note ta première observation. Tu peux aussi ajouter une chasse passée.';
  }
  function matchPaint(result, ordered, criteria, count) {
    const status = $('matchFilterStatus'),
      shortcut = $('matchDiagnostic');
    const labels = [];
    if (result.conflict)
      labels.push('Filtres du journal suspendus. Aucun résultat compatible avec les indices actuels.');
    else if (result.active) {
      labels.push(result.active + (result.active === 1 ? ' événement appliqué' : ' événements appliqués'));
      labels.push(
        result.removed
          ? result.removed + (result.removed === 1 ? ' piste masquée' : ' pistes masquées')
          : 'Aucune piste supplémentaire écartée',
      );
    }
    if (result.paused)
      labels.push(result.paused + (result.paused === 1 ? ' événement en pause' : ' événements en pause'));
    $('matchFilterSummary').hidden = shortcut.hidden = !labels.length;
    status.toggleAttribute('data-conflict', result.conflict);
    status.textContent = labels.join(' · ');
    $('matchSeeResult').textContent = 'Diagnostic · ' + count + (count === 1 ? ' piste' : ' pistes');
    shortcut.textContent = result.conflict
      ? 'Suivi · Filtres suspendus'
      : result.removed
        ? 'Suivi · ' + result.removed + (result.removed === 1 ? ' piste masquée' : ' pistes masquées')
        : 'Voir les filtres du suivi';
    matchPaintClock();
    matchPaintJournal(ordered, criteria);
  }

  function setTrackerOpen(open) {
    $('matchJump').setAttribute('aria-expanded', String(open));
    $('matchBody').hidden = !open;
  }
  $('matchJump').onclick = () => setTrackerOpen($('matchBody').hidden);
  function matchOpen() {
    setTrackerOpen(true);
    moveFocus('matchJump');
  }
  function matchEdit(kind, event = null, origin = null) {
    matchEditor = event || { ...matchNewEvent(kind), id: null };
    matchReturn = origin;
    const form = $('matchForm'),
      editing = !!event;
    form.hidden = false;
    form.dataset.kind = kind;
    $('matchFormTitle').textContent = editing
      ? 'Modifier · ' + matchKinds[kind]
      : kind === 'hunt'
        ? 'Ajouter une chasse passée'
        : 'Ajouter · ' + matchKinds[kind];
    for (const field of form.querySelectorAll('[data-match-for]')) {
      field.hidden = !field.dataset.matchFor.split(' ').includes(kind);
      for (const control of field.querySelectorAll('input, select')) control.disabled = field.hidden;
    }
    for (const button of document.querySelectorAll('[data-match-new]')) {
      button.setAttribute('aria-pressed', String(!editing && button.dataset.matchNew === kind));
    }
    $('matchAt').value = matchTime(matchEditor.at);
    $('matchEnd').value = matchEditor.end === null ? '' : matchTime(matchEditor.end);
    $('matchEnd').disabled = $('matchEnd').disabled || (!!event && event.id === match.active);
    $('matchTrigger').value = matchEditor.trigger;
    $('matchSanity').value = matchEditor.sanity ?? '';
    $('matchSanity').required = kind === 'sanity';
    $('matchSanityLabel').textContent =
      kind === 'hunt' ? 'Sanité moyenne juste avant (%)' : 'Santé mentale (%)';
    if (kind === 'sanity') {
      const player = $('matchPlayer'),
        legacy = $('matchPlayerLegacy');
      const wasTeamReading = editing && event.player === undefined;
      legacy.disabled = legacy.hidden = !wasTeamReading;
      const lastPlayer = Number(player.value) || 1;
      player.value = wasTeamReading ? 'team' : String(event?.player || lastPlayer);
    }
    $('matchSighting').value = matchEditor.sighting;
    $('matchIncense').checked = matchEditor.confirmed;
    $('matchNote').value = matchEditor.note;
    $('matchNote').required = kind === 'note';
    $('matchNoteLabel').textContent = kind === 'note' ? 'Note' : 'Note facultative';
    matchFormError('');
    matchSightingHelp();
    const firstField = {
      sanity: 'matchSanity',
      note: 'matchNote',
      hunt: 'matchAt',
      sighting: 'matchSighting',
      incense: 'matchIncense',
    };
    $(firstField[kind]).focus({ preventScroll: true });
    form.scrollIntoView({ block: 'nearest' });
  }
  function matchClose(returnFocus = true) {
    $('matchForm').hidden = true;
    for (const button of document.querySelectorAll('[data-match-new]'))
      button.setAttribute('aria-pressed', 'false');
    matchEditor = null;
    if (returnFocus) (matchReturn?.isConnected ? matchReturn : $('matchJump')).focus({ preventScroll: true });
    matchReturn = null;
  }
  function matchFormError(message, control = null) {
    const output = $('matchFormError');
    output.hidden = !message;
    output.textContent = message;
    if (control) control.focus();
  }
  function matchSightingHelp() {
    const sighting = val('matchSighting');
    $('matchSightingHelp').textContent = sighting
      ? lookup.get(sighting).label
      : 'Une ombre ou une silhouette seule reste dans l’historique.';
  }
  function matchPut(event) {
    const index = match.events.findIndex((e) => e.id === event.id);
    if (index < 0) match.events.push(event);
    else match.events[index] = event;
    const farthest = event.end ?? event.at;
    if (farthest > matchSeconds()) {
      match.elapsed = farthest * 1000;
      if (match.since !== null) match.since = Date.now();
    }
    matchSave();
  }
  function matchReset() {
    match = freshMatch();
    matchClose(false);
    $('matchCategory').value = '';
    $('matchPlayer').value = '1';
    $('matchFeedback').textContent = '';
    matchSave();
  }

  $('matchToggle').onclick = () => {
    if (match.since === null) {
      match.since = Date.now();
    } else {
      match.elapsed += Math.max(0, Date.now() - match.since);
      match.since = null;
    }
    matchSave();
    matchPaintClock();
  };
  $('matchHunt').onclick = () => {
    const active = matchActiveHunt();
    if (active) {
      match.active = null;
      matchPut({ ...active, end: Math.max(active.at, matchSeconds()) });
      matchAnnounce('Fin de chasse enregistrée. Modifie la chasse pour préciser son déclenchement.');
    } else {
      if (isFriendly()) return;
      const event = matchNewEvent('hunt');
      if (match.since === null) match.since = Date.now();
      match.active = event.id;
      matchPut(event);
      matchAnnounce('Début de chasse enregistré.');
    }
    if (val('matchCategory') && val('matchCategory') !== 'hunt') $('matchCategory').value = '';
    if (matchEditor?.id === active?.id && active) matchClose(false);
    draw();
  };
  $('matchSighting').onchange = matchSightingHelp;
  $('matchCategory').onchange = () => matchPaintJournal();
  $('matchCancel').onclick = () => matchClose();
  $('matchDiagnostic').onclick = $('toMatch').onclick = matchOpen;
  $('matchSeeResult').onclick = () => moveFocus('result');
  $('matchTracker').querySelector('.matchQuick').onclick = (event) => {
    const button = event.target.closest('[data-match-new]');
    if (!button) return;
    if (button.getAttribute('aria-pressed') === 'true') matchClose();
    else matchEdit(button.dataset.matchNew, null, button);
  };
  $('matchForm').onsubmit = (event) => {
    event.preventDefault();
    if (!matchEditor) return;
    const kind = matchEditor.kind;
    const at = matchParseTime(val('matchAt'));
    if (at === null) return matchFormError('Saisis un temps comme 04:25 ou 01:04:25.', $('matchAt'));
    if (match.active !== null && matchEditor.id === match.active && at > matchSeconds()) {
      return matchFormError('Choisis un début antérieur au temps actuel de la partie.', $('matchAt'));
    }
    const endText = val('matchEnd').trim();
    const end = kind === 'hunt' && !$('matchEnd').disabled && endText ? matchParseTime(endText) : null;
    if (kind === 'hunt' && !$('matchEnd').disabled && endText && (end === null || end < at)) {
      return matchFormError('Saisis une fin de chasse au format mm:ss, après le début.', $('matchEnd'));
    }
    const value = val('matchSanity');
    const sanity = kind === 'sanity' || (kind === 'hunt' && value !== '') ? Number(value) : null;
    const note = val('matchNote').trim();
    if (kind === 'note' && !note) return matchFormError('Saisis une note à conserver.', $('matchNote'));
    // Une chasse ou une note peut être enregistrée après l’ouverture du formulaire.
    const old = match.events.find((e) => e.id === matchEditor.id);
    if (matchEditor.id && !old) return matchFormError('Cet événement a été retiré de la partie.');
    const record = {
      ...(old || matchNewEvent(kind)),
      at,
      end,
      sanity,
      note,
      trigger: kind === 'hunt' ? val('matchTrigger') : 'unknown',
      sighting: kind === 'sighting' ? val('matchSighting') : '',
      confirmed: kind === 'incense' && $('matchIncense').checked,
    };
    if (kind === 'sanity') {
      const player = Number(val('matchPlayer'));
      if (player) record.player = player;
      else delete record.player;
    }
    matchPut(record);
    if (val('matchCategory') && val('matchCategory') !== kind) $('matchCategory').value = '';
    matchClose();
    draw();
    const savedRow = $('matchTimeline').querySelector('[data-id="' + record.id + '"]');
    if (savedRow) $('matchTimeline').scrollTop = savedRow.offsetTop;
    matchAnnounce((old ? 'Mis à jour' : 'Ajouté') + ' · ' + matchKinds[kind] + ' à ' + matchTime(at));
  };
  $('matchTimeline').onclick = (event) => {
    const button = event.target.closest('[data-match-action]');
    if (!button) return;
    const row = button.closest('[data-id]');
    const entry = match.events.find((e) => e.id === +row.dataset.id);
    if (!entry) return;
    const action = button.dataset.matchAction;
    if (action === 'edit') return matchEdit(entry.kind, entry, button);
    let focus = button;
    if (action === 'delete') {
      if (!confirm('Supprimer cet événement du journal à ' + matchTime(entry.at) + ' ?')) return;
      focus = row.nextElementSibling || row.previousElementSibling;
      if (match.active === entry.id) match.active = null;
      if (matchEditor?.id === entry.id) matchClose(false);
      match.events = match.events.filter((e) => e.id !== entry.id);
    } else {
      entry.enabled = !entry.enabled;
    }
    const focusId = focus?.closest('[data-id]')?.dataset.id;
    matchSave();
    draw();
    flushSync();
    const nextRow = focusId ? $('matchTimeline').querySelector('[data-id="' + focusId + '"]') : null;
    (
      nextRow?.querySelector('[data-match-action="' + (action === 'filter' ? 'filter' : 'edit') + '"]') ||
      $('matchCategory')
    ).focus({ preventScroll: true });
    matchAnnounce(
      action === 'delete'
        ? 'Événement supprimé.'
        : entry.enabled
          ? 'Filtre du journal activé.'
          : 'Filtre du journal retiré.',
    );
  };
  matchLoad();
  const clockTimer = setInterval(() => {
    if (match.since === null) return;
    const seconds = matchSeconds();
    matchTimeElement($('matchClock'), seconds);
    const hunt = matchActiveHunt();
    if (hunt) matchTimeElement($('matchHuntClock'), Math.max(0, seconds - hunt.at));
  }, 250);
  return {
    get match() {
      return match;
    },
    set match(value) {
      match = value;
    },
    get matchEditor() {
      return matchEditor;
    },
    matchSave,
    matchPaint,
    matchClose,
    matchReset,
    clockTimer,
  };
}
