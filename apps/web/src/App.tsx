import { FormEvent, useMemo, useState } from 'react';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

type FormValues = {
  date: string;
  duration: string;
  notes: string;
};

type ValidationErrors = Partial<Record<keyof FormValues, string>>;

type SessionResponse = {
  id: string;
  date: string;
  duration: number;
  notes: string;
};

const initialFormValues: FormValues = {
  date: '',
  duration: '',
  notes: ''
};

export function validateWorkoutSessionForm(values: FormValues): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!values.date.trim()) {
    errors.date = 'Date is required';
  }

  const parsedDuration = Number(values.duration);
  if (!values.duration.trim()) {
    errors.duration = 'Duration is required';
  } else if (!Number.isInteger(parsedDuration) || parsedDuration < 1) {
    errors.duration = 'Duration must be a whole number greater than 0';
  }

  if (values.notes.length > 500) {
    errors.notes = 'Notes must be 500 characters or fewer';
  }

  return errors;
}

export function App() {
  const [formValues, setFormValues] = useState<FormValues>(initialFormValues);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdSession, setCreatedSession] = useState<SessionResponse | null>(null);

  const hasValidationErrors = useMemo(() => Object.keys(errors).length > 0, [errors]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationErrors = validateWorkoutSessionForm(formValues);
    setErrors(validationErrors);
    setSubmitError(null);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${apiBaseUrl}/workouts/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          date: formValues.date,
          duration: Number(formValues.duration),
          notes: formValues.notes
        })
      });

      if (!response.ok) {
        throw new Error('Unable to create workout session');
      }

      const payload = (await response.json()) as SessionResponse;
      setCreatedSession(payload);
      setFormValues(initialFormValues);
      setErrors({});
    } catch {
      setSubmitError('Failed to create workout session. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Workout Tracker</h1>
      <p>API base URL: {apiBaseUrl}</p>

      <section>
        <h2>Create workout session</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="session-date">Date</label>
            <input
              id="session-date"
              name="date"
              type="date"
              value={formValues.date}
              onChange={(event) => setFormValues((current) => ({ ...current, date: event.target.value }))}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'session-date-error' : undefined}
            />
            {errors.date ? (
              <p id="session-date-error" role="alert">
                {errors.date}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="session-duration">Duration (minutes)</label>
            <input
              id="session-duration"
              name="duration"
              type="number"
              min={1}
              step={1}
              value={formValues.duration}
              onChange={(event) => setFormValues((current) => ({ ...current, duration: event.target.value }))}
              aria-invalid={Boolean(errors.duration)}
              aria-describedby={errors.duration ? 'session-duration-error' : undefined}
            />
            {errors.duration ? (
              <p id="session-duration-error" role="alert">
                {errors.duration}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="session-notes">Notes</label>
            <textarea
              id="session-notes"
              name="notes"
              maxLength={500}
              value={formValues.notes}
              onChange={(event) => setFormValues((current) => ({ ...current, notes: event.target.value }))}
              aria-invalid={Boolean(errors.notes)}
              aria-describedby={errors.notes ? 'session-notes-error' : undefined}
            />
            {errors.notes ? (
              <p id="session-notes-error" role="alert">
                {errors.notes}
              </p>
            ) : null}
          </div>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create workout session'}
          </button>
        </form>

        {hasValidationErrors ? <p role="status">Please fix the validation errors above.</p> : null}
        {submitError ? <p role="alert">{submitError}</p> : null}
        {createdSession ? (
          <p role="status">
            Session created for {createdSession.date} ({createdSession.duration} min).
          </p>
        ) : null}
      </section>
    </main>
  );
}
