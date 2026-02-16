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

describe('App create workout session flow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('shows validation feedback when form is invalid', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /create workout session/i }));

    expect(await screen.findByText('Date is required')).toBeTruthy();
    expect(await screen.findByText('Duration is required')).toBeTruthy();
    expect(screen.getByText('Please fix the validation errors above.')).toBeTruthy();
  });

  it('submits valid form and shows created session feedback', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'session-1',
        date: '2026-02-16',
        duration: 60,
        notes: 'Leg day'
      })
    } as Response);

    render(<App />);

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-02-16' } });
    fireEvent.change(screen.getByLabelText('Duration (minutes)'), { target: { value: '60' } });
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'Leg day' } });

    fireEvent.click(screen.getByRole('button', { name: /create workout session/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledOnce();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/workouts/sessions'),
      expect.objectContaining({ method: 'POST' })
    );

    expect(await screen.findByText('Session created for 2026-02-16 (60 min).')).toBeTruthy();
  });

  it('shows API error message when request fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false } as Response);

    render(<App />);

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-02-16' } });
    fireEvent.change(screen.getByLabelText('Duration (minutes)'), { target: { value: '45' } });

    fireEvent.click(screen.getByRole('button', { name: /create workout session/i }));

    expect(await screen.findByText('Failed to create workout session. Please try again.')).toBeTruthy();
  });
});
