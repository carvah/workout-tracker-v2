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

describe('App navigation and views', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('renders dashboard with workout history', async () => {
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

    // Dashboard should show by default
    const dashboardHeading = await screen.findByRole('heading', { name: '📊 Dashboard' });
    expect(dashboardHeading).toBeTruthy();
    
    // Should show sessions in quick history
    expect(await screen.findByText(/2026-02-16/)).toBeTruthy();
    expect(screen.getByText(/2026-02-14/)).toBeTruthy();
  });

  it('shows exercise details when viewing workouts tab', async () => {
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

    // Navigate to workouts tab
    fireEvent.click(await screen.findByRole('button', { name: '🏋️ Treinos' }));

    // Should show exercise button
    const exerciseButton = await screen.findByRole('button', { name: /Bench press/ });
    fireEvent.click(exerciseButton);

    // Should show performances
    expect(await screen.findByText(/2026-02-16/)).toBeTruthy();
  });

  it('handles empty history in dashboard', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => []
    } as Response);

    render(<App />);

    // Dashboard should render even with empty history
    const dashboardHeading = await screen.findByRole('heading', { name: '📊 Dashboard' });
    expect(dashboardHeading).toBeTruthy();
    
    // Should show "No workout history yet" message
    expect(await screen.findByText('No workout history yet.')).toBeTruthy();
  });

  it('switches between tabs', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      
      // Return empty data for all endpoints
      if (url.includes('/workouts/sessions')) {
        return { ok: true, json: async () => [] } as Response;
      }
      if (url.includes('/nutrition')) {
        return { ok: true, json: async () => ({ calories: 0, protein: 0, carbs: 0, fat: 0 }) } as Response;
      }
      if (url.includes('/training')) {
        return { ok: true, json: async () => [] } as Response;
      }
      if (url.includes('/users')) {
        return { ok: true, json: async () => [] } as Response;
      }
      if (url.includes('/dashboard')) {
        return { ok: true, json: async () => ({ totalWorkouts: 0, totalDuration: 0, avgWorkoutDuration: 0, currentStreak: 0, caloriesConsumed: 0, bodyweightChange: null }) } as Response;
      }
      
      return { ok: true, json: async () => [] } as Response;
    });

    render(<App />);

    // Default view is dashboard
    expect(await screen.findByRole('heading', { name: '📊 Dashboard' })).toBeTruthy();

    // Switch to workouts
    fireEvent.click(screen.getByRole('button', { name: '🏋️ Treinos' }));
    expect(await screen.findByRole('heading', { name: '🏋️ Treinos' })).toBeTruthy();

    // Switch to nutrition
    fireEvent.click(screen.getByRole('button', { name: '🍎 Nutrição' }));
    expect(await screen.findByRole('heading', { name: '🍎 Nutrição' })).toBeTruthy();

    // Switch to plans
    fireEvent.click(screen.getByRole('button', { name: '📋 Planos' }));
    expect(await screen.findByRole('heading', { name: '📋 Planos de Treino' })).toBeTruthy();

    // Switch to profile
    fireEvent.click(screen.getByRole('button', { name: '👤 Perfil' }));
    expect(await screen.findByRole('heading', { name: '👤 Perfil' })).toBeTruthy();
  });
});
