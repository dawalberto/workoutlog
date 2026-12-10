import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  EXERCISE_IMAGE_LIBRARY,
  EXERCISE_LIBRARY_PREFIX,
  exerciseImageLabel,
  exerciseLibrarySlug,
  filterExerciseImageOptions,
  resolveExerciseImageUrl,
} from '../src/utils/exerciseImages';

describe('exercise image library', () => {
  it('enumerates the bundled photos with stable keys, URLs, and labels', () => {
    expect(EXERCISE_IMAGE_LIBRARY.length).toBeGreaterThan(0);
    for (const option of EXERCISE_IMAGE_LIBRARY) {
      expect(option.value.startsWith(EXERCISE_LIBRARY_PREFIX)).toBe(true);
      expect(option.url).toBeTruthy();
      expect(option.label).toBeTruthy();
    }
    expect(EXERCISE_IMAGE_LIBRARY.map((option) => option.value)).toContain('library:back-squat');
  });

  it('makes all 60 catalog additions available without replacing saved image keys', () => {
    const catalog = readFileSync(new URL('../docs/exercise-image-catalog.md', import.meta.url), 'utf8');
    const sections = catalog.split(/^## /m).slice(1);
    expect(sections).toHaveLength(2);
    const additions = sections.flatMap((section) => {
      const slugs = [...section.matchAll(/^\d+\..+ \(`([a-z0-9-]+)`\)$/gm)].map((match) => match[1]);
      expect(slugs).toHaveLength(30);
      return slugs;
    });
    expect(new Set(additions).size).toBe(60);
    const legacy = [
      'back-squat', 'barbell-deadlift', 'cable-tricep-pushdown', 'calf-raises', 'clean-and-jerk',
      'dumbbell-bicep-curls', 'dumbbell-lateral-raises', 'dumbbell-romanian-deadlift',
      'dumbbell-shoulder-press', 'flat-bench-press', 'front-squat', 'glute-bridge', 'goblet-squat',
      'lat-pulldown', 'leg-extension', 'leg-press', 'push-ups', 'seated-cable-row', 'seated-leg-curl',
    ];
    expect(additions.some((slug) => legacy.includes(slug))).toBe(false);
    for (const slug of [...legacy, ...additions]) {
      expect(resolveExerciseImageUrl(`library:${slug}`)).toBeTruthy();
    }
  });

  it('sorts the library by Spanish label', () => {
    const labels = EXERCISE_IMAGE_LIBRARY.map((option) => option.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'es')));
  });

  it('gives shipped photos Spanish labels and humanizes unknown slugs', () => {
    expect(exerciseImageLabel('back-squat')).toBe('Sentadilla Trasera');
    expect(exerciseImageLabel('seated-cable-row')).toBe('Remo Sentado en Polea');
    expect(exerciseImageLabel('some-new_move')).toBe('Some New Move');
  });

  it('recognizes library keys and ignores URLs and empty values', () => {
    expect(exerciseLibrarySlug('library:back-squat')).toBe('back-squat');
    expect(exerciseLibrarySlug('library:   ')).toBeNull();
    expect(exerciseLibrarySlug('https://example.test/row.jpg')).toBeNull();
    expect(exerciseLibrarySlug('')).toBeNull();
    expect(exerciseLibrarySlug(undefined)).toBeNull();
  });

  it('resolves a library key to the current asset URL and passes URLs through', () => {
    const backSquat = EXERCISE_IMAGE_LIBRARY.find((option) => option.value === 'library:back-squat');

    expect(backSquat).toBeDefined();
    expect(resolveExerciseImageUrl('library:back-squat')).toBe(backSquat?.url);
    expect(resolveExerciseImageUrl('https://example.test/row.jpg')).toBe('https://example.test/row.jpg');
    expect(resolveExerciseImageUrl('')).toBe('');
    expect(resolveExerciseImageUrl(undefined)).toBe('');
    // A removed/broken library file resolves to empty so callers show the fallback.
    expect(resolveExerciseImageUrl('library:missing-image')).toBe('');
  });

  it('filters by Spanish label or English slug, ignoring case and accents', () => {
    const options = [
      { value: 'library:leg-press', url: '/leg.webp', label: 'Prensa de Piernas' },
      { value: 'library:push-ups', url: '/push.webp', label: 'Flexiones' },
      { value: 'library:lat-pulldown', url: '/lat.webp', label: 'Jalón al Pecho' },
    ];

    expect(filterExerciseImageOptions(options, 'PIE')).toEqual([options[0]]);
    expect(filterExerciseImageOptions(options, '  prensa ')).toEqual([options[0]]);
    expect(filterExerciseImageOptions(options, 'jalon')).toEqual([options[2]]);
    expect(filterExerciseImageOptions(options, '')).toEqual(options);
    expect(filterExerciseImageOptions(options, 'zzz')).toEqual([]);
  });

  it('finds Spanish labels by their English filename too', () => {
    const labels = (term: string) =>
      filterExerciseImageOptions(EXERCISE_IMAGE_LIBRARY, term).map((option) => option.label);

    expect(labels('pushup')).toContain('Flexiones');
    expect(labels('push up')).toContain('Flexiones');
    expect(labels('push-ups')).toContain('Flexiones');
    expect(labels('back squat')).toContain('Sentadilla Trasera');
    expect(labels('bench press')).toContain('Press de Banca Plano');
  });
});
