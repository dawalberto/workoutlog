import { useMemo } from 'react';
import { measurementsFromHistory } from '../../utils/exerciseDuration';
import { useAppStore } from '../../store/appStore';
import { selectActiveRoutine } from '../../store/selectors';
import { getRoutineDurationEstimate } from '../../utils/timeCalculations';
import { getRoutineViewProgress } from '../../utils/routineView';

export function useRoutineHeader() {
  const routine = useAppStore(selectActiveRoutine);
  const history = useAppStore((state) => state.workoutHistory);
  const measurements = useMemo(() => measurementsFromHistory(history), [history]);
  const session = useAppStore((state) =>
    routine ? state.activeSessions[routine.id] : undefined,
  );
  const closeRoutine = useAppStore((state) => state.closeRoutine);
  const selectRoutine = useAppStore((state) => state.selectRoutine);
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

  return {
    routine,
    session,
    durationEstimate: routine ? getRoutineDurationEstimate(routine, measurements) : null,
    allExercisesCompleted: progress?.allExercisesCompleted ?? false,
    onBack,
    onModeChange,
  };
}
