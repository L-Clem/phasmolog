import { checks } from '../src/domain/catalog.ts';
import { createHistory } from '../src/domain/rules/review.ts';
import { playerView, playerDraft, playerFacts, playerEntries } from '../src/ui/players.ts';
import { journalRecord, journalEntries, types, categoryOf } from '../src/ui/events.ts';
import { sites } from '../src/domain/maps.ts';
import { mapFact, sceneFact } from '../src/ui/spatial.ts';
import { entityFrame } from '../src/ui/entity-states.ts';
import { createInvestigationView } from '../src/ui/investigation.ts';
const { test } = Deno;
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { createEngine, newRound, factEvent } from '../src/domain/rules/engine.ts';

const names = engine => engine.read('candidates').map(g => g.name).sort();

test('audit coop, crucifix et ouverture saisis par des pairs distincts puis corrigés', () => {
  const s = newRound();
  s.journal[1] = event(1, 32, 'hunt');
  const host = createEngine(s), guest = createEngine(s);
  host.recordFact(2, 0, { type: 'door' }, 1);
  guest.recordFact(3, 10, { type: 'protection', item: 'crucifix' }, 2);
  const a = host.diff(s), b = guest.diff(s);
  assert.equal(host.merge(JSON.parse(JSON.stringify(b))).conflict, false);
  assert.equal(guest.merge(JSON.parse(JSON.stringify(a))).conflict, false);
  compareNodes(host, guest, 'convergence des profils');
  assert.deepEqual(names(host), ['Démon']);
  const before = guest.snapshot();
  const after = guest.snapshot();
  delete after.journal[2];
  guest.replace(after);
  host.merge(guest.diff(before));
  assert.deepEqual(names(host), ['Démon', 'Le Mimic']);
  compareNodes(host, createEngine(after), 'suppression de l’ouverture');
});

test('rejeu de faits rétroactifs, convergence WebSocket, annulation et changement de manche', () => {
  const start = newRound();
  start.journal[1] = { ...event(1, 80, 'hunt'), end: 100, sanity: 55 };
  const entries = [
    factEvent(30, 80, { type: 'scene', players: [{ player: 1, moving: true, distance: 3 }], complete: true }, 2),
    factEvent(10, 0, { type: 'door' }, 1),
    factEvent(20, 70, { type: 'age', level: 8 }, 3),
  ];
  const edits = entries.map(entry => {
    const guest = createEngine(start);
    guest.recordFact(entry.id, entry.at, entry.fact, entry.author);
    return JSON.parse(JSON.stringify(guest.diff(start)));
  });
  const expected = structuredClone(start);
  for (const entry of entries) expected.journal[entry.id] = entry;
  const reference = createEngine(expected);
  assert.equal(reference.read('ghost.Thayé').possible, false);
  assert.equal(reference.read('ghost.Obambo').possible, true);
  for (const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]) {
    const host = createEngine(start);
    for (const i of order) {
      assert.equal(host.merge(edits[i]).conflict, false);
      assert.deepEqual(host.merge(edits[i]).evaluated, []);
      compareNodes(host, createEngine(host.snapshot()), 'ajout ' + i);
    }
    compareNodes(host, reference, 'ordre ' + order);
    const correction = host.snapshot();
    correction.journal[10].at = 40;
    host.replace(correction);
    assert.equal(host.read('ghost.Obambo').possible, false);
    assert.equal(host.merge(edits[1]).conflict, true);
    compareNodes(host, createEngine(correction), 'correction conservée');
    const undo = createEngine(start).diff(correction);
    assert.equal(host.merge(undo).conflict, false);
    compareNodes(host, createEngine(start), 'annulation');
    host.replace(newRound(), 1);
    assert.equal(host.merge(edits[2], 0).conflict, true);
    compareNodes(host, createEngine(newRound(), 1), 'nouvelle manche');
  }
});
const event = (id, at, kind) => ({
  id, at, kind, end: null, enabled: kind === 'hunt', trigger: 'natural',
  confirmed: kind === 'incense', note: '', sanity: null, sighting: '',
});

function compareNodes(actual, expected, step) {
  const ids = engine => engine.describe().map(n => n.id).sort();
  assert.deepEqual(ids(actual), ids(expected), step);
  for (const id of ids(expected)) {
    assert.deepEqual(actual.read(id), expected.read(id), step + ' / ' + id);
  }
}

