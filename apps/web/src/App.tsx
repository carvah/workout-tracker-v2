import { FormEvent, useEffect, useMemo, useState } from 'react';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

type FormValues = {
  date: string;
  duration: string;
  notes: string;
};

type ValidationErrors = Partial<Record<keyof FormValues, string>>;

type ExerciseSet = {
  id: string;
  weight: number;
  reps: number;
};

type WorkoutExercise = {
  id: string;
  name: string;
  sets: ExerciseSet[];
};

type WorkoutSession = {
  id: string;
  date: string;
  duration: number;
  notes: string | null;
  exercises: WorkoutExercise[];
};

type ExercisePerformance = {
  setId: string;
  sessionId: string;
  sessionDate: string;
  exerciseId: string;
  weight: number;
  reps: number;
};

type ExerciseDetailResponse = {
  exerciseName: string;
  performances: ExercisePerformance[];
};

type CreatedExerciseResponse = {
  id: string;
  name: string;
  workoutSessionId: string;
};

type CreatedSetResponse = {
  id: string;
  weight: number;
  reps: number;
  workoutExerciseId: string;
};

type SetDraftValues = {
  weight: string;
  reps: string;
};

const initialFormValues: FormValues = {
  date: '',
  duration: '',
  notes: ''
};

const initialSetDraftValues: SetDraftValues = {
  weight: '',
  reps: ''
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

function formatSessionDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-CA');
}

