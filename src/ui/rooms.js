import { tr, locale } from '../i18n/index.js';
import { roomKinds } from '../domain/catalog.js';
export function setupRooms(context) {
  const { $, val, seen, norm, skip, trail, resetGuide, setProof, draw, escapeLabel, moveFocus, peerChanged } =
    context;
  const {
    signPool,
    candidates,
    remaining,
    activePicks,
    proofActions,
    favoriteFilter,
    favoriteSubset,
    roomOrder,
    isFriendly,
  } = context.rules;
  let roomBook = [],
    roomSelected = 0,
    roomSerial = 0,
    roomPast = [],
    roomRemoving = 0;

  let favoriteKnown = false,
    favoriteId = 0,
    favoriteChange = 'unknown';
  function favoriteState() {
    return seen.has('move') ? 'natural' : favoriteChange;
  }
  function favoriteRefresh() {
    const moved = seen.has('move'),
      found = favoriteKnown || moved,
      kind = favoriteState(),
      enabled = favoriteFilter();
    const current = roomBook.find((x) => x.id === favoriteId),
      mayMove = !!val('room') && val('room') !== 'Aucune',
      paw = roomTool('Patte de singe');
    $('favFound').checked = found;
    $('favOptions').hidden = !found;
    $('favWhere').hidden = !roomBook.length;
    let options =
      '<option value="0">' +
      tr('rooms.nom_non_precise') +
      '</option>' +
      roomBook.map((x) => '<option value="' + x.id + '">' + escapeLabel(x.name) + '</option>').join('');
    if ($('favRoom').innerHTML !== options) $('favRoom').innerHTML = options;
    $('favRoom').value = String(current?.id || 0);
    $('favNatural').disabled = !mayMove;
    $('favNatural').hidden = !mayMove && !moved;
    $('favPaw').hidden = !paw && kind !== 'paw';
    $('favPaw').disabled = !paw;
    $('favChange').value = kind;
    let note = tr('rooms.tu_peux_confirmer_la_piece_sans');
    let effect = '';
    if (found) {
      let status = current ? current.name : tr('rooms.piece_trouvee');
      note = tr('rooms.la_localisation_seule_ne_permet_pas');
      if (!mayMove)
        note += val('room')
          ? ' ' + tr('rooms.les_changements_spontanes_sont_desactives_dans')
          : ' ' + tr('rooms.renseigne_le_changement_de_piece_preferee');
      if (enabled) {
        status += ' ' + tr('rooms.goryo_ecarte');
        const pool = candidates(+val('limit'), context.states);
        const conflict = pool.some((g) => g.name === 'Goryo') && pool.length === 1;
        effect = conflict ? 'warn' : 'active';
        note = conflict
          ? tr('rooms.conflit_avec_le_goryo_seule_piste')
          : tr('rooms.goryo_ecarte_ne_confirme_ce_changement');
      } else if (moved) {
        effect = 'warn';
        status += ' ' + tr('rooms.filtre_suspendu');
        note = tr('rooms.filtre_suspendu_le_contrat_ne_permet');
      } else if (kind === 'stable') {
        status += ' ' + tr('rooms.stable');
        note = tr('rooms.une_piece_stable_est_compatible_avec');
      } else if (kind === 'paw') {
        status += ' ' + tr('rooms.changement_force');
        note = paw ? tr('rooms.le_v_u_de_sante_mentale') : tr('rooms.la_patte_de_singe_est_indisponible');
        if (!paw) effect = 'warn';
      } else if (kind === 'unsure') {
        status += ' ' + tr('rooms.cause_incertaine');
        note = tr('rooms.aucune_piste_ecartee_verifie_la_nouvelle');
      }
      $('roomLine').textContent = status;
    }
    $('favExplanation').textContent = note;
    $('favExplanation').dataset.effect = effect;
    $('favConfirm').textContent =
      current && current.id === roomSelected
        ? tr('rooms.piece_favorite_actuelle')
        : current
          ? tr('rooms.definir_comme_nouvelle_piece_favorite')
          : tr('RoomDialog.confirmer_comme_piece_favorite');
    $('favConfirm').setAttribute('aria-pressed', String(!!current && current.id === roomSelected));
  }
  function updateFavorite(found, id, kind) {
    favoriteKnown = found;
    favoriteId = found ? id : 0;
    favoriteChange = found && kind !== 'natural' ? kind : 'unknown';
    if (found && kind === 'natural') seen.add('move');
    else seen.delete('move');
    skip.delete('check:move');
    trail.length = 0;
    roomRemoving = 0;
    draw();
  }
  $('favFound').onchange = () =>
    updateFavorite($('favFound').checked, roomBook.length === 1 ? roomBook[0].id : 0, 'unknown');
  $('favChange').onchange = () => updateFavorite(true, favoriteId, val('favChange'));
  function selectFavorite(id) {
    let changed = favoriteId && id && favoriteId !== id;
    let kind = favoriteState();
    if (changed && kind === 'stable') kind = 'unsure';
    updateFavorite(true, id, kind);
  }
  $('favRoom').onchange = () => selectFavorite(+val('favRoom'));
  $('favConfirm').onclick = () => {
    if (currentRoom()) {
      selectFavorite(roomSelected);
      $('roomScroll').scrollTop = 0;
      moveFocus('favChange');
    }
  };
  function resetRooms() {
    favoriteKnown = false;
    favoriteId = 0;
    favoriteChange = 'unknown';
    seen.delete('move');
    roomBook = [];
    roomSelected = roomSerial = roomRemoving = 0;
    roomPast = [];
    $('roomTemp').setCustomValidity('');
    $('roomName').value = $('roomTemp').value = $('roomFeedback').textContent = '';
  }
  function currentRoom() {
    return roomBook.find((x) => x.id === roomSelected);
  }
  function roomTool(name) {
    const amount = val('curse');
    if (amount === '' || +amount === 7) return true;
    return Array.from({ length: +amount }, (_, i) => val('item' + (i + 1))).some(
      (v) => !v || v === 'Aléatoire' || v === name,
    );
  }
  function roomRules() {
    let all = remaining(signPool(favoriteSubset(candidates(+val('limit'), context.states))));
    const orbs = all.filter((g) => g.options.some((o) => o.includes('o')));
    return {
      orb: orbs.length > 0,
      onlyMimic: orbs.length === 1 && orbs[0].name === 'Le Mimic',
      mirror: roomTool('Miroir hanté'),
      ouija: roomTool('Planche Ouija'),
      hunt: !isFriendly(),
      names: activePicks().map((g) => g.name),
    };
  }
  function roomAdvice(result, r) {
    let { ranked, tops, winner: w, conflict } = result;
    let camera = r.orb
      ? context.states.o === 1
        ? tr('rooms.localise_les_orbes_deja_confirmes_avec')
        : r.onlyMimic
          ? tr('rooms.les_orbes_restent_possibles_avec_le')
          : tr('rooms.filme_dans_le_noir_en_vision')
      : '';
    let test =
      camera ||
      (r.mirror ? tr('rooms.si_le_miroir_hante_est_present') : tr('rooms.place_un_capteur_sur_chaque_acces'));
    let answer = [
      tr('RoomDialog.recherche'),
      tr('rooms.ou_commencer'),
      tr('rooms.ajoute_une_zone_active_et_sa') + ' ' + test,
    ];
    if (conflict)
      answer = [
        tr('rooms.a_reverifier'),
        tr('rooms.indices_directs_contradictoires'),
        tr('rooms.verifie_les_angles_de_camera_et'),
      ];
    else if (tops.length > 1)
      answer = [
        tr('rooms.a_departager'),
        tops.map((x) => x.name).join(' ' + tr('investigation.ou') + ' '),
        tr('rooms.reprends_deux_mesures_dans_chaque_piece') + ' ' + test,
      ];
    else if (w?.direct.length)
      answer = [
        tr('rooms.indice_direct'),
        w.name,
        (w.direct.length === 2
          ? tr('rooms.le_miroir_et_les_orbes_concordent')
          : w.direct[0] === 'orb'
            ? tr('rooms.les_orbes_designent_cette_piece')
            : tr('rooms.le_decor_du_miroir_designe_cette')) +
          (' ' + tr('rooms.place_le_materiel_ici_et_surveille')),
      ];
    else if (w)
      answer = [
        w.evidence >= 2 ? tr('rooms.indices_concordants') : tr('rooms.piste_a_tester'),
        w.name,
        (w.stable
          ? tr('rooms.le_froid_suggere_une_presence_durable') + ' '
          : tr('rooms.l_activite_se_concentre_ici') + ' ') +
          (ranked.length === 1 ? tr('rooms.ajoute_une_piece_voisine_pour_comparer') + ' ' : '') +
          test,
      ];
    else if (ranked.length)
      answer = [
        tr('rooms.presence_a_verifier'),
        tr('rooms.aucune_piece_ne_se_detache'),
        ranked.length === 1
          ? tr('rooms.ajoute_une_zone_voisine_compare_les')
          : tr('rooms.une_presence_isolee_ne_suffit_pas') + ' ' + test,
      ];
    if (!tops.length && ranked.length > 1) {
      let next = ranked.slice().sort((a, b) => a.temps.length - b.temps.length)[0];
      if (next.temps.length < 2)
        answer[2] =
          tr('rooms.thermometre') +
          ' ' +
          (next.temps.length
            ? tr('rooms.reprends_une_mesure_dans') + ' '
            : tr('rooms.prends_une_premiere_mesure_dans') + ' ') +
          next.name +
          (' ' + tr('rooms.alterne_les_pieces_et_attends_que') + ' ') +
          test;
      else answer[2] = tr('rooms.les_temperatures_ne_suffisent_pas_a') + ' ' + test;
    }
    if (w && !w.direct.length && w.stable && !w.keys.includes('returns') && !camera && !r.mirror)
      answer[2] =
        tr('rooms.place_un_capteur_a_l_entree') + ' ' + w.name + (' ' + tr('rooms.et_un_autre_dans_la_zone'));
    return { answer, test };
  }
  const roomNumber = (v) => v.toLocaleString(locale()) + ' °C';
  function roomLabel(x) {
    if (x.direct.length)
      return x.direct.map((k) => (k === 'orb' ? tr('rooms.orbes') : tr('rooms.miroir'))).join(' + ');
    let notes = [];
    if (x.stable) notes.push(tr('rooms.froid_persistant'));
    if (x.keys.includes('activity')) notes.push(tr('rooms.activite_repetee'));
    if (x.keys.includes('returns')) notes.push(tr('rooms.retours_reguliers'));
    return (
      notes.join(' · ') ||
      (x.keys.length
        ? tr('rooms.passage_possible')
        : x.temps.length
          ? tr('rooms.a_comparer')
          : tr('rooms.a_explorer'))
    );
  }
  function roomDisplay() {
    peerChanged();
    const r = roomRules(),
      res = roomOrder(roomBook, r),
      { ranked, winner: w, conflict } = res;
    let {
      answer: [quality, name, tip],
      test,
    } = roomAdvice(res, r);
    $('roomLine').textContent = !ranked.length
      ? tr('App.localiser_la_piece')
      : w
        ? w.name + ' · ' + (w.direct.length ? tr('rooms.indice_direct_2') : tr('rooms.a_verifier'))
        : name;
    favoriteRefresh();
    const confirmed = roomBook.find((x) => x.id === favoriteId),
      found = favoriteKnown || seen.has('move');
    if (found && !conflict) {
      if (confirmed && w && w.id !== confirmed.id) {
        quality = tr('rooms.ecart_a_verifier');
        name = confirmed.name + (' ' + tr('investigation.ou') + ' ') + w.name + ' ?';
        tip =
          tr('rooms.tu_as_confirme') +
          ' ' +
          confirmed.name +
          (' ' + tr('rooms.mais_les_observations_suggerent') + ' ') +
          w.name +
          (' ' + tr('rooms.verifie_la_duree_du_deplacement_et'));
      } else if (confirmed || !ranked.length || !w) {
        quality = tr('rooms.piece_trouvee_2');
        name = confirmed?.name || tr('rooms.localisation_confirmee');
        tip = tr('rooms.surveille_les_retours_dans_cette_piece');
      }
    }
    $('roomQuality').textContent = quality;
    $('roomWinner').textContent = name;
    $('roomNext').textContent = tip;
    $('roomIntroLast').textContent = test;
    let selected = ranked.find((x) => x.id === roomSelected);
    $('roomRanks').innerHTML = ranked
      .map(
        (x) =>
          '<button type="button" data-place="' +
          x.id +
          '" aria-pressed="' +
          (x.id === roomSelected) +
          '"><strong>' +
          (favoriteId === x.id ? '<span class="favTag">✓</span>' : '') +
          escapeLabel(x.name) +
          '</strong><span>' +
          (x.temps.length ? roomNumber(x.temps.at(-1)) : '—') +
          '</span><small>' +
          roomLabel(x) +
          (x.paused ? ' ' + tr('rooms.indice_en_pause') : '') +
          '</small></button>',
      )
      .join('');
    $('roomIntro').hidden = !!selected || found;
    $('roomEditor').hidden = !selected;
    let notes = [];
    if (ranked.some((x) => x.paused)) notes.push(tr('rooms.les_indices_incompatibles_avec_les_reglages'));
    if (ranked.some((x) => x.checks.includes('orb')) && !r.orb)
      notes.push(tr('rooms.les_orbes_contredisent_la_selection_actuelle'));
    if (ranked.some((x) => x.keys.includes('hunt')) || seen.has('near'))
      notes.push(tr('rooms.une_chasse_part_generalement_de_la'));
    if ((seen.has('twins') || seen.has('Les Jumeaux')) && r.names.includes('Les Jumeaux'))
      notes.push(tr('rooms.les_jumeaux_peuvent_interagir_a_distance'));
    if (favoriteFilter()) notes.push(tr('rooms.changement_spontane_confirme_compare_les_passages'));
    $('roomContext').textContent = notes.join(' ');
    $('roomContext').hidden = !notes.length;
    let previous = roomPast.at(-1)?.directId;
    if (previous && w?.direct.length && previous !== w.id) {
      let old = roomPast.at(-1).book.find((x) => x.id === previous);
      $('roomNext').textContent =
        tr('rooms.les_indices_directs_sont_passes_de') +
        ' ' +
        old.name +
        (' ' + tr('rooms.a') + ' ') +
        w.name +
        ' ». ' +
        (val('room') === 'Aucune' || (r.names.length === 1 && r.names[0] === 'Goryo')
          ? tr('rooms.un_changement_spontane_est_inattendu_reverifie')
          : tr('rooms.verifie_que_les_anciens_indices_ont'));
    }
    let fixed = val('room') === 'Aucune' || (r.names.length === 1 && r.names[0] === 'Goryo');
    $('roomMobility').textContent =
      (fixed
        ? tr('rooms.aucun_changement_spontane_attendu_verifie_les') + ' '
        : tr('rooms.si_la_premiere_piece_se_rechauffe') + ' ') +
      tr('rooms.un_nouveau_passage_archive_les_notes');
    $('roomPhase').hidden = !ranked.length && !roomPast.length;
    $('roomAgain').disabled = !ranked.some((x) => x.temps.length || x.checks.length);
    $('roomPast').innerHTML =
      roomPast
        .map(
          (a, i) =>
            '<details><summary>' +
            tr('rooms.passage') +
            ' ' +
            (i + 1) +
            ' · ' +
            escapeLabel(a.title) +
            '</summary>' +
            a.rooms
              .map(
                (x) => '<p><strong>' + escapeLabel(x.name) + '</strong> · ' + escapeLabel(x.summary) + '</p>',
              )
              .join('') +
            '</details>',
        )
        .reverse()
        .join('') +
      (roomPast.length &&
      !ranked.some((x) => x.temps.length || x.checks.length) &&
      roomPast.at(-1).book.length === roomBook.length &&
      roomBook.every((x, i) => x.id === roomPast.at(-1).book[i].id)
        ? '<button id="roomUndoPass" type="button">' +
          tr('rooms.restaurer_le_passage_precedent') +
          '</button>'
        : '');
    if (!selected) return;
    let x = selected;
    $('roomEditing').textContent = x.name;
    $('roomDelete').textContent =
      roomRemoving === x.id ? tr('rooms.confirmer_le_retrait') : tr('RoomDialog.retirer');
    for (let [k] of roomKinds) {
      let input = $('rs_' + k);
      input.checked = x.checks.includes(k);
      input.parentElement.hidden = r[k] === false && !input.checked;
      input.parentElement.classList.toggle('roomPaused', r[k] === false);
    }
    $('roomProof').hidden =
      conflict ||
      !x.direct.includes('orb') ||
      context.states.o === 1 ||
      !proofActions(+val('limit'), 'o').yes;
    $('roomTemps').innerHTML = x.temps
      .map(
        (v, i) =>
          '<button data-reading="' +
          i +
          '" type="button" aria-label="' +
          tr('removeTemp') +
          ' ' +
          (i + 1) +
          (' ' + tr('rooms.de') + ' ') +
          roomNumber(v) +
          '">' +
          roomNumber(v) +
          (' ' + '×' + '</button>'),
      )
      .join('');
    $('thermoTip').textContent =
      (val('breaker') === 'Cassé'
        ? tr('rooms.disjoncteur_casse') + ' '
        : val('power') === 'off' || (!val('power') && val('breaker') === 'Éteint')
          ? tr('rooms.si_possible_retablis_le_courant_et') + ' '
          : '') +
      tr('rooms.compare_les_memes_zones_dans_des') +
      (x.temps.length ? ' ' + tr('rooms.touche_une_mesure_pour_la_retirer') : '');
  }

  function translateSignals() {
    $('roomSignals').innerHTML = roomKinds
      .map(
        ([k, label, help], i) =>
          (i === 0
            ? '<h4>' + tr('rooms.localisation_directe') + '</h4>'
            : i === 2
              ? '<h4>' + tr('rooms.indices_a_recouper') + '</h4>'
              : i === 5
                ? '<h4>' + tr('rooms.presence_uniquement') + '</h4>'
                : '') +
          '<label><input id="rs_' +
          k +
          '" type="checkbox" value="' +
          k +
          '"><span>' +
          tr(label) +
          '<small>' +
          tr(help) +
          '</small></span></label>',
      )
      .join('');
  }
  translateSignals();
  function roomFocus(id) {
    roomSelected = id;
    roomRemoving = 0;
    $('roomTemp').value = '';
    $('roomTemp').setCustomValidity('');
    $('roomFeedback').textContent = '';
    roomDisplay();
    if (id) moveFocus('roomEditing');
    else moveFocus('roomName');
  }
  $('findRoom').onclick = () => {
    roomRemoving = 0;
    roomDisplay();
    $('roomsDialog').showModal();
    $('roomScroll').scrollTop = 0;
    $(roomBook.length ? 'roomsClose' : 'roomName').focus({ preventScroll: true });
  };
  $('roomReview').onclick = () => {
    $('roomScroll').scrollTop = 0;
    $('roomReport').focus({ preventScroll: true });
  };
  $('roomsClose').onclick = () => $('roomsDialog').close();
  $('roomForm').onsubmit = (e) => {
    e.preventDefault();
    let name = val('roomName').trim().replace(/\s+/g, ' ');
    if (!name) {
      $('roomFeedback').textContent = tr('rooms.indique_un_nom_de_piece');
      return;
    }
    let old = roomBook.find((x) => norm(x.name) === norm(name));
    if (!old) {
      old = { id: ++roomSerial, name, checks: [], temps: [] };
      roomBook.push(old);
    }
    $('roomName').value = '';
    roomFocus(old.id);
  };
  $('roomRanks').onclick = (e) => {
    let b = e.target.closest('[data-place]');
    if (b) roomFocus(+b.dataset.place);
  };
  $('roomDelete').onclick = () => {
    if (!roomSelected) return;
    if (roomRemoving !== roomSelected) {
      roomRemoving = roomSelected;
      roomDisplay();
      return;
    }
    if (roomSelected === favoriteId) favoriteId = 0;
    roomBook = roomBook.filter((x) => x.id !== roomSelected);
    roomFocus(roomBook[0]?.id || 0);
  };
  $('roomSignals').onchange = (e) => {
    let x = currentRoom(),
      k = e.target.value;
    if (!x || !roomKinds.some((a) => a[0] === k)) return;
    x.checks = x.checks.filter((t) => t !== k);
    if (e.target.checked && roomRules()[k] !== false) x.checks.push(k);
    roomRemoving = 0;
    roomDisplay();
  };
  $('roomProof').onclick = () => {
    let res = roomOrder(roomBook, roomRules());
    if (
      !res.conflict &&
      res.winner?.id === roomSelected &&
      res.winner.direct.includes('orb') &&
      context.states.o !== 1 &&
      setProof('o', 1)
    ) {
      resetGuide();
      draw();
      $('roomFeedback').textContent = tr('rooms.orbes_confirmes_dans_les_preuves_pour');
    }
  };
  $('roomTemp').oninput = () => $('roomTemp').setCustomValidity('');
  $('roomTempForm').onsubmit = (e) => {
    e.preventDefault();
    let x = currentRoom(),
      s = val('roomTemp').trim().replace(',', '.').replace('−', '-'),
      v = Number(s);
    if (!x) return;
    if (!/^[+-]?\d{1,2}(?:\.\d{1,2})?$/.test(s)) {
      $('roomTemp').setCustomValidity(tr('rooms.indique_une_temperature_en_c_par'));
      $('roomTemp').reportValidity();
      return;
    }
    x.temps.push(v);
    $('roomTemp').value = '';
    roomRemoving = 0;
    roomDisplay();
  };
  $('roomTemps').onclick = (e) => {
    let b = e.target.closest('[data-reading]');
    if (b && currentRoom()) {
      currentRoom().temps.splice(+b.dataset.reading, 1);
      roomDisplay();
    }
  };
  $('roomAgain').onclick = () => {
    let result = roomOrder(roomBook, roomRules());
    if (!roomBook.some((x) => x.checks.length || x.temps.length)) return;
    roomPast.push({
      directId: result.winner?.direct.length ? result.winner.id : 0,
      title: roomAdvice(result, roomRules()).answer[1],
      rooms: result.ranked.map((x) => ({
        name: x.name,
        summary:
          [...x.checks.map((k) => tr(roomKinds.find((t) => t[0] === k)[1])), ...x.temps.map(roomNumber)].join(
            ' · ',
          ) || tr('rooms.aucune_observation'),
      })),
      book: roomBook,
      selected: roomSelected,
    });
    roomBook = roomBook.map((x) => ({ id: x.id, name: x.name, checks: [], temps: [] }));
    roomFocus(roomSelected);
    $('roomScroll').scrollTop = 0;
  };
  $('roomPast').onclick = (e) => {
    if (
      e.target.id !== 'roomUndoPass' ||
      !roomPast.length ||
      roomBook.some((x) => x.temps.length || x.checks.length)
    )
      return;
    let a = roomPast.pop();
    roomBook = a.book;
    roomFocus(a.selected);
    $('roomScroll').scrollTop = 0;
  };

  return {
    get roomBook() {
      return roomBook;
    },
    set roomBook(value) {
      roomBook = value;
    },
    get roomSelected() {
      return roomSelected;
    },
    set roomSelected(value) {
      roomSelected = value;
    },
    get roomSerial() {
      return roomSerial;
    },
    set roomSerial(value) {
      roomSerial = value;
    },
    get roomPast() {
      return roomPast;
    },
    set roomPast(value) {
      roomPast = value;
    },
    get favoriteKnown() {
      return favoriteKnown;
    },
    set favoriteKnown(value) {
      favoriteKnown = value;
    },
    get favoriteId() {
      return favoriteId;
    },
    set favoriteId(value) {
      favoriteId = value;
    },
    get favoriteChange() {
      return favoriteChange;
    },
    set favoriteChange(value) {
      favoriteChange = value;
    },
    translateSignals,
    resetRooms,
    roomDisplay,
  };
}
