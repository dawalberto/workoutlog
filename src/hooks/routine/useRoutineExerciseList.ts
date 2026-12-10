import { useMemo } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { appStore, useAppStore } from '../../store/appStore';
import { selectActiveRoutine } from '../../store/selectors';
import { getRoutineViewProgress } from '../../utils/routineView';
import { initRestAudioContext } from '../../utils/audioBeep';

interface RoutineExerciseListViewState {
  setCollapsedExerciseIds: Dispatch<SetStateAction<Set<string>>>;
}

export function useRoutineExerciseList(viewState: RoutineExerciseListViewState) {
  const routine = useAppStore(selectActiveRoutine);
  const session = useAppStore((state) =>
    routine ? state.activeSessions[routine.id] : undefined,
  );
  const subMode = useAppStore((state) => state.routineSubMode);
  const progress = useMemo(
    () => routine ? getRoutineViewProgress(routine, session?.completedSetIds) : null,
    [routine, session?.completedSetIds],
  );

  const handleToggleSetComplete = (
    setId: string,
    restSeconds: number,
    exerciseName: string,
    setNumber: number,
  ) => {
    if (!routine) return;
    const exIndex = routine.exercises.findIndex((exercise) =>
      exercise.sets.some((set) => set.id === setId),
    );
    const targetExercise = routine.exercises[exIndex];
    if (!targetExercise) return;

    const { activeSessions, startSession, toggleSetComplete, startRestTimer } = appStore.getState();
    const currentSession = activeSessions[routine.id];
    const wasCompleted = currentSession?.completedSetIds.includes(setId) ?? false;
    initRestAudioContext();
    if (!currentSession?.startTime) startSession(routine.id);
    toggleSetComplete(routine.id, setId);

    if (wasCompleted) {
      const { activeRestTimer, closeRestTimer } = appStore.getState();
      // Legacy timers lack stable set identity; never cancel one based on an editable set number.
      if (
        activeRestTimer?.routineId === routine.id &&
        activeRestTimer.exerciseId === targetExercise.id &&
        activeRestTimer.setId === setId
      ) {
        closeRestTimer();
      }
      return;
    }

    if (restSeconds > 0) {
      const now = Date.now();
      startRestTimer({
        routineId: routine.id,
        exerciseId: targetExercise.id,
        setId,
        initialSeconds: restSeconds,
        targetEndTime: now + restSeconds * 1000,
        exerciseName,
        setNumber,
        key: now,
      });
    }

    const willBeAllCompleted = targetExercise.sets.every(
      (set) => set.id === setId || currentSession?.completedSetIds.includes(set.id),
    );
    if (willBeAllCompleted) {
      viewState.setCollapsedExerciseIds((previous) => {
        const next = new Set(previous);
        next.add(targetExercise.id);
        const nextExercise = routine.exercises[exIndex + 1];
        if (nextExercise) next.delete(nextExercise.id);
        return next;
      });
    }
  };

  return {
    routine,
    session,
    subMode,
    completedSetIds: progress?.completedSetIds ?? EMPTY_SET,
    handleToggleSetComplete,
  };
}

const EMPTY_SET = new Set<string>();