test('la perte de deux prérequis indépendants suspend une observation jusqu’au rétablissement des deux', () => {
  const s = newRound();
  const e = createEngine(s);
  s.observations.drain = true;
  for (const [monitor, breaker, active] of [
    ['Oui', 'Allumé', true], ['Non', 'Allumé', false], ['Non', 'Cassé', false],
    ['Oui', 'Cassé', false], ['Oui', 'Éteint', true],
  ]) {
    Object.assign(s.options, { monitor, breaker });
    e.replace(s);
    const step = monitor + ' / ' + breaker;
    assert.equal(e.read('observation.drain.checked'), true, step);
    assert.equal(e.read('observation.drain.enabled'), true, step);
    assert.equal(e.read('observation.drain.active'), active, step);
    assert.equal(e.read('observation.drain.visible').value, active, step);
    if (active) assert.deepEqual(names(e), ['Djinn', 'Le Mimic'], step);
    else assert.equal(names(e).length, 30, step);
  }
});

test('la combinaison de signatures, du sexe et des orbes respecte les limites du Mimic', () => {
  const s = newRound();
  const e = createEngine(s);
  s.observations = { Banshee: true, shape: true };
  e.replace(s);
  assert.deepEqual(names(e), ['Le Mimic']);
  for (const invalidate of [
    state => { state.options.sex = 'm'; },
    state => { state.proof.o = -1; },
    state => { state.observations.Goryo = true; },
  ]) {
    const changed = structuredClone(s);
    invalidate(changed);
    e.replace(changed);
    assert.deepEqual(names(e), []);
    assert.equal(e.read('diagnosis').incompatibleSigns, true);
    e.replace(s);
    assert.deepEqual(names(e), ['Le Mimic']);
  }
});

test('le classement cumule les indices secondaires à 35 % avec un plafond de quatre points', () => {
  const s = newRound();
  const e = createEngine(s);
  for (const [id, score] of [['roam', 3], ['stalk', 7.05], ['focus', 12.15], ['sing', 13]] as const) {
    s.observations[id] = true;
    e.replace(s);
    assert.equal(names(e).length, 30);
    const [leader] = e.read('ranking');
    assert.equal(leader.name, 'Banshee');
    assert.ok(Math.abs(leader.score - score) < 1e-12, id + ' / score obtenu ' + leader.score);
  }
});

test('les mises à jour successives et leurs annulations concordent avec un calcul à neuf', () => {
  const engine = createEngine();
  const s = newRound();
  const local = { scope: 'live', hideExpert: false, skip: [] };
  const history = [];
  const steps: [string, () => void][] = [
    ['indices', () => { s.observations = { move: true, tele: true }; }],
    ['pièce', () => { s.rooms.book = [{ id: 1, name: 'Hall', checks: ['orb'], temps: [2, 1] }]; }],
    ['preuve', () => { s.proof.u = 1; }],
    ['exclusion', () => { s.exclusions.Obake = true; }],
    ['filtre local', () => { local.hideExpert = true; local.skip = ['sex']; }],
    ['encens', () => { s.journal[1] = event(1, 10, 'incense'); }],
    ['chasse', () => { s.journal[2] = event(2, 80, 'hunt'); s.clock.active = 2; }],
    ['correction horaire', () => { s.journal[2].at = 100; }],
    ['pause', () => { s.options.limit = '0'; }],
    ['orbes', () => { s.proof.o = 1; }],
    ['contrat amical', () => { s.options.friendly = 'Oui'; }],
    ['sélection locale', () => { local.scope = 'picked'; }],
    ['fin de chasse', () => { s.clock.active = null; s.journal[2].end = 115; }],
  ];
  function check(label, state, preferences) {
    engine.replace(state);
    if (!isDeepStrictEqual(engine.read('local'), preferences)) engine.preferences(preferences);
    const fresh = createEngine(state);
    fresh.preferences(preferences);
    compareNodes(engine, fresh, label);
    assert.deepEqual(engine.replace(state), [], label);
  }
  for (const [label, change] of steps) {
    history.push([label, structuredClone(s), structuredClone(local)]);
    change();
    check(label, s, local);
  }
  for (const [label, state, prefs] of history.reverse()) check('annulation ' + label, state, prefs);
});

