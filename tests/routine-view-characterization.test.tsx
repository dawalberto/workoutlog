import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Routine } from '../src/types';
import type { AppState } from '../src/store/appStore';
import { RoutineView } from '../src/components/RoutineView';
import { appStore } from '../src/store/appStore';
import { exerciseDurationConfiguration } from '../src/utils/exerciseDuration';
import {
  resetAppStore,
  seedAppStore,
  useCurrentStateAsServerSnapshot,
} from './store-test-utils';

vi.mock('../src/hooks/useWorkoutTimer', () => ({ useWorkoutTimer: () => 123 }));

const routine: Routine = {
  id: 'routine',
  name: 'Rutina de prueba',
  notes: 'Objetivo de fuerza',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  exercises: [
    {
      id: 'exercise-press',
      name: 'Press de Banca',
      category: 'Pecho',
      notes: 'Controlar el descenso',
      sets: [
        { id: 'press-set-1', setNumber: 1, reps: 8, weight: 60, restSeconds: 90 },
        { id: 'press-set-2', setNumber: 2, reps: 8, weight: 60, restSeconds: 90 },
      ],
    },
    {
      id: 'exercise-row',
      name: 'Remo con Barra',
      category: 'Espalda',
      sets: [
        { id: 'row-set-1', setNumber: 1, reps: 10, weight: 45, restSeconds: 75 },
        { id: 'row-set-2', setNumber: 2, reps: 10, weight: 45, restSeconds: 75 },
      ],
    },
  ],
};

beforeEach(() => {
  resetAppStore();
  seedAppStore({
    routines: [routine],
    activeRoutineId: routine.id,
    routineSubMode: 'edit',
    catalog: [],
    rmLogs: [],
    exerciseDiary: [],
    activeSessions: {},
    openExerciseDiary: undefined as unknown as AppState['openExerciseDiary'],
  });
  useCurrentStateAsServerSnapshot();
});

afterEach(() => {
  resetAppStore();
});

describe('RoutineView characterization', () => {
  it('preserves edit mode markup', () => {
    const html = renderToStaticMarkup(<RoutineView />);

    expect(html).toContain('id="routine-name-input"');
    expect(html).toContain('id="routine-notes-input"');
    expect(html).toContain('Rutina de prueba');
    expect(html).toContain('aria-label="Copiar rutina al portapapeles"');
    expect(html).toContain('Compartir rutina');
  });

  it('shows where each displayed estimate came from', () => {
    const press = routine.exercises[0];
    seedAppStore({
      workoutHistory: Array.from({ length: 3 }, (_, index) => ({
        id: `workout-${index}`, completedAt: '2026-01-03T00:00:00.000Z',
        routineId: routine.id, routineName: routine.name,
        startTime: 0, endTime: 180_000, durationSeconds: 180,
        completedSetsCount: 2, totalSetsCount: 4, completionPercentage: 50,
        exercisesSummary: [{
          name: press.name, totalSets: 2, completedSets: 2,
          durationMeasurement: {
            exerciseId: press.id,
            configuration: exerciseDurationConfiguration(press),
            durationSeconds: 180,
          },
        }],
      })),
    });

    const html = renderToStaticMarkup(<RoutineView />);
    expect(html).toContain('Historial, series y descansos');
    expect(html).toContain('Según tu historial');
    expect(html).toContain('Según series y descansos');
    expect(html).toContain('~3m 32s');
  });

  it('preserves active-workout markup with partial progress', () => {
    seedAppStore({
      routineSubMode: 'execute',
      activeSessions: {
        [routine.id]: {
          routineId: routine.id,
          startTime: 1767225600000,
          completedSetIds: ['press-set-1'],
        },
      },
    });

    const html = renderToStaticMarkup(<RoutineView />);

    expect(html).toContain('Modo Entrenamiento');
    expect(html).toContain('Progreso:');
    expect(html).toContain('1</strong> de 4 series completadas');
    expect(html).toContain('aria-label="Copiar rutina al portapapeles"');
    expect(html).toContain('Compartir rutina');
  });
});
