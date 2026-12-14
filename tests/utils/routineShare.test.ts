import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/types';
import { formatRoutineForSharing } from '../../src/utils/routineShare';

const exercise: Exercise = {
  id: 'squat',
  name: 'Sentadillas',
  sets: [
    { id: 'set-1', setNumber: 1, reps: 5, weight: 60, restSeconds: 120 },
    { id: 'set-2', setNumber: 2, reps: 5, weight: 60, restSeconds: 120 },
    { id: 'set-3', setNumber: 3, reps: 5, weight: 60, restSeconds: 120 },
  ],
};

describe('formatRoutineForSharing', () => {
  it('includes the configured weight unit and compacts matching sets', () => {
    expect(formatRoutineForSharing('Pierna', [exercise], 'kg'))
      .toBe('Pierna\n• Sentadillas: 3×5 · 60 kg · descanso 2 min');
    expect(formatRoutineForSharing('Pierna', [exercise], 'lb'))
      .toContain('3×5 · 60 lb · descanso 2 min');
  });

  it('lists per-set weights and repetitions when they vary', () => {
    const variedExercise: Exercise = {
      ...exercise,
      sets: [
        { id: 'set-1', setNumber: 1, reps: 8, weight: 60, restSeconds: 90 },
        { id: 'set-2', setNumber: 2, reps: 6, weight: 62.5, restSeconds: 90 },
        { id: 'set-3', setNumber: 3, reps: 4, weight: 65, restSeconds: 120 },
      ],
    };

    expect(formatRoutineForSharing('Pierna', [variedExercise], 'kg'))
      .toBe('Pierna\n• Sentadillas: 3×8/6/4 · 60/62,5/65 kg · descanso 90 s/2 min');
  });
});
