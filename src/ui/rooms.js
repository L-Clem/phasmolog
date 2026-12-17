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
      '<option value="0">Nom non précisé</option>' +
      roomBook.map((x) => '<option value="' + x.id + '">' + escapeLabel(x.name) + '</option>').join('');
    if ($('favRoom').innerHTML !== options) $('favRoom').innerHTML = options;
    $('favRoom').value = String(current?.id || 0);
    $('favNatural').disabled = !mayMove;
    $('favNatural').hidden = !mayMove && !moved;
    $('favPaw').hidden = !paw && kind !== 'paw';
    $('favPaw').disabled = !paw;
    $('favChange').value = kind;
    let note =
      'Tu peux confirmer la pièce sans saisir son nom. Seul un changement spontané confirmé écarte le Goryo.';
    let effect = '';
    if (found) {
      let status = current ? current.name : 'Pièce trouvée';
      note = 'La localisation seule ne permet pas d’écarter une entité.';
      if (!mayMove)
        note += val('room')
          ? ' Les changements spontanés sont désactivés dans ce contrat.'
          : ' Renseigne le changement de pièce préférée dans les réglages de l’entité.';
      if (enabled) {
        status += ' · Goryo écarté';
        const pool = candidates(+val('limit'), context.states);
        const conflict = pool.some((g) => g.name === 'Goryo') && pool.length === 1;
        effect = conflict ? 'warn' : 'active';
        note = conflict
          ? 'Conflit avec le Goryo, seule piste avant ce filtre. Vérifie les preuves, le contrat et la cause du changement.'
          : 'Goryo écarté. Ne confirme ce changement que si la nouvelle pièce est durablement établie, sans vœu de santé mentale de la Patte de singe.';
      } else if (moved) {
        effect = 'warn';
        status += ' · Filtre suspendu';
        note =
          'Filtre suspendu. Le contrat ne permet pas de confirmer un changement spontané. Vérifie les réglages ou corrige la cause.';
      } else if (kind === 'stable') {
        status += ' · Stable';
        note = 'Une pièce stable est compatible avec toutes les entités. Aucune piste écartée.';
      } else if (kind === 'paw') {
        status += ' · Changement forcé';
        note = paw
          ? 'Le vœu de santé mentale peut déplacer même le Goryo. Aucune piste écartée.'
          : 'La Patte de singe est indisponible dans ce contrat. Vérifie tes réglages. Aucune piste écartée.';
        if (!paw) effect = 'warn';
      } else if (kind === 'unsure') {
        status += ' · Cause incertaine';
        note =
          'Aucune piste écartée. Vérifie la nouvelle pièce et écarte un simple déplacement ou un vœu de la Patte de singe.';
      }
      $('roomLine').textContent = status;
    }
    $('favExplanation').textContent = note;
    $('favExplanation').dataset.effect = effect;
    $('favConfirm').textContent =
      current && current.id === roomSelected
        ? '✓ Pièce favorite actuelle'
        : current
          ? 'Définir comme nouvelle pièce favorite'
          : 'Confirmer comme pièce favorite';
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
        ? 'Localise les orbes déjà confirmés avec la caméra, lumière éteinte.'
        : r.onlyMimic
          ? 'Les orbes restent possibles avec le Mimic. Observe la pièce en vision nocturne.'
          : 'Filme dans le noir en vision nocturne depuis deux angles. Cherche des orbes qui restent dans la même pièce.'
      : '';
    let test =
      camera ||
      (r.mirror
        ? 'Si le miroir hanté est présent, compare le décor aperçu avec la pièce.'
        : 'Place un capteur sur chaque accès et surveille les retours hors chasse.');
    let answer = ['RECHERCHE', 'Où commencer ?', 'Ajoute une zone active et sa voisine. ' + test];
    if (conflict)
      answer = [
        'À REVÉRIFIER',
        'Indices directs contradictoires',
        'Vérifie les angles de caméra et sépare les observations anciennes des nouvelles avec « Nouveau passage ».',
      ];
    else if (tops.length > 1)
      answer = [
        'À DÉPARTAGER',
        tops.map((x) => x.name).join(' ou '),
        'Reprends deux mesures dans chaque pièce dans les mêmes conditions. ' + test,
      ];
    else if (w?.direct.length)
      answer = [
        'INDICE DIRECT',
        w.name,
        (w.direct.length === 2
          ? 'Le miroir et les orbes concordent.'
          : w.direct[0] === 'orb'
            ? 'Les orbes désignent cette pièce.'
            : 'Le décor du miroir désigne cette pièce.') +
          ' Place le matériel ici et surveille les éventuels déplacements.',
      ];
    else if (w)
      answer = [
        w.evidence >= 2 ? 'INDICES CONCORDANTS' : 'PISTE À TESTER',
        w.name,
        (w.stable ? 'Le froid suggère une présence durable. ' : 'L’activité se concentre ici. ') +
          (ranked.length === 1 ? 'Ajoute une pièce voisine pour comparer. ' : '') +
          test,
      ];
    else if (ranked.length)
      answer = [
        'PRÉSENCE À VÉRIFIER',
        'Aucune pièce ne se détache',
        ranked.length === 1
          ? 'Ajoute une zone voisine. Compare les températures des deux pièces sur deux passages.'
          : 'Une présence isolée ne suffit pas. Reprends deux mesures dans chaque pièce. ' + test,
      ];
    if (!tops.length && ranked.length > 1) {
      let next = ranked.slice().sort((a, b) => a.temps.length - b.temps.length)[0];
      if (next.temps.length < 2)
        answer[2] =
          'Thermomètre · ' +
          (next.temps.length ? 'Reprends une mesure dans « ' : 'Prends une première mesure dans « ') +
          next.name +
          ' ». Alterne les pièces et attends que la lecture se stabilise. ' +
          test;
      else answer[2] = 'Les températures ne suffisent pas à départager ces pièces. ' + test;
    }
    if (w && !w.direct.length && w.stable && !w.keys.includes('returns') && !camera && !r.mirror)
      answer[2] =
        'Place un capteur à l’entrée de « ' +
        w.name +
        ' » et un autre dans la zone voisine. Vérifie les retours répétés hors chasse sans passage de joueur.';
    return { answer, test };
  }
  const roomNumber = (v) => v.toLocaleString('fr-FR') + ' °C';
  function roomLabel(x) {
    if (x.direct.length) return x.direct.map((k) => (k === 'orb' ? 'Orbes' : 'Miroir')).join(' + ');
    let notes = [];
    if (x.stable) notes.push('Froid persistant');
    if (x.keys.includes('activity')) notes.push('Activité répétée');
    if (x.keys.includes('returns')) notes.push('Retours réguliers');
    return (
      notes.join(' · ') || (x.keys.length ? 'Passage possible' : x.temps.length ? 'À comparer' : 'À explorer')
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
      ? 'Localiser la pièce'
      : w
        ? w.name + ' · ' + (w.direct.length ? 'Indice direct' : 'À vérifier')
        : name;
    favoriteRefresh();
    const confirmed = roomBook.find((x) => x.id === favoriteId),
      found = favoriteKnown || seen.has('move');
    if (found && !conflict) {
      if (confirmed && w && w.id !== confirmed.id) {
        quality = 'ÉCART À VÉRIFIER';
        name = confirmed.name + ' ou ' + w.name + ' ?';
        tip =
          'Tu as confirmé « ' +
          confirmed.name +
          ' », mais les observations suggèrent « ' +
          w.name +
          ' ». Vérifie la durée du déplacement et les limites des pièces avant de signaler un changement.';
      } else if (confirmed || !ranked.length || !w) {
        quality = 'PIÈCE TROUVÉE';
        name = confirmed?.name || 'Localisation confirmée';
        tip =
          'Surveille les retours dans cette pièce. Un événement isolé ailleurs ne confirme pas un changement.';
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
          (x.paused ? ' · Indice en pause' : '') +
          '</small></button>',
      )
      .join('');
    $('roomIntro').hidden = !!selected || found;
    $('roomEditor').hidden = !selected;
    let notes = [];
    if (ranked.some((x) => x.paused))
      notes.push(
        'Les indices incompatibles avec les réglages ou les preuves sont en pause. Décoche-les pour les retirer.',
      );
    if (ranked.some((x) => x.checks.includes('orb')) && !r.orb)
      notes.push('Les orbes contredisent la sélection actuelle. Vérifie les preuves et le quota.');
    if (ranked.some((x) => x.keys.includes('hunt')) || seen.has('near'))
      notes.push(
        'Une chasse part généralement de la position de l’entité, y compris après un déplacement vers un joueur.',
      );
    if ((seen.has('twins') || seen.has('Les Jumeaux')) && r.names.includes('Les Jumeaux'))
      notes.push(
        'Les Jumeaux peuvent interagir à distance. Compare les températures avant de déplacer le matériel.',
      );
    if (favoriteFilter())
      notes.push(
        'Changement spontané confirmé. Compare les passages successifs pour localiser la nouvelle pièce.',
      );
    $('roomContext').textContent = notes.join(' ');
    $('roomContext').hidden = !notes.length;
    let previous = roomPast.at(-1)?.directId;
    if (previous && w?.direct.length && previous !== w.id) {
      let old = roomPast.at(-1).book.find((x) => x.id === previous);
      $('roomNext').textContent =
        'Les indices directs sont passés de « ' +
        old.name +
        ' » à « ' +
        w.name +
        ' ». ' +
        (val('room') === 'Aucune' || (r.names.length === 1 && r.names[0] === 'Goryo')
          ? 'Un changement spontané est inattendu. Revérifie les deux zones et les objets maudits.'
          : 'Vérifie que les anciens indices ont disparu avant de déplacer le matériel.');
    }
    let fixed = val('room') === 'Aucune' || (r.names.length === 1 && r.names[0] === 'Goryo');
    $('roomMobility').textContent =
      (fixed
        ? 'Aucun changement spontané attendu. Vérifie les excursions et les effets d’objets maudits. '
        : 'Si la première pièce se réchauffe et qu’une autre refroidit durablement, vérifie les orbes ou le miroir. ') +
      'Un nouveau passage archive les notes et garde les noms des pièces sans modifier les preuves.';
    $('roomPhase').hidden = !ranked.length && !roomPast.length;
    $('roomAgain').disabled = !ranked.some((x) => x.temps.length || x.checks.length);
    $('roomPast').innerHTML =
      roomPast
        .map(
          (a, i) =>
            '<details><summary>Passage ' +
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
        ? '<button id="roomUndoPass" type="button">Restaurer le passage précédent</button>'
        : '');
    if (!selected) return;
    let x = selected;
    $('roomEditing').textContent = x.name;
    $('roomDelete').textContent = roomRemoving === x.id ? 'Confirmer le retrait' : 'Retirer';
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
          '" type="button" aria-label="Retirer la mesure ' +
          (i + 1) +
          ' de ' +
          roomNumber(v) +
          '">' +
          roomNumber(v) +
          ' ×</button>',
      )
      .join('');
    $('thermoTip').textContent =
      (val('breaker') === 'Cassé'
        ? 'Disjoncteur cassé. '
        : val('power') === 'off' || (!val('power') && val('breaker') === 'Éteint')
          ? 'Si possible, rétablis le courant et laisse les pièces se réchauffer. '
          : '') +
      'Compare les mêmes zones dans des conditions similaires. Deux relevés au moins 2 °C sous les autres pièces mesurées suggèrent un froid persistant. Ce repère du carnet ne confirme pas la pièce.' +
      (x.temps.length ? ' Touche une mesure pour la retirer.' : '');
  }

  $('roomSignals').innerHTML = roomKinds
    .map(
      ([k, label, help], i) =>
        (i === 0
          ? '<h4>Localisation directe</h4>'
          : i === 2
            ? '<h4>Indices à recouper</h4>'
            : i === 5
              ? '<h4>Présence uniquement</h4>'
              : '') +
        '<label><input id="rs_' +
        k +
        '" type="checkbox" value="' +
        k +
        '"><span>' +
        label +
        '<small>' +
        help +
        '</small></span></label>',
    )
    .join('');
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
      $('roomFeedback').textContent = 'Indique un nom de pièce.';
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
      $('roomFeedback').textContent =
        'Orbes confirmés dans les preuves. Pour annuler, utilise l’onglet Preuves.';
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
      $('roomTemp').setCustomValidity('Indique une température en °C, par exemple 4,5 ou -2.');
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
          [...x.checks.map((k) => roomKinds.find((t) => t[0] === k)[1]), ...x.temps.map(roomNumber)].join(
            ' · ',
          ) || 'Aucune observation',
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
    resetRooms,
    roomDisplay,
  };
}
