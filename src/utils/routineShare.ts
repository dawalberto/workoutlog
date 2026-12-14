import type { Exercise } from '../types';
import type { WeightUnit } from './preferences';
import { formatWeightInput } from './weightInput';

function formatRest(seconds: number): string {
  return seconds >= 60 && seconds % 60 === 0
    ? `${seconds / 60} min`
    : `${seconds} s`;
}

export function formatRoutineForSharing(
  name: string,
  exercises: Exercise[],
  weightUnit: WeightUnit,
): string {
  const lines = exercises.map((exercise) => {
    const setReps = exercise.sets.map((set) => String(set.reps));
    const reps = setReps.every((value) => value === setReps[0])
      ? setReps[0]
      : setReps.join('/');
    const setWeights = exercise.sets.map((set) => formatWeightInput(Number(set.weight) || 0));
    const weights = setWeights.every((value) => value === setWeights[0])
      ? setWeights[0]
      : setWeights.join('/');
    const restValues = [...new Set(exercise.sets.map((set) => Number(set.restSeconds) || 0))];
    const rest = restValues.map(formatRest).join('/');
    const optionalLabel = exercise.isOptional ? ' (opcional)' : '';
    const prescription = exercise.sets.length > 0
      ? `${exercise.sets.length}×${reps} · ${weights} ${weightUnit}${rest ? ` · descanso ${rest}` : ''}`
      : 'sin series configuradas';

    return `• ${exercise.name}${optionalLabel}: ${prescription}`;
  });

  return [name, ...lines].join('\n');
}