test('WebSocket à quatre joueurs, les six ordres de livraison et les doublons convergent', () => {
  const initial = newRound();
  const expected = newRound();
  expected.observations.breath = true;
  expected.proof.o = 1;
  expected.exclusions.Deogen = true;
  expected.journal[1] = event(1, 15, 'incense');
  expected.journal[2] = event(2, 80, 'hunt');
  const reference = createEngine(expected, 3);
  assert.deepEqual(names(reference), ['Le Mimic']);
  const edits = [
    { observations: expected.observations },
    { proof: expected.proof, exclusions: expected.exclusions },
    { journal: expected.journal },
  ].map(patch => {
    const guest = createEngine({ ...initial, ...patch }, 3);
    guest.preferences({ hideExpert: true, skip: ['sex'] });
    return JSON.parse(JSON.stringify(guest.diff(initial)));
  });
  for (const order of ['012', '021', '102', '120', '201', '210']) {
    const host = createEngine(initial, 3);
    for (const index of order) {
      assert.equal(host.merge(edits[index], 3).conflict, false, order);
      assert.deepEqual(host.merge(edits[index], 3), { conflict: false, evaluated: [] }, order);
    }
    assert.deepEqual(host.snapshot(), expected, order);
    compareNodes(host, reference, order);
    host.replace(initial, 4);
    for (const edit of edits) assert.equal(host.merge(edit, 3).conflict, true);
    compareNodes(host, createEngine(initial, 4), 'nouvelle manche ' + order);
  }
});

test('Fiches joueurs, cible et mesures datées restent cohérentes après rejeu', () => {
  const engine = createEngine(newRound());
  function save(at, modify) {
    const view = playerView(engine.read('playerState'));
    const draft = playerDraft(view);
    modify(draft);
    const s = engine.snapshot();
    const entries = playerEntries(Object.values(s.journal), playerFacts(view,draft), at, 2);
    for (const e of entries) {
      assert.equal(e.author,2);
      s.journal[e.id] = e;
    }
    engine.replace(s);
    compareNodes(engine,createEngine(JSON.parse(JSON.stringify(s))), 'rejeu à '+at);
    return engine.read('playerState');
  }
  let p = save(10,d => {
    d.order = [1,2];
    d.rows[1].sanity = 95;
    d.rows[2].sanity = 35;
    d.target = 1;
  });
  assert.equal(p.suspected,1);
  assert.equal(p.target,null);
  assert.deepEqual(p.average,{at:10,value:65});
  const state = engine.snapshot();
  state.journal[1] = event(1,10,'hunt');
  engine.replace(state);
  assert.equal(engine.read('playerState').hunts[1].average,65);
  assert.ok(names(engine).includes('Banshee'));
  p = save(10,d => d.confirmed = true);
  assert.equal(p.hunts[1].targetSanity,95);
  assert.ok(!names(engine).includes('Banshee'));
  p = save(11,d => Object.assign(d.rows[2],{name:'Sam',location:'truck'}));
  assert.deepEqual(p.average,{at:10,value:65});
  p = save(12,d => d.rows[2].sanity=30);
  assert.equal(p.average,null);
  p = save(13,d => d.rows[1].status='dead');
  assert.equal(p.retargetAt,15);
  assert.deepEqual(p.average,{at:12,value:30});
  p = save(15,d => d.rows[2].name='Alice');
  assert.equal(p.target,2);
  p = save(16,d => d.rows[2].clear=true);
  assert.equal(p.average,null);
  assert.equal(p.members[2].measuredAt,null);
});

test('Les deux pairs convergent sur des profils et relevés indépendants', () => {
  const initial = newRound();
  initial.journal[1] = factEvent(1,0,{type:'roster',players:[2,1]});
  const peers = [1,2].map(player => {
    const e = createEngine(initial);
    e.recordFact(10+player,5,{type:'profile',player,name:'Alex',location:'inside'},player);
    e.recordFact(20+player,5,{type:'player',player,status:'alive',sanity:30*player},player);
    return e;
  });
  const edits = peers.map(e => e.diff(initial));
  peers.forEach((e,i) => assert.equal(e.merge(edits[1-i]).conflict,false));
  compareNodes(peers[0],peers[1],'fusion des joueurs');
  assert.equal(peers[0].read('playerState').average.value,45);
  for (const fact of [
    {type:'profile',player:1,name:' X',location:'inside'},
    {type:'profile',player:2,name:'X',location:'kitchen'},
    {type:'target',player:1,confirmed:1},
    {type:'player',player:2,status:'alive',sanity:101},
    {type:'roster',players:[1,1]},
  ]) assert.throws(() => factEvent(2,1,fact),TypeError);
});

