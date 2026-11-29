import type {TrainingExerciseLog, TrainingSessions} from './training';

/** Account-specific cutoffs explicitly confirmed by the person, never inferred from a load. */
export type TrainingHistoryClarifications = {
  trainingLegPressClarifiedThrough?: string;
  trainingBenchPressClarifiedThrough?: string;
  /** Original bench entries counted the plates on one side, excluding the bar. */
  trainingBenchOneSideThrough?: string;
  /** Explicitly confirmed old machine-labelled entries actually used bands, not kg. */
  trainingBandAssistanceClarifiedThrough?: string;
};

type ExerciseIdentity = Pick<TrainingExerciseLog, 'exerciseId' | 'variantId'> & Partial<Pick<TrainingExerciseLog, 'sets' | 'sourceExerciseId'>>;
type Clarification = {variantId: string; name: string; label: string};

function validDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(`${value}T12:00:00Z`))
    && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
}

function clarificationFor(date: string, exercise: ExerciseIdentity, clarifications: TrainingHistoryClarifications): Clarification | undefined {
  if (!validDate(date) || exercise.sourceExerciseId?.startsWith('cycle2-')) return;
  const legPressThrough = clarifications.trainingLegPressClarifiedThrough;
  if (exercise.exerciseId === 'd1-e1' && exercise.variantId === 'goblet'
    && validDate(legPressThrough) && date <= legPressThrough) {
    return {variantId: 'leg-press', name: 'Prensa 45°', label: 'Aclarado por vos: este registro corresponde a Prensa 45°.'};
  }
  const benchPressThrough = clarifications.trainingBenchPressClarifiedThrough;
  if (exercise.exerciseId === 'd2-e1' && exercise.variantId === 'machine-chest-press'
    && validDate(benchPressThrough) && date <= benchPressThrough) {
    return {variantId: 'barbell-bench-press', name: 'Press de banca con barra', label: 'Aclarado por vos: este registro corresponde a press de banca con barra.'};
  }
  const bandsThrough = clarifications.trainingBandAssistanceClarifiedThrough;
  if (exercise.exerciseId === 'plan-assisted-pullup' && exercise.variantId === 'assisted-machine'
    && validDate(bandsThrough) && date <= bandsThrough) {
    return {variantId: 'assisted-band', name: 'Dominadas con bandas', label: 'Aclarado por vos: este registro corresponde a dominadas con bandas, sin equivalencia en kg.'};
  }
}

function usesOneSideBench(date: string, exercise: ExerciseIdentity, clarifications: TrainingHistoryClarifications): boolean {
  const through = clarifications.trainingBenchOneSideThrough;
  return !exercise.sourceExerciseId?.startsWith('cycle2-') && validDate(date) && validDate(through) && date <= through && exercise.exerciseId === 'd2-e1'
    && ['machine-chest-press', 'barbell-bench-press'].includes(exercise.variantId);
}

function convertibleBenchLoad(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 2000
    && Number(value.toFixed(3)) === value;
}

/** Pass the original stored exercise so the note can explain its identity and unit clarification. */
export function getTrainingClarificationLabel(date: string, exercise: ExerciseIdentity, clarifications: TrainingHistoryClarifications = {}): string | undefined {
  const labels: string[] = [];
  const identity = clarificationFor(date, exercise, clarifications);
  if (identity) labels.push(identity.label);
  if (identity?.variantId === 'assisted-band') {
    const originalValues = [...new Set(exercise.sets?.flatMap(set => [set.loadKg, ...set.segments?.map(segment => segment.loadKg) ?? []]).filter((value): value is number => value !== null && typeof value === 'number' && Number.isFinite(value)) ?? [])];
    for (const value of originalValues) {
      labels.push(`Valor original ${value.toLocaleString('es-AR', {maximumFractionDigits: 20})} en campo kg; ayuda con bandas, sin equivalencia en kg.`);
    }
  }
  if (usesOneSideBench(date, exercise, clarifications)) {
    labels.push('Aclarado por vos: los kilos originales de banca contaban discos de un solo lado. La vista muestra discos de ambos lados (original × 2), sin incluir la barra.');
    if (exercise.sets?.some(set => typeof set.loadKg === 'number' && Number.isFinite(set.loadKg) && set.loadKg >= 0 && set.loadKg <= 2000 && !convertibleBenchLoad(set.loadKg))) {
      labels.push('Valor compuesto legacy: aclaraste un cambio de carga en la misma serie. Sin desglose confirmado para cada registro; el valor original queda sin convertir ni usarse como carga simple.');
    }
    if (exercise.sets?.some(set => set.loadKg !== null && !convertibleBenchLoad(set.loadKg))) {
      labels.push('Los valores no válidos o con más de tres decimales quedan sin convertir y requieren revisión antes de compararlos.');
    }
  }
  return labels.length ? labels.join(' ') : undefined;
}

/**
 * Pure read view for reports, charts and remembered loads. Never persist this projection
 * as a replacement for the original sessions, or pass an already-projected view here.
 * Only affected sessions/exercises and explicitly converted sets get copied. Source
 * loads, repetitions, notes, timestamps and all other factual data stay intact.
 */
export function getClarifiedTrainingSessions(sessions: TrainingSessions, clarifications: TrainingHistoryClarifications = {}): TrainingSessions {
  let clarified = sessions;
  for (const [id, session] of Object.entries(sessions)) {
    if (session.routineId?.startsWith('cycle2-')) continue;
    let exercises = session.exercises;
    for (let index = 0; index < session.exercises.length; index++) {
      const exercise = session.exercises[index];
      const correction = clarificationFor(session.date, exercise, clarifications);
      let sets = exercise.sets;
      const clearBandLoads = correction?.variantId === 'assisted-band';
      const oneSideBench = usesOneSideBench(session.date, exercise, clarifications);
      if (clearBandLoads || oneSideBench) {
        const clarifiedLoad = (value: number | null) => clearBandLoads ? null : convertibleBenchLoad(value) ? Number((value * 2).toFixed(3)) : value;
        for (let setIndex = 0; setIndex < exercise.sets.length; setIndex++) {
          const set = exercise.sets[setIndex];
          const loadKg = clarifiedLoad(set.loadKg);
          let segments = set.segments;
          for (let segmentIndex = 0; segmentIndex < (set.segments?.length ?? 0); segmentIndex++) {
            const segment = set.segments![segmentIndex], segmentLoad = clarifiedLoad(segment.loadKg);
            if (segmentLoad === segment.loadKg) continue;
            if (segments === set.segments) segments = [...set.segments!];
            segments![segmentIndex] = {...segment, loadKg: segmentLoad};
          }
          if (loadKg === set.loadKg && segments === set.segments) continue;
          if (sets === exercise.sets) sets = [...exercise.sets];
          sets[setIndex] = {...set, loadKg, ...(segments ? {segments} : {})};
        }
      }
      if (!correction && sets === exercise.sets) continue;
      if (exercises === session.exercises) exercises = [...session.exercises];
      exercises[index] = {...exercise, ...(correction ? {variantId: correction.variantId, name: correction.name} : {}), sets};
    }
    if (exercises === session.exercises) continue;
    if (clarified === sessions) clarified = {...sessions};
    clarified[id] = {...session, exercises};
  }
  return clarified;
}
