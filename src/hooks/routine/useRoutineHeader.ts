import { useMemo } from 'react';
import { measurementsFromHistory } from '../../utils/exerciseDuration';
import { useAppStore } from '../../store/appStore';
import { selectActiveRoutine } from '../../store/selectors';
import { getRoutineDurationEstimate } from '../../utils/timeCalculations';
import { getRoutineViewProgress } from '../../utils/routineView';
import { t } from '../../utils/i18n';
import type { Exercise } from '../../types';

function formatRest(seconds: number): string {
  return seconds >= 60 && seconds % 60 === 0
    ? `${seconds / 60} min`
    : `${seconds} s`;
}

function formatRoutineForSharing(name: string, exercises: Exercise[]): string {
  const lines = exercises.map((exercise) => {
    const setReps = exercise.sets.map((set) => String(set.reps));
    const reps = setReps.every((value) => value === setReps[0])
      ? setReps[0]
      : setReps.join('/');
    const restValues = [...new Set(exercise.sets.map((set) => Number(set.restSeconds) || 0))];
    const rest = restValues.map(formatRest).join('/');
    const optionalLabel = exercise.isOptional ? ' (opcional)' : '';
    const prescription = exercise.sets.length > 0
      ? `${exercise.sets.length}×${reps}${rest ? ` · descanso ${rest}` : ''}`
      : 'sin series configuradas';

    return `• ${exercise.name}${optionalLabel}: ${prescription}`;
  });

  return [name, ...lines].join('\n');
}

export function useRoutineHeader() {
  const routine = useAppStore(selectActiveRoutine);
  const history = useAppStore((state) => state.workoutHistory);
  const measurements = useMemo(() => measurementsFromHistory(history), [history]);
  const session = useAppStore((state) =>
    routine ? state.activeSessions[routine.id] : undefined,
  );
  const closeRoutine = useAppStore((state) => state.closeRoutine);
  const selectRoutine = useAppStore((state) => state.selectRoutine);
  const notify = useAppStore((state) => state.notify);
  const progress = routine
    ? getRoutineViewProgress(routine, session?.completedSetIds)
    : null;

  const onBack = () => {
    closeRoutine();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };
  const onModeChange = (mode: 'edit' | 'execute') => {
    if (routine) selectRoutine(routine.id, mode);
  };
  const onShare = async () => {
    if (!routine) return;

    try {
      await navigator.clipboard.writeText(formatRoutineForSharing(
        routine.name || t('Rutina sin nombre'),
        routine.exercises,
      ));
      notify(t('Rutina copiada al portapapeles'));
    } catch {
      notify(t('No se pudo copiar la rutina'));
    }
  };

  return {
    routine,
    session,
    durationEstimate: routine ? getRoutineDurationEstimate(routine, measurements) : null,
    allExercisesCompleted: progress?.allExercisesCompleted ?? false,
    onBack,
    onModeChange,
    onShare,
  };
}