test('Journal 4.3, chaque saisie traverse le protocole et se rejoue sans dérive', () => {
  const values = {
    note:null, door:null, protection:'crucifix', blowout:'no', flameAttempt:null, object:'42',
    manifestation:'01:04', witness:'shape', map:'large', scene:null, age:'0', gallu:'enraged', imitation:'Démon',
  };
  assert.deepEqual(Object.keys(values),types);
  const a = createEngine(), b = createEngine();
  let id = 100;
  for (const [type,value] of Object.entries(values)) {
    const before = a.snapshot();
    const entry = journalRecord({...event(++id,10,'note'),trigger:'unknown'},
      {type,value,form:new FormData(),rooms:[],occurrence:'1',note:'test',author:2});
    const after = a.snapshot();
    after.journal[id] = entry;
    a.replace(after);
    assert.equal(b.merge(JSON.parse(JSON.stringify(a.diff(before)))).conflict,false);
    compareNodes(a,b,type);
    compareNodes(a,createEngine(after),type+' recalcul');
    assert.equal(journalEntries(after.journal,type,'2')[0].id,id);
    assert.equal(journalEntries(after.journal,type,'1').length,0);
    if (type === 'note') {
      assert.deepEqual(a.read('eventLog').events,[]);
      assert.deepEqual(names(a),names(createEngine()));
    }
  }
  assert.equal(a.read('eventLog').events.length,types.length-1);
  assert.deepEqual(journalEntries(a.snapshot().journal,'','').map(categoryOf),
    ['scene',...types.filter(t => t !== 'scene').reverse()]);
  for (const [type,value] of [['manifestation','00:01'],['witness','shape'],['age','11'],['imitation','Le Mimic']])
    assert.throws(() => journalRecord(event(1,10,'note'),{type,value,occurrence:1}),TypeError);
});

test('Plusieurs témoins, corrections concurrentes, suppression et restauration', () => {
  const initial = newRound();
  const report = {type:'witness',occurrence:7,sign:'shape'};
  for (const id of [1,2,3]) initial.journal[id] = factEvent(id,10,report,id === 1 ? 1 : 2);
  const host = createEngine(initial), guest = createEngine(initial);
  assert.deepEqual(host.read('eventLog').reports,[{...report,authors:[1,2]}]);
  assert.deepEqual(host.read('observations'),{});
  const first = host.snapshot(), second = guest.snapshot();
  first.journal[1].note = 'A';
  second.journal[1].note = 'B';
  host.replace(first);
  guest.replace(second);
  assert.equal(host.merge(guest.diff(initial)).conflict,true);
  assert.equal(host.snapshot().journal[1].note,'A');
  const removed = host.snapshot();
  delete removed.journal[1];
  host.replace(removed);
  assert.deepEqual(host.read('eventLog').reports[0].authors,[2]);
  assert.deepEqual(host.replayAt(9).eventLog.reports,[]);
  host.replace(initial);
  compareNodes(host,createEngine(initial),'restauration');
});

test('Cartes 4.4, tailles des 17 contrats et bornes de portée du Raiju', () => {
  const groups = {
    small:['tanglewood','edgefield','ridgeview','diner','grafton','willow','hope-r','prison-r','woodwind'],
    medium:['hope','brownstone-r','bleasdale','sunny-r','prison','maple'],
    large:['brownstone','sunny'],
  };
  assert.deepEqual(sites.map(s => s.id),Object.values(groups).flat());
  for (const [size,ids] of Object.entries(groups)) {
    const range = {small:6,medium:8,large:10}[size];
    for (const id of ids) {
      const fact = mapFact(id);
      assert.deepEqual(fact,{type:'map',site:id,size});
      assert.throws(() => factEvent(1,0,{...fact,size:size === 'large' ? 'small' : 'large'}));
    }
    const e = createEngine();
    e.recordFact(1,0,mapFact(ids[0]));
    for (const [at,device,near] of [[1,range,true],[2,range+0.01,false],[3,null,false]] as const) {
      e.recordFact(at+1,at,{type:'scene',complete:false,players:[],device});
      assert.equal(e.read('spatialContext').last.deviceNear,near);
    }
    e.recordFact(9,4,mapFact(size));
    assert.equal(e.read('spatialContext').site,null);
  }
  assert.throws(() => factEvent(1,0,{type:'map',site:'invalid',size:'small'}));
});

