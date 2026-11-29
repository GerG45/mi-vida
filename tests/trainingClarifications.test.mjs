import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';

const source = await fs.readFile(new URL('../src/lib/trainingClarifications.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022}}).outputText;
const {getClarifiedTrainingSessions, getTrainingClarificationLabel} = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const cutoffs = {trainingLegPressClarifiedThrough: '2026-11-29', trainingBenchPressClarifiedThrough: '2026-11-29'};

const exercise = (exerciseId, variantId, name) => ({
  exerciseId, sourceExerciseId: `original-${exerciseId}`, variantId, name, primaryMuscle: 'Registrado',
  targetSets: 1, repsMin: 8, repsMax: 10, secondsTarget: null, restSeconds: 120,
  hasWarmupSet: true, status: 'adjust', rpe: 7, discomfort: 1, notes: 'Nota que debe conservarse.',
  sets: [
    {id: 's0', kind: 'warmup', loadKg: 20, reps: 8, durationSeconds: null, completedAt: 2},
    {id: 's1', kind: 'working', loadKg: 80, reps: 10, durationSeconds: null, completedAt: 3},
  ],
});
const session = (id, date, exercises) => ({
  id, date, day: 1, week: 3, title: 'Nombre original', status: 'completed', startedAt: 1, completedAt: 5,
  activeStartedAt: null, elapsedSeconds: 4, restUntil: null, pausedRestSeconds: null,
  setTimerUntil: null, pausedSetSeconds: null, currentExercise: 0, exercises,
  routineId: 'original-routine', notes: 'La nota completa de la sesión.',
});

test('historical clarification copies only affected identities and never mutates original records', () => {
  const records = {
    old: session('old', '2026-11-05', [exercise('d1-e1', 'goblet', 'Sentadilla goblet'), exercise('d2-e1', 'machine-chest-press', 'Press de pecho en máquina'), exercise('d1-e2', 'romanian-dumbbell', 'Peso muerto rumano')]),
    unaffected: session('unaffected', '2026-11-30', [exercise('d1-e1', 'goblet', 'Goblet real')]),
  };
  const original = structuredClone(records);
  const view = getClarifiedTrainingSessions(records, cutoffs);
  assert.deepEqual(records, original);
  assert.notStrictEqual(view, records);
  assert.notStrictEqual(view.old, records.old);
  assert.notStrictEqual(view.old.exercises, records.old.exercises);
  assert.strictEqual(view.unaffected, records.unaffected);
  assert.strictEqual(view.old.exercises[2], records.old.exercises[2]);
  for (const index of [0, 1]) {
    const stored = records.old.exercises[index], shown = view.old.exercises[index];
    assert.notStrictEqual(shown, stored);
    assert.strictEqual(shown.sets, stored.sets);
    assert.deepEqual({...shown, name: stored.name, variantId: stored.variantId}, stored);
  }
  assert.equal(view.old.exercises[0].variantId, 'leg-press');
  assert.equal(view.old.exercises[0].name, 'Prensa 45°');
  assert.equal(view.old.exercises[1].variantId, 'barbell-bench-press');
  assert.equal(view.old.exercises[1].name, 'Press de banca con barra');
  assert.deepEqual({...view.old, exercises: records.old.exercises}, records.old);
});

test('cutoffs are inclusive, independent and account-specific', () => {
  const records = {
    boundary: session('boundary', '2026-11-29', [exercise('d1-e1', 'goblet', 'Goblet'), exercise('d2-e1', 'machine-chest-press', 'Máquina')]),
    future: session('future', '2026-11-30', [exercise('d1-e1', 'goblet', 'Goblet'), exercise('d2-e1', 'machine-chest-press', 'Máquina')]),
  };
  assert.strictEqual(getClarifiedTrainingSessions(records), records);
  const legOnly = getClarifiedTrainingSessions(records, {trainingLegPressClarifiedThrough: '2026-11-29'});
  assert.equal(legOnly.boundary.exercises[0].variantId, 'leg-press');
  assert.strictEqual(legOnly.boundary.exercises[1], records.boundary.exercises[1]);
  assert.strictEqual(legOnly.future, records.future);
  const benchOnly = getClarifiedTrainingSessions(records, {trainingBenchPressClarifiedThrough: '2026-11-29'});
  assert.strictEqual(benchOnly.boundary.exercises[0], records.boundary.exercises[0]);
  assert.equal(benchOnly.boundary.exercises[1].variantId, 'barbell-bench-press');
  assert.strictEqual(benchOnly.future, records.future);
});

test('real variants and other exercise identities remain separate', () => {
  const records = {real: session('real', '2026-11-20', [
    exercise('d1-e1', 'leg-press', 'Prensa que ya estaba identificada'),
    exercise('d2-e1', 'dumbbell-chest-press', 'Press con mancuernas'),
    exercise('d2-e1', 'barbell-bench-press', 'Banca ya identificada'),
    exercise('custom-goblet', 'goblet', 'Otra sentadilla'),
    exercise('custom-machine', 'machine-chest-press', 'Otra máquina'),
  ])};
  assert.strictEqual(getClarifiedTrainingSessions(records, cutoffs), records);
  const corrected = getClarifiedTrainingSessions({old: session('old', '2026-11-20', [exercise('d1-e1', 'goblet', 'Goblet')])}, cutoffs);
  assert.strictEqual(getClarifiedTrainingSessions(corrected, cutoffs), corrected, 'The projection is idempotent.');
});

test('missing or invalid cutoff and session dates never activate a correction', () => {
  const records = {old: session('old', '2026-11-20', [exercise('d1-e1', 'goblet', 'Goblet'), exercise('d2-e1', 'machine-chest-press', 'Máquina')])};
  for (const date of ['', '2026-02-30', '2026-11-31', '2026-2-20', 'later', null, 20261129]) {
    assert.strictEqual(getClarifiedTrainingSessions(records, {trainingLegPressClarifiedThrough: date, trainingBenchPressClarifiedThrough: date}), records);
  }
  for (const date of ['', '2026-02-30', '2026-11-31', '2026-2-20', 'later']) {
    const invalid = {old: {...records.old, date}};
    assert.strictEqual(getClarifiedTrainingSessions(invalid, cutoffs), invalid);
  }
});

test('labels document only the original misidentified record within the confirmed cutoff', () => {
  const goblet = exercise('d1-e1', 'goblet', 'Goblet');
  const machine = exercise('d2-e1', 'machine-chest-press', 'Máquina');
  assert.match(getTrainingClarificationLabel('2026-11-29', goblet, cutoffs), /Aclarado por vos.*Prensa 45°/);
  assert.match(getTrainingClarificationLabel('2026-11-29', machine, cutoffs), /Aclarado por vos.*press de banca con barra/);
  assert.equal(getTrainingClarificationLabel('2026-11-30', goblet, cutoffs), undefined);
  assert.equal(getTrainingClarificationLabel('2026-11-29', goblet), undefined);
  assert.equal(getTrainingClarificationLabel('2026-11-29', {...goblet, variantId: 'leg-press'}, cutoffs), undefined);
});

test('band descriptions and anomalous numbers are never inferred or corrected', () => {
  const assistance = exercise('plan-assisted-pullup', 'assisted-machine', 'Dominada asistida en máquina');
  assistance.notes = 'Son dos elásticos';
  assistance.sets[1].loadKg = 2;
  const anomalous = exercise('d1-e2', 'romanian-dumbbell', 'Peso muerto rumano');
  anomalous.sets[1].loadKg = 17.5015;
  const records = {old: session('old', '2026-11-20', [exercise('d1-e1', 'goblet', 'Goblet'), assistance, anomalous])};
  const original = structuredClone(records);
  const view = getClarifiedTrainingSessions(records, cutoffs);
  assert.deepEqual(records, original);
  assert.strictEqual(view.old.exercises[1], assistance);
  assert.strictEqual(view.old.exercises[2], anomalous);
  assert.equal(view.old.exercises[1].sets[1].loadKg, 2);
  assert.equal(view.old.exercises[1].variantId, 'assisted-machine');
  assert.equal(view.old.exercises[2].sets[1].loadKg, 17.5015);
});

test('explicit one-side bench units double only the projected valid plate loads and preserve source sets', () => {
  const bench = exercise('d2-e1', 'machine-chest-press', 'Press de pecho en máquina');
  bench.sets = [
    {id: 's0', kind: 'warmup', loadKg: 10, reps: 8, durationSeconds: null, completedAt: 2},
    {id: 's1', kind: 'working', loadKg: 17.5, reps: 10, durationSeconds: null, completedAt: 3},
    {id: 's2', kind: 'working', loadKg: 16, reps: 9, durationSeconds: null, completedAt: 3},
    {id: 's3', kind: 'working', loadKg: 17.5015, reps: 8, durationSeconds: null, completedAt: 3},
    {id: 's4', kind: 'working', loadKg: null, reps: 8, durationSeconds: null, completedAt: 3},
  ];
  const records = {bench: session('bench', '2026-11-29', [bench])};
  const original = structuredClone(records);
  const clarification = {...cutoffs, trainingBenchOneSideThrough: '2026-11-29'};
  const view = getClarifiedTrainingSessions(records, clarification);
  const shown = view.bench.exercises[0];
  assert.deepEqual(shown.sets.map(set => set.loadKg), [20, 35, 32, 17.5015, null]);
  assert.equal(shown.variantId, 'barbell-bench-press');
  assert.equal(shown.name, 'Press de banca con barra');
  assert.deepEqual(records, original);
  assert.notStrictEqual(shown.sets, bench.sets);
  for (const index of [0, 1, 2]) {
    assert.notStrictEqual(shown.sets[index], bench.sets[index]);
    assert.deepEqual({...shown.sets[index], loadKg: bench.sets[index].loadKg}, bench.sets[index]);
  }
  assert.strictEqual(shown.sets[3], bench.sets[3]);
  assert.strictEqual(shown.sets[4], bench.sets[4]);
  assert.deepEqual({...shown, name: bench.name, variantId: bench.variantId, sets: bench.sets}, bench);
  assert.match(getTrainingClarificationLabel('2026-11-29', bench, clarification), /un solo lado.*original × 2.*sin incluir la barra/);
  assert.match(getTrainingClarificationLabel('2026-11-29', bench, clarification), /más de tres decimales.*sin convertir/);
});

test('bench identity and unit cutoffs are independent, and real dumbbell or machine loads outside scope are separate', () => {
  const records = {
    alreadyBarbell: session('alreadyBarbell', '2026-11-20', [exercise('d2-e1', 'barbell-bench-press', 'Banca')]),
    later: session('later', '2026-11-21', [exercise('d2-e1', 'machine-chest-press', 'Máquina anterior')]),
    real: session('real', '2026-11-30', [exercise('d2-e1', 'machine-chest-press', 'Máquina real')]),
    dumbbells: session('dumbbells', '2026-11-20', [exercise('d2-e1', 'dumbbell-chest-press', 'Mancuernas')]),
    legPress: session('legPress', '2026-11-20', [exercise('d1-e1', 'goblet', 'Goblet')]),
  };
  const clarification = {...cutoffs, trainingBenchOneSideThrough: '2026-11-20'};
  const view = getClarifiedTrainingSessions(records, clarification);
  assert.equal(view.alreadyBarbell.exercises[0].sets[1].loadKg, 160);
  assert.equal(view.alreadyBarbell.exercises[0].name, 'Banca');
  assert.equal(view.later.exercises[0].variantId, 'barbell-bench-press');
  assert.strictEqual(view.later.exercises[0].sets, records.later.exercises[0].sets);
  assert.strictEqual(view.real, records.real);
  assert.strictEqual(view.dumbbells, records.dumbbells);
  assert.strictEqual(view.legPress.exercises[0].sets, records.legPress.exercises[0].sets);
  assert.equal(view.legPress.exercises[0].sets[1].loadKg, 80);
  const unitsOnly = getClarifiedTrainingSessions({alreadyBarbell: records.alreadyBarbell}, {trainingBenchOneSideThrough: '2026-11-20'});
  assert.equal(unitsOnly.alreadyBarbell.exercises[0].sets[1].loadKg, 160);
  assert.equal(unitsOnly.alreadyBarbell.exercises[0].variantId, 'barbell-bench-press');
  assert.equal(getTrainingClarificationLabel('2026-11-21', records.later.exercises[0], {trainingBenchOneSideThrough: '2026-11-20'}), undefined);
});

test('unit clarification accepts ordinary values through three decimals but never rounds ambiguous inputs into a conversion', () => {
  const bench = exercise('d2-e1', 'barbell-bench-press', 'Banca');
  for (const [input, expected] of [[0, 0], [1.001, 2.002], [16, 32], [17.5, 35], [17.501, 35.002], [17.5015, 17.5015], [-1, -1], [Infinity, Infinity], [null, null]]) {
    bench.sets[1] = {...bench.sets[1], loadKg: input};
    const records = {bench: session('bench', '2026-11-20', [bench])};
    const view = getClarifiedTrainingSessions(records, {trainingBenchOneSideThrough: '2026-11-29'});
    assert.equal(view.bench.exercises[0].sets[1].loadKg, expected);
    assert.equal(records.bench.exercises[0].sets[1].loadKg, input);
  }
  const records = {bench: session('bench', '2026-11-20', [bench])};
  for (const cutoff of ['', '2026-11-31', null, 'not-a-date']) {
    assert.strictEqual(getClarifiedTrainingSessions(records, {trainingBenchOneSideThrough: cutoff}), records);
  }
});

test('explicit band clarification removes only projected kg fields while preserving source numbers, notes and repetitions', () => {
  const bands = exercise('plan-assisted-pullup', 'assisted-machine', 'Dominada asistida en máquina');
  bands.notes = 'Ayuda con una combinación de bandas identificada por color.';
  bands.sets[0].loadKg = 3;
  bands.sets[1].loadKg = 3;
  const records = {bands: session('bands', '2026-06-15', [bands])};
  const original = structuredClone(records);
  const clarification = {trainingBandAssistanceClarifiedThrough: '2026-06-15'};
  const view = getClarifiedTrainingSessions(records, clarification);
  const shown = view.bands.exercises[0];
  assert.equal(shown.variantId, 'assisted-band');
  assert.equal(shown.name, 'Dominadas con bandas');
  assert.deepEqual(shown.sets.map(set => set.loadKg), [null, null]);
  assert.equal(shown.notes, bands.notes);
  assert.deepEqual(records, original);
  for (let index = 0; index < bands.sets.length; index++) {
    assert.notStrictEqual(shown.sets[index], bands.sets[index]);
    assert.deepEqual({...shown.sets[index], loadKg: bands.sets[index].loadKg}, bands.sets[index]);
  }
  assert.match(getTrainingClarificationLabel('2026-06-15', bands, clarification), /Valor original 3 en campo kg; ayuda con bandas, sin equivalencia en kg/);
});

test('band conversion requires its own valid cutoff, never just a note or small number', () => {
  const bands = exercise('plan-assisted-pullup', 'assisted-machine', 'Dominada');
  bands.notes = 'Usé bandas';
  bands.sets[1].loadKg = 3;
  const records = {old: session('old', '2026-06-15', [bands]), later: session('later', '2026-06-16', [bands])};
  assert.strictEqual(getClarifiedTrainingSessions(records, cutoffs), records);
  for (const cutoff of ['', '2026-06-31', 'invalid']) {
    assert.strictEqual(getClarifiedTrainingSessions(records, {trainingBandAssistanceClarifiedThrough: cutoff}), records);
  }
  const view = getClarifiedTrainingSessions(records, {trainingBandAssistanceClarifiedThrough: '2026-06-15'});
  assert.strictEqual(view.later, records.later);
  assert.equal(view.old.exercises[0].variantId, 'assisted-band');
  const alreadyBand = {old: session('old', '2026-06-15', [{...bands, variantId: 'assisted-band'}])};
  assert.strictEqual(getClarifiedTrainingSessions(alreadyBand, {trainingBandAssistanceClarifiedThrough: '2026-06-15'}), alreadyBand);
});

test('new cycle identities and units are already correct even on the historical cutoff date', () => {
  const clarification = {...cutoffs, trainingBenchOneSideThrough: '2026-11-29', trainingBandAssistanceClarifiedThrough: '2026-11-29'};
  const bench = exercise('d2-e1', 'barbell-bench-press', 'Banca');
  bench.sourceExerciseId = 'cycle2-upper-a-d2-e1';
  const goblet = {...exercise('d1-e1', 'goblet', 'Goblet'), sourceExerciseId: 'cycle2-lower-a-d1-e1'};
  const machine = {...exercise('d2-e1', 'machine-chest-press', 'Máquina'), sourceExerciseId: 'cycle2-upper-a-machine'};
  const assisted = {...exercise('plan-assisted-pullup', 'assisted-machine', 'Máquina de dominadas'), sourceExerciseId: 'cycle2-upper-a-pullup'};
  const records = {
    source: session('source', '2026-11-29', [bench, goblet, machine, assisted]),
    routine: {...session('routine', '2026-11-29', [exercise('d2-e1', 'machine-chest-press', 'Banca')]), routineId: 'cycle2-upper-a'},
  };
  assert.strictEqual(getClarifiedTrainingSessions(records, clarification), records);
  for (const exercise of records.source.exercises) {
    assert.equal(getTrainingClarificationLabel('2026-11-29', exercise, clarification), undefined);
  }
});

test('explicit one-side units also project confirmed set segments without changing their raw structure or total repetitions', () => {
  const bench = exercise('d2-e1', 'machine-chest-press', 'Máquina');
  bench.sets[1] = {...bench.sets[1], loadKg: null, reps: 10, segments: [{loadKg: 12, reps: 6}, {loadKg: 10, reps: 4}]};
  const records = {bench: session('bench', '2026-06-15', [bench])};
  const original = structuredClone(records);
  const view = getClarifiedTrainingSessions(records, {trainingBenchPressClarifiedThrough: '2026-06-15', trainingBenchOneSideThrough: '2026-06-15'});
  const stored = bench.sets[1], shown = view.bench.exercises[0].sets[1];
  assert.deepEqual(shown.segments, [{loadKg: 24, reps: 6}, {loadKg: 20, reps: 4}]);
  assert.equal(shown.loadKg, null);
  assert.equal(shown.reps, 10);
  assert.notStrictEqual(shown.segments, stored.segments);
  assert.deepEqual(records, original);
});
