import React, { isValidElement, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appStore } from '../src/store/appStore';
import { ExerciseCard } from '../src/components/ExerciseCard';
import { RoutineExerciseList } from '../src/components/routine/RoutineExerciseList';
import { findActiveRoutineExerciseId } from '../src/utils/routineView';
import type { ActiveRestTimer, Routine } from '../src/types';
import { resetAppStore, seedAppStore } from './store-test-utils';

vi.mock('react', async (importOriginal) => ({
  ...await importOriginal<typeof import('react')>(),
  useState: (value: unknown) => [value, vi.fn()],
  useMemo: (factory: () => unknown) => factory(),
}));
vi.mock('../src/store/appStore', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/store/appStore')>();
  return {
    ...real,
    useAppStore: (selector: (state: ReturnType<typeof real.appStore.getState>) => unknown) =>
      selector(real.appStore.getState()),
  };
});
vi.mock('../src/utils/audioBeep', () => ({ initRestAudioContext: vi.fn() }));

const routine: Routine = {
  id: 'routine',
  name: 'Rutina',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
  exercises: ['a', 'b'].map((id) => ({
    id,
    name: 'Press',
    sets: [1, 2].map((setNumber) => ({
      id: `${id}${setNumber}`, setNumber, reps: 8, weight: 20, restSeconds: 60,
    })),
  })),
};

type ElementProps = { children?: ReactNode; exerciseId?: string; id?: string; onClick?: () => void };

function findElement(
  node: unknown,
  predicate: (element: ReactElement<ElementProps>) => boolean,
): ReactElement<ElementProps> | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = findElement(child, predicate);
      if (match) return match;
    }
  } else if (isValidElement<ElementProps>(node)) {
    if (predicate(node)) return node;
    return findElement(node.props.children, predicate);
  }
  return undefined;
}

function toggle(exerciseId: string, setNumber: number) {
  const list = RoutineExerciseList({
    viewState: {
      collapsedExerciseIds: new Set(),
      setCollapsedExerciseIds: vi.fn(),
      onToggleCollapseExercise: vi.fn(),
    },
  });
  const card = findElement(list, (element) => element.type === ExerciseCard && element.props.exerciseId === exerciseId);
  expect(card).toBeDefined();
  const button = findElement(
    ExerciseCard(card!.props as React.ComponentProps<typeof ExerciseCard>),
    (element) => element.type === 'button' && element.props.id === `btn-toggle-set-${exerciseId}${setNumber}`,
  );
  expect(button).toBeDefined();
  button!.props.onClick!();
}

beforeEach(() => {
  resetAppStore();
  seedAppStore({ routines: [routine], activeRoutineId: routine.id, routineSubMode: 'execute' });
});

afterEach(resetAppStore);

describe('routine set completion rest', () => {
  it.each([false, true])('closes the right rest on undo (paused: %s)', (paused) => {
    toggle('a', 1);
    toggle('b', 1);
    if (paused) appStore.getState().pauseRestTimer();
    const timer = appStore.getState().activeRestTimer;
    expect(timer).toMatchObject({ exerciseId: 'b', setId: 'b1' });
    if (paused) expect(timer!.pausedRemainingMs).toBeGreaterThan(0);
    expect(findActiveRoutineExerciseId(routine, undefined, timer)).toBe('b');

    toggle('a', 1);
    expect(appStore.getState().activeRestTimer).toBe(timer);

    const closed = vi.fn();
    const unsubscribe = appStore.subscribe((state) => {
      if (!state.activeRestTimer) closed();
    });
    try {
      toggle('b', 1);
      expect(appStore.getState().activeRestTimer).toBeNull();
      expect(closed).toHaveBeenCalledOnce();
    } finally {
      unsubscribe();
    }
  });

  it('falls back to workout progress when a legacy name is ambiguous or an identified exercise was removed', () => {
    const session = { routineId: routine.id, startTime: 1, completedSetIds: ['b1'] };
    const legacyTimer = {
      routineId: routine.id, initialSeconds: 60, targetEndTime: Date.now() + 60_000, exerciseName: ' Press ',
    };
    expect(findActiveRoutineExerciseId(routine, session, legacyTimer)).toBe('b');
    const changedRoutine = {
      ...routine,
      exercises: [routine.exercises[0], { ...routine.exercises[1], name: 'Remo' }],
    };
    expect(findActiveRoutineExerciseId(changedRoutine, session, { ...legacyTimer, exerciseId: 'removed' })).toBe('b');
    expect(findActiveRoutineExerciseId(changedRoutine, session, legacyTimer)).toBe('a');
  });

  it('does not close a different set, routine, or an unidentified legacy rest', () => {
    toggle('a', 1);
    toggle('a', 2);
    const secondSetTimer = appStore.getState().activeRestTimer!;
    toggle('a', 1);
    expect(appStore.getState().activeRestTimer).toBe(secondSetTimer);

    const otherRoutineTimer = { ...secondSetTimer, routineId: 'other-routine' };
    appStore.getState().startRestTimer(otherRoutineTimer);
    toggle('a', 2);
    expect(appStore.getState().activeRestTimer).toBe(otherRoutineTimer);

    toggle('a', 2);
    const legacyTimer: ActiveRestTimer = {
      routineId: routine.id,
      initialSeconds: 60,
      targetEndTime: Date.now() + 60_000,
      exerciseName: 'Press',
      setNumber: 2,
    };
    appStore.getState().startRestTimer(legacyTimer);
    toggle('a', 2);
    expect(appStore.getState().activeRestTimer).toBe(legacyTimer);
  });
});