test('Localisation 4.4, carte et scène de pairs distincts, correction et collision à la seconde', () => {
  const initial = newRound();
  initial.journal[1] = event(1,10,'hunt');
  const a = createEngine(initial), b = createEngine(initial);
  const fields = new FormData();
  for (const [key,value] of Object.entries({ghostRoom:2,include1:1,room1:2,distance1:0,path1:5,
    moving1:'no',visible1:'yes',equipment1:'no',power:'yes',target:1,device:8,complete:1}))
    fields.set(key,String(value));
  const rooms = [{id:2,name:'Garage'},{id:3,name:'Hall'}];
  const scene = sceneFact(fields,rooms);
  assert.deepEqual(scene.rooms,[rooms[0]]);
  assert.deepEqual(scene.players,[{player:1,room:2,distance:0,path:5,moving:false,visible:true,equipment:false}]);
  a.recordFact(3,10,mapFact('hope'),1);
  b.recordFact(2,10,scene,2);
  const left = a.diff(initial), right = b.diff(initial);
  assert.equal(a.merge(JSON.parse(JSON.stringify(right))).conflict,false);
  assert.equal(b.merge(JSON.parse(JSON.stringify(left))).conflict,false);
  compareNodes(a,b,'carte et scène');
  const spatial = () => a.read('spatialContext').hunts[1].scene;
  assert.equal(spatial().min,0);
  assert.equal(spatial().occupied,true);
  assert.equal(spatial().deviceNear,true);
  assert.equal(a.read('huntConditions')[0].context.Deogen.speed,2.4);
  assert.equal(a.replayAt(9).spatialContext.last,null);
  const saved = a.snapshot();
  a.recordFact(4,10,scene,1);
  assert.equal(spatial(),null);
  a.replace(saved);
  compareNodes(a,b,'résolution');
  const shifted = a.snapshot();
  shifted.journal[2].at = 9;
  a.replace(shifted);
  assert.equal(spatial(),null);
  compareNodes(a,createEngine(shifted),'décalage de la scène');
  fields.delete('device');
  assert.equal(sceneFact(fields,rooms).device,undefined);
  fields.set('noDevice','on');
  assert.equal(sceneFact(fields,rooms).device,null);
  fields.set('target','2');
  assert.throws(() => sceneFact(fields,rooms));
  assert.throws(() => factEvent(5,0,{...scene,rooms}));
  assert.throws(() => factEvent(5,0,{...scene,rooms:[rooms[0],rooms[0]]}));
});

