import { tr, locale, ghostName } from '../i18n/index.ts';
import { flushSync } from 'svelte';
import { lookup } from '../domain/catalog.ts';
import {
  huntChoices,
  matchKinds,
  matchTriggers,
  matchSightings,
  matchMaxTime,
  freshMatch,
  matchTime,
  matchParseTime,
  matchValidEvent,
} from '../domain/journal.ts';
import { playerView, playerFacts, playerEntries, nextEventId } from './players.ts';
import { entityFrame } from './entity-states.ts';
import { types, journalEntries, factDetails, journalRecord } from './events.ts';
import { protocol } from '../domain/rules/contract.ts';
import { playerState } from '../domain/rules/players.ts';

export function setupJournal(context) {
  const { $, val, mindPercent, draw, moveFocus, peerChanged, view } = context;
  const { read, isFriendly } = context.rules;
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
        since: Number.isSafeInteger(stored.since) && stored.since > 0 ? Math.min(stored.since, Date.now()) : null,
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
      message + (matchStorage ? '' : ' ' + tr('journal.le_stockage_du_navigateur_est_indisponible'));
  }
  function matchNewEvent(kind) {
    return {
      id: nextEventId(match.events),
      ...(context.session.author ? { author: context.session.author } : {}),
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
        ? tr('App.chasse')
        : tr('journal.en_cours')
      : seconds || match.events.some((event) => event.kind !== 'note')
        ? tr('journal.en_pause')
        : tr('Tracker.pret');
    $('matchTracker').toggleAttribute('data-running', running);
    $('matchTracker').toggleAttribute('data-hunting', !!hunt);
    view.clock = running ? 'running'
      : seconds || match.events.some((event) => event.kind !== 'note') ? 'paused' : 'ready';
    $('matchHunt').textContent = hunt ? tr('journal.fin_de_chasse') : tr('Tracker.debut_de_chasse');
    $('matchHunt').setAttribute('aria-pressed', String(!!hunt));
    $('matchHunt').disabled = isFriendly() && !hunt;
    $('matchHuntLive').hidden = !hunt;
    if (hunt) matchTimeElement($('matchHuntClock'), Math.max(0, seconds - hunt.at));
  }
  const numberOrNull = (key) => val(key).trim() === '' ? null : Number(val(key).replace(',', '.'));
  function hiddenEvent(event) {
    return (!view.monitor && event?.kind === 'sanity') ||
      (event?.fact?.type === 'witness' && view.hiddenSigns.includes(event.fact.sign));
  }
  function updatePlayers() {
    const hidden = !view.monitor;
    $('matchSanity').parentElement.hidden = $('matchSanity').disabled = hidden;
    $('huntDuring').parentElement.hidden = $('huntDuring').disabled = hidden;
    $('huntPlayers').hidden = $('huntCount').disabled = hidden;
    const n = Number(val('huntCount'));
    $('huntTarget').disabled = $('huntTarget').parentElement.hidden = hidden || n === 1;
    $('matchSanity').readOnly = n > 0;
    const values = [];
    for (let i = 1; i <= 4; i++) {
      const field = $('huntPlayer' + i);
      field.disabled = field.parentElement.hidden = hidden || i > n;
      field.required = i <= n;
      if (i <= n) values.push(numberOrNull(field.id));
    }
    if (!hidden && n) $('matchSanity').value = values.includes(null) ? '' : values.reduce((a, b) => a + b, 0) / n;
  }
  $('huntCount').onchange = updatePlayers;
  for (let i = 1; i <= 4; i++) $('huntPlayer' + i).oninput = updatePlayers;
  $('speed').oninput = () => { $('pace').value = val('speed') ? 'exact' : ''; };
  $('pace').onchange = () => { if (val('pace') !== 'exact') $('speed').value = ''; };
  function editHunt(event) {
    const o = event.observation;
    for (const [key, choices] of Object.entries(huntChoices)) $(key).value = o?.[key] ?? choices[0];
    $('speed').value = o?.speed ?? '';
    $('huntTemp').value = o?.temp ?? '';
    $('huntDuring').value = o?.during ?? '';
    $('huntTarget').value = o?.target ?? '';
    $('huntCount').value = o?.players.length ?? 0;
    for (let i = 1; i <= 4; i++) $('huntPlayer' + i).value = o?.players[i - 1] ?? '';
    $('huntContext').open = !!o && (o.temp !== null || o.during !== null || !!(o.gear || o.power || o.talk || o.lit || o.sprinting || o.flame));
    $('huntPlayers').open = !!o && (o.players.length > 0 || o.target !== null);
    $('huntEnabled').checked = event.enabled || (!o && event.trigger === 'unknown' && event.sanity === null);
    updatePlayers();
  }
  function observation() {
    return {
      ...Object.fromEntries(Object.keys(huntChoices).map((key) => [key, val(key)])),
      speed: val('pace') === 'exact' ? numberOrNull('speed') : null,
      temp: numberOrNull('huntTemp'), during: numberOrNull('huntDuring'), target: $('huntTarget').disabled ? null : numberOrNull('huntTarget'),
      players: Array.from({ length: +val('huntCount') }, (_, i) => numberOrNull('huntPlayer' + (i + 1))),
    };
  }
  function matchRow(event, test, reports) {
    const active = event.id === match.active;
    let title = matchKinds[event.kind],
      facts = [];
    if (event.kind === 'hunt') {
      facts.push(matchTriggers[event.trigger]);
      const o = event.observation;
      if (o?.pace) {
        const speed = o.speed === null
          ? { slow: tr('HuntPanel.lente'), normal: tr('HuntPanel.normale'), fast: tr('HuntPanel.rapide') }[o.pace]
          : o.speed.toLocaleString(locale()) + ' m/s';
        const phase = o.phase === 'base' ? ' ' + tr('HuntPanel.avant_detection') : o.phase === 'chase' ? ' ' + tr('HuntPanel.en_poursuite') : '';
        facts.push(speed + phase);
      }
      if (o?.los) facts.push(o.los === 'yes' ? tr('journal.acceleration_a_vue') : tr('journal.sans_acceleration_a_vue'));
      if (o?.gear) facts.push(o.gear === 'on' ? tr('journal.appareils_actifs') : tr('journal.appareils_inactifs'));
      if (o?.power) facts.push(o.power === 'on' ? tr('journal.courant_actif') : tr('journal.courant_coupe'));
      if (o?.temp != null) facts.push(o.temp + ' °C');
      if (view.monitor && o?.during != null) facts.push(mindPercent(o.during) + ' ' + tr('HuntPanel.en_poursuite'));
      if (event.end !== null) facts.push(tr('journal.duree') + ' ' + matchTime(event.end - event.at));
      else if (active) facts.push(tr('journal.en_cours'));
      else facts.push(tr('journal.fin_inconnue'));
      if (view.monitor && event.sanity !== null) facts.push(mindPercent(event.sanity) + (' ' + tr('journal.au_depart')));
      if (test.spacing !== null)
        facts.push(test.spacing + (' ' + tr('journal.s_depuis_la_chasse_precedente')));
    }
    if (event.kind === 'sanity') {
      title += event.player
        ? ' ' + tr('journal.joueur') + ' ' + event.player
        : ' ' + tr('journal.moyenne_de_l_equipe');
      facts.push(mindPercent(event.sanity));
    }
    if (event.kind === 'sighting') facts.push(matchSightings[event.sighting]);
    if (event.kind === 'incense')
      facts.push(
        event.confirmed ? tr('journal.reussi_hors_chasse') : tr('journal.effet_ou_contexte_incertain'),
      );
    if (event.fact) {
      title = tr('events.' + event.fact.type);
      facts = factDetails(event.fact, tr, reports, view.monitor);
    }
    return { event, title, facts, labels: test?.labels ?? [] };
  }
  function matchPaintJournal(result = read('timeline')) {
    const events = read('journal');
    const criteria = new Map(result.criteria.map(c => [c.id, c]));
    const shown = journalEntries(events, val('matchCategory'), val('matchAuthor'))
      .filter(event => !hiddenEvent(event));
    const { reports } = read('eventLog');
    view.rows = shown.map(e => matchRow(e, criteria.get(e.id), reports));
    $('matchEmpty').hidden = !!shown.length;
    $('matchEmpty').textContent = Object.keys(events).length
      ? tr('journal.aucun_evenement_de_ce_type')
      : tr('Tracker.demarre_le_chrono_puis_note_ta');
  }
  let lastFrameSecond = null;
  let selectedHunt = null;
  function paintEntities(at, force = false) {
    if (!$('entityStates').open) return;
    if (!force && (selectedHunt != null || lastFrameSecond === at)) return;
    const frame = entityFrame(context.rules.replayAt(at),selectedHunt);
    selectedHunt = frame.selected;
    lastFrameSecond = at;
    view.entityFrame = frame;
  }
  $('entityStates').ontoggle = () => paintEntities(matchSeconds(),true);
  $('entityMoment').onchange = () => {
    selectedHunt = Number(val('entityMoment')) || null;
    paintEntities(matchSeconds(),true);
  };
  let nextRetarget = null;
  function paintPlayers(at) {
    let state = read('playerState');
    if (state.retargetAt !== null && state.retargetAt <= at)
      state = playerState({ ...read('eventLog'), at });
    nextRetarget = state.retargetAt > at ? state.retargetAt : null;
    view.players = playerView(state);
  }
  function savePlayers(draft) {
    const facts = playerFacts(view.players, draft, view.monitor);
    if (!facts.length) return;
    const entries = playerEntries(match.events, facts, matchSeconds(), context.session.author);
    match.events.push(...entries);
    matchSave();
    draw();
    matchAnnounce(tr('players.saved'));
  }
  function matchPaint(result, count) {
    const monitor = val('monitor') === 'Oui';
    if (view.monitor !== monitor) {
      view.monitor = monitor;
      if (!monitor && val('matchCategory') === 'sanity') $('matchCategory').value = '';
      if (matchEditor?.kind === 'hunt') updatePlayers();
    }
    if (hiddenEvent(matchEditor)) matchClose(false);
    paintPlayers(matchSeconds());
    paintEntities(matchSeconds(),true);
    const {size,site,last,history} = read('spatialContext');
    view.spatial = {size,site,last,ambiguous: !!last && history.at(-2)?.at === last.at};
    const status = $('matchFilterStatus'),
      shortcut = $('matchDiagnostic');
    const labels = [];
    if (result.conflict) labels.push(tr('journal.filtres_du_journal_suspendus_aucun_resultat'));
    else if (result.active) {
      labels.push(
        result.active +
          (result.active === 1
            ? ' ' + tr('journal.evenement_applique')
            : ' ' + tr('journal.evenements_appliques')),
      );
      labels.push(
        result.removed
          ? result.removed +
              (result.removed === 1 ? ' ' + tr('journal.piste_masquee') : ' ' + tr('journal.pistes_masquees'))
          : tr('journal.aucune_piste_supplementaire_ecartee'),
      );
    }
    if (result.paused)
      labels.push(
        result.paused +
          (result.paused === 1
            ? ' ' + tr('journal.evenement_en_pause')
            : ' ' + tr('journal.evenements_en_pause')),
      );
    $('matchFilterSummary').hidden = shortcut.hidden = !labels.length;
    status.toggleAttribute('data-conflict', result.conflict);
    const trends = result.conflict ? [] : [...result.trends].filter(([name]) => result.pool.some((g) => g.name === name));
    $('huntTrends').hidden = !trends.length;
    $('huntTrends').textContent = trends.map(([name, text]) => ghostName(name) + ' · ' + text).join('\n');
    status.textContent = labels.join(' · ');
    $('matchSeeResult').textContent =
      tr('controller.diagnostic') +
      ' ' +
      count +
      (count === 1 ? ' ' + tr('controller.piste') : ' ' + tr('journal.pistes'));
    shortcut.textContent = result.conflict
      ? tr('journal.suivi_filtres_suspendus')
      : result.removed
        ? tr('journal.suivi') +
          ' ' +
          result.removed +
          (result.removed === 1 ? ' ' + tr('journal.piste_masquee') : ' ' + tr('journal.pistes_masquees'))
        : tr('journal.voir_les_filtres_du_suivi');
    matchPaintClock();
    matchPaintJournal(result);
  }

  function expandTracker() {
    view.trackerOpen = true;
    flushSync();
  }
  function matchOpen() {
    expandTracker();
    moveFocus('matchJump');
  }
  function matchEdit(kind, event = null, origin = null, initial?: string, at?: number) {
    if ((!view.monitor && kind === 'sanity') || hiddenEvent(event)) return;
    matchEditor = event ? structuredClone(event) : { ...matchNewEvent(kind), id: null };
    if (at != null) matchEditor.at = at;
    view.eventConflict = null;
    view.entry = {...structuredClone(matchEditor),initial};
    flushSync();
    matchReturn = origin;
    const form = $('matchForm'),
      editing = !!event;
    form.hidden = false;
    form.dataset.kind = kind;
    $('matchFormTitle').textContent = editing
      ? tr('journal.modifier') + ' ' + (event.fact ? tr('events.'+event.fact.type) : matchKinds[kind])
      : initial ? tr('events.' + initial)
      : kind === 'note' ? tr('events.add') : kind === 'hunt'
        ? tr('journal.ajouter_une_chasse_passee')
        : tr('journal.ajouter') + ' ' + matchKinds[kind];
    for (const field of form.querySelectorAll('[data-match-for]')) {
      field.hidden = !field.dataset.matchFor.split(' ').includes(kind);
      for (const control of field.querySelectorAll('input, select')) control.disabled = field.hidden;
    }
    view.newEvent = editing ? null : initial ?? kind;
    $('matchAt').value = matchTime(matchEditor.at);
    $('matchEnd').value = matchEditor.end === null ? '' : matchTime(matchEditor.end);
    $('matchEnd').disabled = $('matchEnd').disabled || (!!event && event.id === match.active);
    $('matchTrigger').value = matchEditor.trigger;
    $('matchSanity').value = matchEditor.sanity ?? '';
    $('matchSanity').required = kind === 'sanity';
    $('matchSanity').readOnly = false;
    if (kind === 'hunt') editHunt(matchEditor);
    $('matchSanityLabel').textContent =
      kind === 'hunt' ? tr('journal.sanite_moyenne_juste_avant') : tr('journal.sante_mentale');
    if (kind === 'sanity') {
      const player = $('matchPlayer');
      const wasTeamReading = editing && event.player === undefined;
      const lastPlayer = Number(player.value) || 1;
      player.value = wasTeamReading ? 'team' : String(event?.player || context.session.author || lastPlayer);
    }
    $('matchSighting').value = matchEditor.sighting;
    $('matchIncense').checked = matchEditor.confirmed;
    matchFormError('');
    matchSightingHelp();
    const firstField = {
      note: editing || initial ? 'matchAt' : 'eventType',
      sanity: 'matchSanity',
      hunt: 'matchAt',
      sighting: 'matchSighting',
      incense: 'matchIncense',
    };
    $(firstField[kind]).focus({ preventScroll: true });
    form.scrollIntoView({ block: 'nearest' });
  }
  function matchClose(returnFocus = true) {
    $('matchForm').hidden = true;
    view.newEvent = null;
    view.eventConflict = null;
    view.entry = null;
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
      : tr('journal.une_ombre_ou_une_silhouette_seule');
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

  function toggleClock() {
    if (match.since === null) {
      match.since = Date.now();
    } else {
      match.elapsed += Math.max(0, Date.now() - match.since);
      match.since = null;
    }
    matchSave();
    matchPaintClock();
    paintEntities(matchSeconds(),true);
  }
  $('matchHunt').onclick = () => {
    const active = matchActiveHunt();
    if (active) {
      match.active = null;
      matchPut({ ...active, end: Math.max(active.at, matchSeconds()) });
      matchAnnounce(tr('journal.fin_enregistree_complete_les_observations'));
    } else {
      if (isFriendly()) return;
      const event = matchNewEvent('hunt');
      if (match.since === null) match.since = Date.now();
      match.active = event.id;
      matchPut(event);
      matchAnnounce(tr('journal.debut_de_chasse_enregistre'));
    }
    if (val('matchCategory') && val('matchCategory') !== 'hunt') $('matchCategory').value = '';
    $('matchAuthor').value = '';
    if (active) {
      expandTracker();
      const ended = match.events.find((e) => e.id === active.id);
      if (matchEditor?.id === active.id) {
        matchEditor = structuredClone(ended);
        $('matchEnd').disabled = false;
        $('matchEnd').value = matchTime(ended.end);
      } else if (!matchEditor) matchEdit('hunt', ended, $('matchHunt'));
    }
    draw();
  };
  $('matchSighting').onchange = matchSightingHelp;
  $('matchAuthor').onchange = $('matchCategory').onchange = () => matchPaintJournal();
  $('matchCancel').onclick = () => matchClose();
  $('matchDiagnostic').onclick = matchOpen;
  $('matchSeeResult').onclick = () => moveFocus('result');
  function selectEvent(kind, button) {
    if (view.newEvent === kind) matchClose();
    else if (types.includes(kind) && kind !== 'note') matchEdit('note', null, button, kind);
    else matchEdit(kind, null, button);
  }
  $('matchForm').onsubmit = (event) => {
    event.preventDefault();
    if (!matchEditor) return;
    const kind = matchEditor.kind;
    const at = matchParseTime(val('matchAt'));
    if (at === null) return matchFormError(tr('journal.saisis_un_temps_comme_04_25'), $('matchAt'));
    if (match.active !== null && matchEditor.id === match.active && at > matchSeconds()) {
      return matchFormError(tr('journal.choisis_un_debut_anterieur_au_temps'), $('matchAt'));
    }
    const endText = val('matchEnd').trim();
    const end = kind === 'hunt' && !$('matchEnd').disabled && endText ? matchParseTime(endText) : null;
    if (kind === 'hunt' && !$('matchEnd').disabled && endText && (end === null || end < at)) {
      return matchFormError(tr('journal.saisis_une_fin_de_chasse_au'), $('matchEnd'));
    }
    const value = val('matchSanity');
    const sanity = kind === 'sanity' || (kind === 'hunt' && value !== '') ? Number(value) : null;
    const old = match.events.find((e) => e.id === matchEditor.id);
    if (matchEditor.id && !old) return matchFormError(tr('journal.cet_evenement_a_ete_retire_de'));
    let record = {
      ...(old ? matchEditor : matchNewEvent(kind)),
      at,
      end,
      sanity,
      trigger: kind === 'hunt' ? val('matchTrigger') : 'unknown',
      sighting: kind === 'sighting' ? val('matchSighting') : '',
      confirmed: kind === 'incense' && $('matchIncense').checked,
    };
    if (kind === 'sanity') {
      const player = Number(val('matchPlayer'));
      if (player) record.player = player;
      else delete record.player;
    }
    if (kind === 'hunt') {
      if (val('pace') === 'exact' && !/^\d*[.,]?\d+$/.test(val('speed').trim()))
        return matchFormError(tr('journal.saisis_une_vitesse_en_m_s'), $('speed'));
      record.observation = observation();
      if (!view.monitor) {
        const previous = matchEditor.observation;
        record.sanity = matchEditor.sanity;
        record.observation.during = previous?.during ?? null;
        record.observation.target = previous?.target ?? null;
        record.observation.players = previous?.players ?? [];
      }
      record.enabled = $('huntEnabled').checked && !!(
        record.observation.pace || record.observation.los || record.trigger === 'natural'
      );
      if (!matchValidEvent(record))
        return matchFormError(tr('controller.saisis_une_vitesse_positive_de_8'), $('speed'));
    }
    const author = Number(val('eventAuthor')) || undefined;
    record.note = val('eventNote').trim();
    if (author) record.author = author;
    else delete record.author;
    if (kind === 'note') {
      const fields = new FormData(event.currentTarget);
      try {
        record = journalRecord(record, {
          form: fields, rooms: view.rooms, type: fields.get('eventType'), value: fields.get('eventValue'),
          occurrence: fields.get('occurrence'), author, note: record.note,
        });
      } catch {
        return matchFormError(tr('events.invalid'));
      }
    }
    if (!matchValidEvent(record) || record.note.length > 240) return matchFormError(tr('events.invalid'));
    if (old && !protocol.peerEqual(old,matchEditor)) {
      const merged = protocol.combineEvent(old,matchEditor,record);
      if (merged && matchValidEvent(merged)) record = merged;
      else if (event.submitter?.id !== 'matchOverride' ||
          !protocol.peerEqual(view.eventConflict?.shared,old) ||
          !protocol.peerEqual(view.eventConflict?.mine,record)) {
        view.eventConflict = {shared:structuredClone(old),mine:record};
        return matchFormError(tr('events.stale'));
      }
    }
    matchPut(record);
    if (!journalEntries({[record.id]: record}, val('matchCategory'), '').length) $('matchCategory').value = '';
    if (val('matchAuthor') !== String(author ?? 0)) $('matchAuthor').value = '';
    matchClose();
    draw();
    flushSync();
    const savedRow = $('matchTimeline').querySelector('[data-id="' + record.id + '"]');
    if (savedRow) $('matchTimeline').scrollTop = savedRow.offsetTop;
    matchAnnounce(
      (old ? tr('journal.mis_a_jour') : tr('journal.ajoute')) +
        ' · ' +
        (record.fact ? tr('events.'+record.fact.type) : matchKinds[kind]) +
        (' ' + tr('Tracker.a') + ' ') +
        matchTime(at),
    );
  };
  $('matchTimeline').onclick = (event) => {
    const button = event.target.closest('[data-match-action]');
    if (!button) return;
    const row = button.closest('[data-id]');
    const entry = match.events.find((e) => e.id === +row.dataset.id);
    if (!entry) return;
    const action = button.dataset.matchAction;
    if (action === 'scene') {
      const scenes = match.events.filter(e => e.fact?.type === 'scene' && e.at === entry.at);
      if (scenes.length > 1) {
        $('matchCategory').value = 'scene';
        $('matchAuthor').value = '';
        matchPaintJournal();
        return matchAnnounce(tr('space.ambiguous'));
      }
      return matchEdit('note', scenes[0], button, 'scene', entry.at);
    }
    if (action === 'edit') return matchEdit(entry.kind, entry, button);
    let focus = button;
    if (action === 'delete') {
      if (!confirm(tr('journal.supprimer_cet_evenement_du_journal_a') + ' ' + matchTime(entry.at) + ' ?'))
        return;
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
        ? tr('journal.evenement_supprime')
        : entry.enabled
          ? tr('journal.filtre_du_journal_active')
          : tr('journal.filtre_du_journal_retire'),
    );
  };
  matchLoad();
  const clockTimer = setInterval(() => {
    if (match.since === null) return;
    const seconds = matchSeconds();
    matchTimeElement($('matchClock'), seconds);
    paintEntities(seconds);
    if (nextRetarget !== null && nextRetarget <= seconds)
      paintPlayers(seconds);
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
    matchOpen, matchSeconds,
    savePlayers,
    selectEvent,
    toggleClock,
    matchSave,
    matchPaint,
    matchClose,
    matchReset,
    clockTimer,
  };
}
