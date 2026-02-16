import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe('App exercise and set flow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('adds an exercise to the selected session and displays it', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);

      if (!init?.method && url.endsWith('/workouts/sessions')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 'session-1',
              date: '2026-02-16T00:00:00.000Z',
              duration: 60,
              notes: 'Leg day',
              exercises: []
            }
          ]
        } as Response;
      }

      if (init?.method === 'POST' && url.endsWith('/workouts/sessions/session-1/exercises')) {
        return {
          ok: true,
          json: async () => ({
            id: 'exercise-1',
            name: 'Bench press',
            workoutSessionId: 'session-1'
          })
        } as Response;
      }

      throw new Error(`Unexpected fetch call: ${url}`);
    });

    render(<App />);

    await screen.findByRole('combobox', { name: /choose session/i });

    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Bench press' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add exercise' }));

    expect(await screen.findByRole('heading', { name: 'Bench press' })).toBeTruthy();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/workouts/sessions/session-1/exercises'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('adds a set to an exercise and displays the saved set', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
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

      if (init?.method === 'POST' && url.endsWith('/workouts/sessions/exercises/exercise-1/sets')) {
        return {
          ok: true,
          json: async () => ({
            id: 'set-1',
            weight: 80,
            reps: 5,
            workoutExerciseId: 'exercise-1'
          })
        } as Response;
      }

      throw new Error(`Unexpected fetch call: ${url}`);
    });

    render(<App />);

    await screen.findByRole('heading', { name: 'Bench press' });

    fireEvent.change(screen.getByLabelText('Weight for Bench press'), { target: { value: '80' } });
    fireEvent.change(screen.getByLabelText('Reps for Bench press'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add set' }));

    expect(await screen.findByText('Set 1: 80 kg × 5')).toBeTruthy();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/workouts/sessions/exercises/exercise-1/sets'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('shows set validation error for invalid weight/reps', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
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
    } as Response);

    render(<App />);

    await screen.findByRole('heading', { name: 'Bench press' });

    fireEvent.change(screen.getByLabelText('Weight for Bench press'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Reps for Bench press'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add set' }));

    expect(
      await screen.findByText('Weight must be greater than 0 and reps must be a whole number greater than 0.')
    ).toBeTruthy();
  });
});