test('Suivi 4.5, sept états au départ, en chasse, à la transition et après correction', () => {
  const initial = newRound();
  initial.journal[1] = {...event(1,60,'hunt'),end:90};
  const e = createEngine(initial);
  const view = createInvestigationView();
  const facts: [number, Record<string, unknown>][] = [
    [0,{type:'door'}], [1,{type:'profile',player:1,name:'Lou',location:'inside'}],
    [2,{type:'target',player:1,confirmed:false}], [3,{type:'age',level:0}],
    [4,{type:'object',object:9}], [5,{type:'object',object:9}],
    [6,{type:'blowout'}], [7,{type:'blowout'}], [8,{type:'blowout'}],
    [9,{type:'gallu',state:'normal'}], [58,{type:'protection',item:'salt'}],
    [60,{type:'imitation',ghost:'Ombre'}], [65,{type:'age',level:3}],
    [70,{type:'imitation',ghost:'Démon'}], [72,{type:'target',player:2}],
  ];
  facts.forEach(([at,f],i) => e.recordFact(i+2,at,f,1));
  view.sync(e.snapshot(),{},0);
  const live = at => entityFrame(view.replayAt(at));
  const before = e.snapshot();
  const prior = live(59);
  assert.equal(prior.current.Gallu.due,60);
  assert.equal(prior.current.Obambo.due,60);
  assert.equal(prior.certainModel,'blank');
  const start = entityFrame(view.replayAt(180),1);
  assert.equal(start.at,60);
  assert.equal(start.current.Gallu.mode,'enraged');
  assert.equal(start.current.Obambo.due,180);
  assert.equal(start.current.Obambo.aggressive,true);
  assert.equal(start.current.Onryo.pending,true);
  assert.equal(start.current.Deildegast.movedObjects,1);
  assert.equal(start.current.Thayé.age,0);
  assert.equal(start.current.Banshee.target,null);
  assert.equal(start.target,1);
  assert.equal(start.name,'Lou');
  assert.equal(start.certainModel,'Ombre');
  assert.equal(start.rejection,null);
  assert.equal(live(80).current.Thayé.pendingAge,3);
  assert.equal(live(80).rejection.reason,'busy');
  const after = live(90);
  assert.equal(after.current.Gallu.mode,'weakened');
  assert.equal(after.current.Thayé.age,3);
  assert.equal(after.current.Banshee.target,2);
  assert.equal(after.current.Deildegast.movedObjects,0);
  assert.equal(after.certainModel,null);
  assert.equal(live(180).current.Obambo.due,300);
  assert.equal(live(300).current.Obambo.due,420);
  assert.deepEqual(e.snapshot(),before);
  const changed = e.snapshot();
  delete changed.journal[2];
  delete changed.journal[1];
  view.sync(changed,{},0);
  const fallback = entityFrame(view.replayAt(100),1);
  assert.equal(fallback.selected,null);
  assert.equal(fallback.current.Obambo,null);
  view.sync(newRound(),{},1);
  assert.deepEqual(live(0),entityFrame(createEngine().replayAt(0)));
});

test('Les états affichés convergent après édition WebSocket sans synchroniser la vue', () => {
  const initial = newRound(), host = createEngine(initial), guest = createEngine(initial);
  host.recordFact(1,5,{type:'door'},1);
  guest.recordFact(2,65,{type:'imitation',ghost:'Ombre'},2);
  const a = host.diff(initial), b = guest.diff(initial);
  host.merge(b);
  guest.merge(a);
  for (const at of [0,5,64,65,94,95,185]) {
    const snapshot = host.snapshot();
    const frame = entityFrame(host.replayAt(at));
    assert.deepEqual(frame,entityFrame(guest.replayAt(at)));
    assert.deepEqual(frame,entityFrame(createEngine(snapshot).replayAt(at)));
    assert.deepEqual(host.diff(snapshot),[]);
  }
  assert.equal(entityFrame(host.replayAt(94)).certainModel,'Ombre');
  assert.equal(entityFrame(host.replayAt(95)).certainModel,null);
});

test('4.7 · relecture isolée, chasse tronquée et correction rétroactive', () => {
  const snapshot = newRound();
  const history = createHistory(snapshot,0);
  snapshot.journal[1] = event(1,0,'incense');
  history.record(snapshot,1,{number:1});
  snapshot.journal[2] = {...event(2,60,'hunt'),end:80};
  history.record(snapshot,90,{number:2});
  const first = history.freeze(90);
  assert.deepEqual(first.marks,[0,1,60,80,90]);
  assert.equal(first.review(null,59).names.length,30);
  const atStart = first.review(null,60);
  assert.deepEqual(atStart.names.sort(),['Démon','Le Mimic']);
  assert.equal(atStart.state.clock.active,2);
  assert.equal(atStart.state.journal[2].end,null);
  assert.equal(first.review(null,80).state.clock.active,null);
  assert.equal(first.review(1).names.length,30);
  assert.equal(first.review(2).names.length,2);
  snapshot.journal[2].at = 59;
  history.record(snapshot,90,{number:3});
  const second = history.freeze(92);
  assert.equal(second.review(null,59).diagnosis.incompatibleJournal,true);
  assert.equal(first.review(null,59).diagnosis.incompatibleJournal,false);
  assert.deepEqual(second.review(2).state,first.review(2).state);
  assert.equal(second.rows[3].actor.number,3);
  assert.throws(() => first.review(null,-1),RangeError);
  assert.throws(() => first.review(5),RangeError);
  atStart.state.journal[2].at=0;
  assert.equal(first.review(null,60).state.journal[2].at,60);
});

