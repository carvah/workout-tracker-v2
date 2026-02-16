import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, validateWorkoutSessionForm } from './App';

describe('validateWorkoutSessionForm', () => {
  it('returns errors for missing required fields', () => {
    expect(validateWorkoutSessionForm({ date: '', duration: '', notes: '' })).toEqual({
      date: 'Date is required',
      duration: 'Duration is required'
    });
  });

  it('validates duration as positive integer', () => {
    expect(validateWorkoutSessionForm({ date: '2026-02-16', duration: '0', notes: '' })).toEqual({
      duration: 'Duration must be a whole number greater than 0'
    });

    expect(validateWorkoutSessionForm({ date: '2026-02-16', duration: '45', notes: '' })).toEqual({});
  });
});

describe('App history and exercise detail', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('renders workout history newest-first', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 'session-new',
          date: '2026-02-16T00:00:00.000Z',
          duration: 60,
          notes: null,
          exercises: []
        },
        {
          id: 'session-old',
          date: '2026-02-14T00:00:00.000Z',
          duration: 45,
          notes: null,
          exercises: []
        }
      ]
    } as Response);

    render(<App />);

    const historyHeading = await screen.findByRole('heading', { name: 'Workout history' });
    const historySection = historyHeading.closest('section');
    expect(historySection?.textContent).toContain('2026-02-16');
    expect(historySection?.textContent).toContain('2026-02-14');
    expect(historySection?.textContent?.indexOf('2026-02-16')).toBeLessThan(
      historySection?.textContent?.indexOf('2026-02-14') ?? Infinity
    );
  });

  it('shows last 5 performances for selected exercise', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);

      if (!init?.method && url.endsWith('/workouts/sessions')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 'session-1',
              date: '2026-02-16T00:00:00.000Z',
              duration: 60,
              notes: null,
              exercises: [{ id: 'exercise-1', name: 'Bench press', sets: [] }]
            }
          ]
        } as Response;
      }

      if (!init?.method && url.endsWith('/workouts/sessions/exercises/Bench%20press')) {
        return {
          ok: true,
          json: async () => ({
            exerciseName: 'Bench press',
            performances: [
              { setId: 's1', sessionId: 'a', sessionDate: '2026-02-16T00:00:00.000Z', exerciseId: 'e1', weight: 100, reps: 5 },
              { setId: 's2', sessionId: 'b', sessionDate: '2026-02-15T00:00:00.000Z', exerciseId: 'e2', weight: 95, reps: 6 },
              { setId: 's3', sessionId: 'c', sessionDate: '2026-02-14T00:00:00.000Z', exerciseId: 'e3', weight: 90, reps: 8 },
              { setId: 's4', sessionId: 'd', sessionDate: '2026-02-13T00:00:00.000Z', exerciseId: 'e4', weight: 85, reps: 8 },
              { setId: 's5', sessionId: 'e', sessionDate: '2026-02-12T00:00:00.000Z', exerciseId: 'e5', weight: 80, reps: 10 }
            ]
          })
        } as Response;
      }

      throw new Error(`Unexpected fetch call: ${url}`);
    });

    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'View Bench press performance' }));

    expect(await screen.findByText('1. 2026-02-16 · 100 kg × 5')).toBeTruthy();
    expect(screen.getByText('5. 2026-02-12 · 80 kg × 10')).toBeTruthy();
  });

  it('handles empty history and fewer-than-five performance items', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => []
    } as Response);

    render(<App />);

    expect(await screen.findByText('No workout history yet.')).toBeTruthy();

    cleanup();
    vi.restoreAllMocks();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);

      if (!init?.method && url.endsWith('/workouts/sessions')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 'session-1',
              date: '2026-02-16T00:00:00.000Z',
              duration: 60,
              notes: null,
              exercises: [{ id: 'exercise-1', name: 'Deadlift', sets: [] }]
            }
          ]
        } as Response;
      }

      if (!init?.method && url.endsWith('/workouts/sessions/exercises/Deadlift')) {
        return {
          ok: true,
          json: async () => ({
            exerciseName: 'Deadlift',
            performances: [
              { setId: 's1', sessionId: 'a', sessionDate: '2026-02-16T00:00:00.000Z', exerciseId: 'e1', weight: 140, reps: 5 },
              { setId: 's2', sessionId: 'b', sessionDate: '2026-02-11T00:00:00.000Z', exerciseId: 'e2', weight: 135, reps: 5 }
            ]
          })
        } as Response;
      }

      throw new Error(`Unexpected fetch call: ${url}`);
    });

    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'View Deadlift performance' }));

    expect(await screen.findByText('1. 2026-02-16 · 140 kg × 5')).toBeTruthy();
    expect(screen.getByText('2. 2026-02-11 · 135 kg × 5')).toBeTruthy();
  });
});
