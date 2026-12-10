import { displayedWeightUnit, t } from './i18n';
import { Exercise, Routine, WorkoutSet } from '../types';
import { averageExerciseDuration, type ExerciseDurationMeasurement } from './exerciseDuration';

/**
 * Calculates estimated active work time in seconds for a set based on repetitions.
 * Assuming average 4 seconds per rep (2s eccentric, 1s pause/concentric).
 */
export function getSetActiveTimeSeconds(reps: number | string): number {
  const num = Number(reps) || 0;
  if (num <= 0) return 20;
  return Math.max(15, num * 4);
}

/**
 * Calculates estimated total duration for a single set including rest time.
 */
export function getSetTotalSeconds(set: WorkoutSet): number {
  const activeTime = getSetActiveTimeSeconds(set.reps);
  const restTime = Number(set.restSeconds) || 0;
  return activeTime + restTime;
}

export interface DurationEstimate {
  seconds: number;
  source: 'history' | 'formula' | 'mixed';
}

/** Estimate the full exercise without asking the athlete to start a timer. */
export function getExerciseDurationEstimate(exercise: Exercise, routineId?: string, measurements: readonly ExerciseDurationMeasurement[] = []): DurationEstimate {
  const firstSet = exercise.sets[0];
  if (!firstSet) return { seconds: 0, source: 'formula' };

  const average = routineId ? averageExerciseDuration(routineId, exercise, measurements) : null;
  if (average !== null) {
    // Stored timings start when the first set is checked off, not when it starts.
    return { seconds: average + getSetActiveTimeSeconds(firstSet.reps), source: 'history' };
  }

  return { seconds: exercise.sets.reduce((sum, set) => sum + getSetTotalSeconds(set), 0), source: 'formula' };
}

/** Sum exercise estimates and allow 60 seconds between exercises. */
export function getRoutineDurationEstimate(routine: Routine, measurements: readonly ExerciseDurationMeasurement[] = []): DurationEstimate {
  let seconds = Math.max(0, routine.exercises.length - 1) * 60;
  let hasHistory = false;
  let hasFormula = false;
  for (const exercise of routine.exercises) {
    const estimate = getExerciseDurationEstimate(exercise, routine.id, measurements);
    seconds += estimate.seconds;
    if (estimate.source === 'history') hasHistory = true;
    if (estimate.source === 'formula' && estimate.seconds > 0) hasFormula = true;
  }
  return { seconds, source: hasHistory ? (hasFormula ? 'mixed' : 'history') : 'formula' };
}

export function getDurationEstimateSourceLabel(source: DurationEstimate['source']): string {
  if (source === 'history') return t("Según tu historial");
  if (source === 'mixed') return t("Historial, series y descansos");
  return t("Según series y descansos");
}

/**
 * Formats a duration in seconds into a friendly human-readable format.
 * Examples: "45s", "1m 30s", "48 min", "1h 15m"
 */
export function formatSecondsToTime(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return '0s';
  totalSeconds = Math.round(totalSeconds);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    if (seconds === 0) return `${minutes} min`;
    return `${minutes}m ${seconds}s`;
  }

  return `${seconds}s`;
}

/**
 * Formats seconds into clock style MM:SS (e.g. for rest timers).
 */
export function formatStopwatch(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Formats seconds into clock style MM:SS or HH:MM:SS for workout timers.
 */
export function formatWorkoutDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Formats duration into full detailed string in Spanish: e.g. "45 min 20 s" or "1 h 12 min 05 s".
 */
export function formatDetailedDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0 s';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs} h`);
  if (mins > 0) parts.push(`${mins} min`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs.toString().padStart(mins > 0 || hrs > 0 ? 2 : 1, '0')} s`);

  return parts.join(' ');
}

/**
 * Formats sets into summary badge text: e.g. "4s x 5r · 100kg - 3:00⏱️"
 */
export function formatExerciseSummary(sets?: WorkoutSet[]): string {
  if (!sets || sets.length === 0) return '';

  const setsCount = `${sets.length}s`;

  // Reps
  const repsArr = sets.map((s) => Number(s.reps) || 0);
  const minReps = Math.min(...repsArr);
  const maxReps = Math.max(...repsArr);
  const repsStr = minReps === maxReps ? `${minReps}r` : `${minReps}-${maxReps}r`;

  // Weight
  const weightArr = sets.map((s) => Number(s.weight) || 0);
  const minWeight = Math.min(...weightArr);
  const maxWeight = Math.max(...weightArr);
  const weightStr = minWeight === maxWeight ? `${minWeight}${displayedWeightUnit()}` : `${minWeight}-${maxWeight}${displayedWeightUnit()}`;

  // Rest
  const restArr = sets.map((s) => Number(s.restSeconds) || 0);
  const minRest = Math.min(...restArr);
  const maxRest = Math.max(...restArr);

  const formatRestTime = (sec: number) => {
    if (sec <= 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const restStr = minRest === maxRest
    ? `${formatRestTime(minRest)}⏱️`
    : `${formatRestTime(minRest)}-${formatRestTime(maxRest)}⏱️`;

  return `${setsCount} x ${repsStr} · ${weightStr} - ${restStr}`;
}