test('4.7 · dérive du classement à chaque révision, même seconde et rétention bornée', () => {
  const live = createEngine(), history = createHistory(live.snapshot(),0,3);
  const revisions = [];
  for (const [i,key] of ['e','u','o','d','e','u'].entries()) {
    const next = live.snapshot();
    next.proof[key] = i<4 ? 1 : -1;
    live.replace(next);
    assert.ok(history.record(next,10,{number:1+i%2}));
    assert.equal(history.record(next,10),false);
    revisions.push(next);
  }
  const frozen = history.freeze(10);
  assert.equal(frozen.rows.length,4);
  assert.ok(frozen.rows[0].truncated);
  const original = live.snapshot();
  for (const [i,expected] of revisions.slice(-4).entries()) {
    const frame = frozen.review(i);
    const canonical = createEngine(expected);
    assert.deepEqual(frame.state,expected);
    assert.deepEqual(frame.names,canonical.read('ranking').map(g => g.name));
    assert.deepEqual(frame.diagnosis,canonical.read('diagnosis'));
  }
  assert.deepEqual(frozen.review(null,10).state.proof,original.proof);
  assert.deepEqual(live.snapshot(),original);
  assert.deepEqual(live.diff(original),[]);
});

test('4.7 · note et mesure concurrentes convergent, deux mesures concurrentes restent en conflit', () => {
  const s = newRound();
  const original = s.journal[7] = {...event(7,12,'sanity'), sanity:45};
  const a = createEngine(s), b = createEngine(s);
  const edit = changes => [['journal','7',original,{...original,...changes}]];
  for (const [engine,left,right] of [[a,{note:'ok'},{sanity:50}],[b,{sanity:50},{note:'ok'}]] as const) {
    assert.equal(engine.merge(edit(left)).conflict,false);
    assert.equal(engine.merge(edit(right)).conflict,false);
    assert.deepEqual(engine.snapshot().journal[7],{...original,note:'ok',sanity:50});
    assert.equal(engine.merge(edit({sanity:51})).conflict,true);
    assert.equal(engine.merge([['journal','7',original,null]]).conflict,true);
  }
  compareNodes(a,b,'fusion concurrente');
});

test('4.8 · sauts non chronologiques entre contributions et chronologie sans fuite du cache', () => {
  const s = newRound(), track = createHistory(s,0);
  for (let i=1;i<=35;i++) {
    s.journal[i] = factEvent(i,i*5,{type:'age',level:i%10},1);
    if (i%7===0) s.proof = i%2 ? {e:1} : {u:-1};
    if (i===15) s.journal[45] = {...event(45,68,'hunt'),end:90};
    if (i===30) delete s.journal[45];
    track.record(s,i*5,{number:1});
  }
  const reader = track.freeze(180);
  for (const [rev,time] of [[35,null],[null,34],[15,null],[null,100],[null,0],[20,null],[0,null],[null,179],[15,null]]) {
    const view = reader.review(rev,time);
    const fresh = createEngine(view.state);
    assert.deepEqual(view.names,fresh.read('ranking').map(g => g.name));
    assert.deepEqual(view.diagnosis,fresh.read('diagnosis'));
    assert.deepEqual(view.frame,fresh.replayAt(view.at));
    if (time !== null) assert.equal(view.state.journal[45],undefined);
    view.state.proof = {};
    view.names.length = 0;
  }
  assert.deepEqual(reader.review(35).state,s);
});

test('4.8 · portée simple et expert locale, indépendante du classement et du pair', () => {
  const a=createEngine(), b=createEngine(), initial=a.snapshot();
  const ranking=b.read('ranking');
  for (const scope of ['all','live','picked']) {
    for (const hideExpert of [true,false]) {
      a.preferences({hideExpert,scope});
      assert.deepEqual(a.read('ranking'),ranking);
      assert.deepEqual(a.diff(initial),[]);
      assert.equal(b.read('local').hideExpert,false);
      for (const check of checks) {
        const visible=a.read('observation.'+check.id+'.visible').value;
        if (scope==='picked' || (hideExpert && check.expert)) assert.equal(visible,false,check.id);
        else if (scope==='all') assert.equal(visible,true,check.id);
      }
    }
  }
});