export function App() {
  const [formValues, setFormValues] = useState<FormValues>(initialFormValues);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');

  const [exerciseName, setExerciseName] = useState('');
  const [exerciseError, setExerciseError] = useState<string | null>(null);
  const [setErrorsByExercise, setSetErrorsByExercise] = useState<Record<string, string>>({});
  const [setDrafts, setSetDrafts] = useState<Record<string, SetDraftValues>>({});

  const [selectedExerciseName, setSelectedExerciseName] = useState<string>('');
  const [exerciseDetail, setExerciseDetail] = useState<ExerciseDetailResponse | null>(null);
  const [exerciseDetailError, setExerciseDetailError] = useState<string | null>(null);
  const [isExerciseDetailLoading, setIsExerciseDetailLoading] = useState(false);

  const hasValidationErrors = useMemo(() => Object.keys(errors).length > 0, [errors]);

  const selectedSession = useMemo(
    () => sessions.find((session) => session.id === selectedSessionId) ?? null,
    [selectedSessionId, sessions]
  );

  useEffect(() => {
    async function loadSessions() {
      try {
        const response = await fetch(`${apiBaseUrl}/workouts/sessions`);
        if (!response.ok) {
          throw new Error('Unable to load sessions');
        }

        const payload = (await response.json()) as WorkoutSession[];
        setSessions(payload);
        setSelectedSessionId((current) => current || payload[0]?.id || '');
      } catch {
        setSessionError('Failed to load workout sessions.');
      }
    }

    void loadSessions();
  }, []);

  async function handleSelectExercise(exercise: WorkoutExercise) {
    setSelectedExerciseName(exercise.name);
    setExerciseDetailError(null);
    setExerciseDetail(null);
    setIsExerciseDetailLoading(true);

    try {
      const response = await fetch(
        `${apiBaseUrl}/workouts/sessions/exercises/${encodeURIComponent(exercise.name)}`
      );

      if (!response.ok) {
        throw new Error('Unable to load exercise details');
      }

      const payload = (await response.json()) as ExerciseDetailResponse;
      setExerciseDetail(payload);
    } catch {
      setExerciseDetailError('Failed to load exercise performance history.');
    } finally {
      setIsExerciseDetailLoading(false);
    }
  }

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

      const payload = (await response.json()) as WorkoutSession;
      const normalizedSession = {
        ...payload,
        exercises: payload.exercises ?? []
      };

      setSessions((current) => [normalizedSession, ...current]);
      setSelectedSessionId(payload.id);
      setFormValues(initialFormValues);
      setErrors({});
    } catch {
      setSubmitError('Failed to create workout session. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddExercise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedSession) {
      setExerciseError('Select a session first.');
      return;
    }

    if (!exerciseName.trim()) {
      setExerciseError('Exercise name is required.');
      return;
    }

    setExerciseError(null);

    try {
      const response = await fetch(`${apiBaseUrl}/workouts/sessions/${selectedSession.id}/exercises`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: exerciseName.trim() })
      });

      if (!response.ok) {
        throw new Error('Unable to create exercise');
      }

      const payload = (await response.json()) as CreatedExerciseResponse;

      setSessions((current) =>
        current.map((session) =>
          session.id === selectedSession.id
            ? {
                ...session,
                exercises: [...session.exercises, { id: payload.id, name: payload.name, sets: [] }]
              }
            : session
        )
      );

      setExerciseName('');
    } catch {
      setExerciseError('Failed to add exercise. Please try again.');
    }
  }

  async function handleAddSet(event: FormEvent<HTMLFormElement>, exerciseId: string) {
    event.preventDefault();

    const draft = setDrafts[exerciseId] ?? initialSetDraftValues;
    const weight = Number(draft.weight);
    const reps = Number(draft.reps);

    if (!Number.isFinite(weight) || weight <= 0 || !Number.isInteger(reps) || reps <= 0) {
      setSetErrorsByExercise((current) => ({
        ...current,
        [exerciseId]: 'Weight must be greater than 0 and reps must be a whole number greater than 0.'
      }));
      return;
    }

    setSetErrorsByExercise((current) => ({ ...current, [exerciseId]: '' }));

    try {
      const response = await fetch(`${apiBaseUrl}/workouts/sessions/exercises/${exerciseId}/sets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ weight, reps })
      });

      if (!response.ok) {
        throw new Error('Unable to add set');
      }

      const payload = (await response.json()) as CreatedSetResponse;

      setSessions((current) =>
        current.map((session) => ({
          ...session,
          exercises: session.exercises.map((exercise) =>
            exercise.id === payload.workoutExerciseId
              ? {
                  ...exercise,
                  sets: [...exercise.sets, { id: payload.id, weight: payload.weight, reps: payload.reps }]
                }
              : exercise
          )
        }))
      );

      setSetDrafts((current) => ({
        ...current,
        [exerciseId]: initialSetDraftValues
      }));
    } catch {
      setSetErrorsByExercise((current) => ({
        ...current,
        [exerciseId]: 'Failed to add set. Please try again.'
      }));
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
      </section>

      <section>
        <h2>Workout history</h2>

        {sessionError ? <p role="alert">{sessionError}</p> : null}

        {sessions.length === 0 ? <p>No workout history yet.</p> : null}

        {sessions.length > 0 ? (
          <ul>
            {sessions.map((session) => (
              <li key={session.id}>
                <p>
                  {formatSessionDate(session.date)} · {session.duration} min
                </p>
                {session.notes ? <p>{session.notes}</p> : null}

                {session.exercises.length > 0 ? (
                  <ul>
                    {session.exercises.map((exercise) => (
                      <li key={exercise.id}>
                        <button type="button" onClick={() => void handleSelectExercise(exercise)}>
                          View {exercise.name} performance
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No exercises in this workout.</p>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section>
        <h2>Exercise detail</h2>

        {selectedExerciseName ? <p>Selected exercise: {selectedExerciseName}</p> : null}
        {!selectedExerciseName ? <p>Select an exercise from history to view performance.</p> : null}
        {isExerciseDetailLoading ? <p>Loading exercise detail...</p> : null}
        {exerciseDetailError ? <p role="alert">{exerciseDetailError}</p> : null}

        {!isExerciseDetailLoading && !exerciseDetailError && exerciseDetail ? (
          exerciseDetail.performances.length > 0 ? (
            <ul>
              {exerciseDetail.performances.map((performance, index) => (
                <li key={performance.setId}>
                  {index + 1}. {formatSessionDate(performance.sessionDate)} · {performance.weight} kg × {performance.reps}
                </li>
              ))}
            </ul>
          ) : (
            <p>No performance data yet.</p>
          )
        ) : null}
      </section>

      <section>
        <h2>Session details</h2>

        {sessions.length > 0 ? (
          <label>
            Choose session
            <select
              aria-label="Choose session"
              value={selectedSessionId}
              onChange={(event) => setSelectedSessionId(event.target.value)}
            >
              {sessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {formatSessionDate(session.date)} · {session.duration} min
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <form onSubmit={handleAddExercise} noValidate>
          <label htmlFor="exercise-name">Exercise name</label>
          <input
            id="exercise-name"
            value={exerciseName}
            onChange={(event) => setExerciseName(event.target.value)}
            placeholder="e.g. Bench press"
          />
          <button type="submit" disabled={!selectedSessionId}>
            Add exercise
          </button>
        </form>

        {exerciseError ? <p role="alert">{exerciseError}</p> : null}

        {selectedSession?.exercises.length ? (
          <ul>
            {selectedSession.exercises.map((exercise) => {
              const draft = setDrafts[exercise.id] ?? initialSetDraftValues;

              return (
                <li key={exercise.id}>
                  <h3>{exercise.name}</h3>
                  <form onSubmit={(event) => void handleAddSet(event, exercise.id)} noValidate>
                    <label>
                      Weight
                      <input
                        aria-label={`Weight for ${exercise.name}`}
                        type="number"
                        step="0.5"
                        min="0"
                        value={draft.weight}
                        onChange={(event) =>
                          setSetDrafts((current) => ({
                            ...current,
                            [exercise.id]: {
                              ...draft,
                              weight: event.target.value
                            }
                          }))
                        }
                      />
                    </label>
                    <label>
                      Reps
                      <input
                        aria-label={`Reps for ${exercise.name}`}
                        type="number"
                        step="1"
                        min="1"
                        value={draft.reps}
                        onChange={(event) =>
                          setSetDrafts((current) => ({
                            ...current,
                            [exercise.id]: {
                              ...draft,
                              reps: event.target.value
                            }
                          }))
                        }
                      />
                    </label>
                    <button type="submit">Add set</button>
                  </form>

                  {setErrorsByExercise[exercise.id] ? <p role="alert">{setErrorsByExercise[exercise.id]}</p> : null}

                  {exercise.sets.length > 0 ? (
                    <ul>
                      {exercise.sets.map((set, index) => (
                        <li key={set.id}>
                          Set {index + 1}: {set.weight} kg × {set.reps}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No sets yet.</p>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p>No exercises for selected session.</p>
        )}
      </section>
    </main>
  );
}
