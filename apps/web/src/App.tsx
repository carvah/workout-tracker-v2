import { FormEvent, useEffect, useMemo, useState } from 'react';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

// Navigation types
type View = 'dashboard' | 'workouts' | 'nutrition' | 'plans' | 'profile';

// Workout types
type FormValues = { date: string; duration: string; notes: string };
type ValidationErrors = Partial<Record<keyof FormValues, string>>;
type ExerciseSet = { id: string; weight: number; reps: number };
type WorkoutExercise = { id: string; name: string; sets: ExerciseSet[] };
type WorkoutSession = { id: string; date: string; duration: number; notes: string | null; exercises: WorkoutExercise[] };
type ExercisePerformance = { setId: string; sessionId: string; sessionDate: string; exerciseId: string; weight: number; reps: number };
type ExerciseDetailResponse = { exerciseName: string; performances: ExercisePerformance[] };
type CreatedExerciseResponse = { id: string; name: string; workoutSessionId: string };
type CreatedSetResponse = { id: string; weight: number; reps: number; workoutExerciseId: string };
type SetDraftValues = { weight: string; reps: string };

// Dashboard types
type DashboardMetrics = { totalWorkouts: number; totalDuration: number; avgWorkoutDuration: number; currentStreak: number; caloriesConsumed: number; bodyweightChange: number | null };
type WeeklySummary = { workoutsThisWeek: number; workoutsLastWeek: number };
type ProgressData = { workoutsByWeek: { week: string; count: number; duration: number }[]; bodyweightHistory: { date: string; weight: number }[] };

// Profile types
type UserProfile = { id: string; heightCm: number; age: number; gender: string; activityLevel: string };
type BodyweightEntry = { id: string; weightKg: number; date: string; notes: string | null };

// Nutrition types
type FoodItem = { id: string; name: string; calories: number; protein: number; carbs: number; fat: number; servingSizeGrams: number };
type FoodLogEntry = { id: string; foodItemId: string; foodItem: FoodItem; mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK'; quantity: number; date: string };
type NutritionTarget = { id: string; calories: number; protein: number; carbs: number; fat: number; date: string };
type DailySummary = { date: string; calories: number; protein: number; carbs: number; fat: number; target?: NutritionTarget };

// Training types
type TrainingPlan = { id: string; name: string; description: string | null; isActive: boolean; days: PlanDay[] };
type PlanDay = { id: string; dayName: string; orderIndex: number; exercises: PlanDayExercise[] };
type PlanDayExercise = { id: string; exerciseName: string; sets: number; reps: string; orderIndex: number };

const initialFormValues: FormValues = { date: '', duration: '', notes: '' };
const initialSetDraftValues: SetDraftValues = { weight: '', reps: '' };

export function validateWorkoutSessionForm(values: FormValues): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!values.date.trim()) errors.date = 'Date is required';
  const parsedDuration = Number(values.duration);
  if (!values.duration.trim()) errors.duration = 'Duration is required';
  else if (!Number.isInteger(parsedDuration) || parsedDuration < 1) errors.duration = 'Duration must be a whole number greater than 0';
  if (values.notes.length > 500) errors.notes = 'Notes must be 500 characters or fewer';
  return errors;
}

function formatSessionDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-CA');
}

function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('pt-PT');
}

export function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');

  // Dashboard state
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [weeklySummary, setWeeklySummary] = useState<WeeklySummary | null>(null);
  const [progress, setProgress] = useState<ProgressData | null>(null);

  // Profile state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [bodyweightEntries, setBodyweightEntries] = useState<BodyweightEntry[]>([]);

  // Nutrition state
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [foodLog, setFoodLog] = useState<FoodLogEntry[]>([]);
  const [dailySummary, setDailySummary] = useState<DailySummary | null>(null);
  const [nutritionTarget, setNutritionTarget] = useState<NutritionTarget | null>(null);

  // Training plans state
  const [trainingPlans, setTrainingPlans] = useState<TrainingPlan[]>([]);
  const [activePlan, setActivePlan] = useState<TrainingPlan | null>(null);

  // Original workout state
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
  const selectedSession = useMemo(() => sessions.find((session) => session.id === selectedSessionId) ?? null, [selectedSessionId, sessions]);

  // Load all data on mount
  useEffect(() => { void loadDashboardData(); void loadProfile(); void loadFoodItems(); void loadTrainingPlans(); void loadSessions(); }, []);

  async function loadDashboardData() {
    try {
      const [metricsRes, weeklyRes, progressRes] = await Promise.all([
        fetch(`${apiBaseUrl}/dashboard/metrics?days=7`),
        fetch(`${apiBaseUrl}/dashboard/weekly-summary`),
        fetch(`${apiBaseUrl}/dashboard/progress`),
      ]);
      if (metricsRes.ok) setMetrics(await metricsRes.json() as DashboardMetrics);
      if (weeklyRes.ok) setWeeklySummary(await weeklyRes.json() as WeeklySummary);
      if (progressRes.ok) setProgress(await progressRes.json() as ProgressData);
    } catch { /* ignore */ }
  }

  async function loadProfile() {
    try {
      const [profileRes, weightRes] = await Promise.all([
        fetch(`${apiBaseUrl}/users/profile`),
        fetch(`${apiBaseUrl}/users/bodyweight?limit=30`),
      ]);
      if (profileRes.ok) setProfile(await profileRes.json() as UserProfile);
      if (weightRes.ok) setBodyweightEntries(await weightRes.json() as BodyweightEntry[]);
    } catch { /* ignore */ }
  }

  async function loadFoodItems() {
    try {
      const res = await fetch(`${apiBaseUrl}/nutrition/foods`);
      if (res.ok) setFoodItems(await res.json() as FoodItem[]);
      const targetRes = await fetch(`${apiBaseUrl}/nutrition/targets/current`);
      if (targetRes.ok) setNutritionTarget(await targetRes.json() as NutritionTarget);
      const summaryRes = await fetch(`${apiBaseUrl}/nutrition/summary`);
      if (summaryRes.ok) setDailySummary(await summaryRes.json() as DailySummary);
    } catch { /* ignore */ }
  }

  async function loadTrainingPlans() {
    try {
      const [plansRes, activeRes] = await Promise.all([
        fetch(`${apiBaseUrl}/training/plans`),
        fetch(`${apiBaseUrl}/training/plans/active`),
      ]);
      if (plansRes.ok) setTrainingPlans(await plansRes.json() as TrainingPlan[]);
      if (activeRes.ok) setActivePlan(await activeRes.json() as TrainingPlan);
    } catch { /* ignore */ }
  }

  async function loadSessions() {
    try {
      const response = await fetch(`${apiBaseUrl}/workouts/sessions`);
      if (!response.ok) throw new Error('Unable to load sessions');
      const payload = (await response.json()) as WorkoutSession[];
      setSessions(payload);
      setSelectedSessionId((current) => current || payload[0]?.id || '');
    } catch { setSessionError('Failed to load workout sessions.'); }
  }

  async function handleSelectExercise(exercise: WorkoutExercise) {
    setSelectedExerciseName(exercise.name);
    setExerciseDetailError(null);
    setExerciseDetail(null);
    setIsExerciseDetailLoading(true);
    try {
      const response = await fetch(`${apiBaseUrl}/workouts/sessions/exercises/${encodeURIComponent(exercise.name)}`);
      if (!response.ok) throw new Error('Unable to load exercise details');
      setExerciseDetail((await response.json()) as ExerciseDetailResponse);
    } catch { setExerciseDetailError('Failed to load exercise performance history.'); }
    finally { setIsExerciseDetailLoading(false); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateWorkoutSessionForm(formValues);
    setErrors(validationErrors);
    setSubmitError(null);
    if (Object.keys(validationErrors).length > 0) return;
    setIsSubmitting(true);
    try {
      const response = await fetch(`${apiBaseUrl}/workouts/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: formValues.date, duration: Number(formValues.duration), notes: formValues.notes })
      });
      if (!response.ok) throw new Error('Unable to create workout session');
      const payload = (await response.json()) as WorkoutSession;
      const normalizedSession = { ...payload, exercises: payload.exercises ?? [] };
      setSessions((current) => [normalizedSession, ...current]);
      setSelectedSessionId(payload.id);
      setFormValues(initialFormValues);
      setErrors({});
      void loadDashboardData();
    } catch { setSubmitError('Failed to create workout session. Please try again.'); }
    finally { setIsSubmitting(false); }
  }

  async function handleAddExercise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSession) { setExerciseError('Select a session first.'); return; }
    if (!exerciseName.trim()) { setExerciseError('Exercise name is required.'); return; }
    setExerciseError(null);
    try {
      const response = await fetch(`${apiBaseUrl}/workouts/sessions/${selectedSession.id}/exercises`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: exerciseName.trim() })
      });
      if (!response.ok) throw new Error('Unable to create exercise');
      const payload = (await response.json()) as CreatedExerciseResponse;
      setSessions((current) => current.map((session) => session.id === selectedSession.id
        ? { ...session, exercises: [...session.exercises, { id: payload.id, name: payload.name, sets: [] }] }
        : session));
      setExerciseName('');
    } catch { setExerciseError('Failed to add exercise. Please try again.'); }
  }

  async function handleAddSet(event: FormEvent<HTMLFormElement>, exerciseId: string) {
    event.preventDefault();
    const draft = setDrafts[exerciseId] ?? initialSetDraftValues;
    const weight = Number(draft.weight);
    const reps = Number(draft.reps);
    if (!Number.isFinite(weight) || weight <= 0 || !Number.isInteger(reps) || reps <= 0) {
      setSetErrorsByExercise((current) => ({ ...current, [exerciseId]: 'Weight must be greater than 0 and reps must be a whole number greater than 0.' }));
      return;
    }
    setSetErrorsByExercise((current) => ({ ...current, [exerciseId]: '' }));
    try {
      const response = await fetch(`${apiBaseUrl}/workouts/sessions/exercises/${exerciseId}/sets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weight, reps })
      });
      if (!response.ok) throw new Error('Unable to add set');
      const payload = (await response.json()) as CreatedSetResponse;
      setSessions((current) => current.map((session) => ({
        ...session,
        exercises: session.exercises.map((exercise) => exercise.id === payload.workoutExerciseId
          ? { ...exercise, sets: [...exercise.sets, { id: payload.id, weight: payload.weight, reps: payload.reps }] }
          : exercise)
      })));
      setSetDrafts((current) => ({ ...current, [exerciseId]: initialSetDraftValues }));
    } catch { setSetErrorsByExercise((current) => ({ ...current, [exerciseId]: 'Failed to add set. Please try again.' })); }
  }

  // Navigation
  const navButton = (view: View, label: string) => (
    <button
      key={view}
      onClick={() => setCurrentView(view)}
      style={{ fontWeight: currentView === view ? 'bold' : 'normal', marginRight: '10px' }}
    >
      {label}
    </button>
  );

  return (
    <main style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h1>💪 Workout Tracker V2</h1>
      <nav style={{ marginBottom: '20px', padding: '10px 0', borderBottom: '1px solid #ccc' }}>
        {navButton('dashboard', '📊 Dashboard')}
        {navButton('workouts', '🏋️ Treinos')}
        {navButton('nutrition', '🍎 Nutrição')}
        {navButton('plans', '📋 Planos')}
        {navButton('profile', '👤 Perfil')}
      </nav>

      {currentView === 'dashboard' && (
        <DashboardView 
          metrics={metrics} 
          weeklySummary={weeklySummary} 
          progress={progress} 
          sessions={sessions}
          exerciseDetail={exerciseDetail}
          exerciseDetailError={exerciseDetailError}
          isExerciseDetailLoading={isExerciseDetailLoading}
          onSelectExercise={handleSelectExercise}
        />
      )}
      {currentView === 'workouts' && (
        <WorkoutsView
          sessions={sessions} sessionError={sessionError} selectedSessionId={selectedSessionId} setSelectedSessionId={setSelectedSessionId}
          formValues={formValues} setFormValues={setFormValues} errors={errors} isSubmitting={isSubmitting} submitError={submitError}
          hasValidationErrors={hasValidationErrors} handleSubmit={handleSubmit} selectedSession={selectedSession}
          exerciseName={exerciseName} setExerciseName={setExerciseName} exerciseError={exerciseError} handleAddExercise={handleAddExercise}
          setDrafts={setDrafts} setErrorsByExercise={setSetErrorsByExercise} handleAddSet={handleAddSet} setErrorsByExerciseState={setSetErrorsByExercise}
          selectedExerciseName={selectedExerciseName} exerciseDetail={exerciseDetail} exerciseDetailError={exerciseDetailError}
          isExerciseDetailLoading={isExerciseDetailLoading} handleSelectExercise={handleSelectExercise}
        />
      )}
      {currentView === 'nutrition' && (
        <NutritionView foodItems={foodItems} dailySummary={dailySummary} nutritionTarget={nutritionTarget} onUpdate={loadFoodItems} />
      )}
      {currentView === 'plans' && (
        <PlansView plans={trainingPlans} activePlan={activePlan} onUpdate={loadTrainingPlans} />
      )}
      {currentView === 'profile' && (
        <ProfileView profile={profile} bodyweightEntries={bodyweightEntries} onUpdate={loadProfile} />
      )}
    </main>
  );
}

// Dashboard Component
function DashboardView({ metrics, weeklySummary, progress, sessions, exerciseDetail, exerciseDetailError, isExerciseDetailLoading, onSelectExercise }: {
  metrics: DashboardMetrics | null; weeklySummary: WeeklySummary | null; progress: ProgressData | null; sessions: WorkoutSession[];
  exerciseDetail: ExerciseDetailResponse | null; exerciseDetailError: string | null; isExerciseDetailLoading: boolean;
  onSelectExercise: (exercise: WorkoutExercise) => void;
}) {
  return (
    <section>
      <h2>📊 Dashboard</h2>
      
      {metrics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px', marginBottom: '20px' }}>
          <div style={{ padding: '15px', background: '#f0f0f0', borderRadius: '8px' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>Treinos (7d)</h3>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{metrics.totalWorkouts}</p>
          </div>
          <div style={{ padding: '15px', background: '#f0f0f0', borderRadius: '8px' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>Duração Total</h3>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{metrics.totalDuration}min</p>
          </div>
          <div style={{ padding: '15px', background: '#f0f0f0', borderRadius: '8px' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>Streak Atual</h3>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: metrics.currentStreak > 0 ? 'green' : 'inherit' }}>
              {metrics.currentStreak} 🔥
            </p>
          </div>
          <div style={{ padding: '15px', background: '#f0f0f0', borderRadius: '8px' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>Calorias (7d)</h3>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>{metrics?.caloriesConsumed?.toLocaleString?.() || 0}</p>
          </div>
        </div>
      )}

      {weeklySummary && (
        <div style={{ marginBottom: '20px', padding: '15px', background: '#e8f4f8', borderRadius: '8px' }}>
          <h3>Comparativo Semanal</h3>
          <p>Esta semana: <strong>{weeklySummary.workoutsThisWeek}</strong> treinos</p>
          <p>Semana passada: <strong>{weeklySummary.workoutsLastWeek}</strong> treinos</p>
          {weeklySummary.workoutsThisWeek > weeklySummary.workoutsLastWeek && (
            <p style={{ color: 'green' }}>↑ Melhor que a semana passada!</p>
          )}
        </div>
      )}

      {progress && progress.bodyweightHistory && progress.bodyweightHistory.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h3>📉 Evolução do Peso</h3>
          <div style={{ display: 'flex', gap: '10px', overflowX: 'auto' }}>
            {progress.bodyweightHistory.slice(-10).map((entry) => (
              <div key={entry.date} style={{ padding: '10px', background: '#f9f9f9', borderRadius: '4px', minWidth: '80px', textAlign: 'center' }}>
                <p style={{ margin: '0 0 5px 0', fontSize: '12px' }}>{formatDate(entry.date)}</p>
                <p style={{ margin: 0, fontWeight: 'bold' }}>{entry.weight}kg</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3>📝 Histórico Rápido</h3>
        {sessions.length === 0 ? (
          <p>No workout history yet.</p>
        ) : (
          sessions.slice(0, 5).map((session) => (
            <div key={session.id} style={{ padding: '10px', marginBottom: '8px', background: '#f5f5f5', borderRadius: '4px' }}>
              <strong>{formatSessionDate(session.date)}</strong> - {session.duration}min
              {session.exercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => onSelectExercise(ex)}
                  style={{ marginLeft: '5px', fontSize: '12px' }}
                >
                  View {ex.name} performance
                </button>
              ))}
            </div>
          ))
        )}
      </div>

      {(isExerciseDetailLoading || exerciseDetailError || exerciseDetail) && (
        <div style={{ marginTop: '20px', padding: '15px', background: '#f9f9f9', borderRadius: '8px' }}>
          <h3>Exercise Performance</h3>
          {isExerciseDetailLoading && <p>Carregando...</p>}
          {exerciseDetailError && <p style={{ color: 'red' }}>{exerciseDetailError}</p>}
          {exerciseDetail && (
            <div>
              <h4>{exerciseDetail.exerciseName}</h4>
              {exerciseDetail.performances.map((p, i) => (
                <div key={p.setId}>{i + 1}. {p.sessionDate.slice(0, 10)} · {p.weight} kg × {p.reps}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// Workouts Component (refactored original)
function WorkoutsView(props: any) {
  const { sessions, sessionError, selectedSessionId, setSelectedSessionId, formValues, setFormValues, errors, isSubmitting, submitError, hasValidationErrors, handleSubmit, selectedSession, exerciseName, setExerciseName, exerciseError, handleAddExercise, setDrafts, setErrorsByExercise, handleAddSet, setErrorsByExerciseState, selectedExerciseName, exerciseDetail, exerciseDetailError, isExerciseDetailLoading, handleSelectExercise } = props;
  
  return (
    <section>
      <h2>🏋️ Treinos</h2>
      
      <div style={{ marginBottom: '30px' }}>
        <h3>Novo Treino</h3>
        <form onSubmit={handleSubmit} noValidate>
          <div style={{ marginBottom: '10px' }}>
            <label>Data: </label>
            <input type="date" value={formValues.date} onChange={(e) => setFormValues((c: any) => ({ ...c, date: e.target.value }))} />
            {errors.date && <span style={{ color: 'red' }}>{errors.date}</span>}
          </div>
          <div style={{ marginBottom: '10px' }}>
            <label>Duração (min): </label>
            <input type="number" value={formValues.duration} onChange={(e) => setFormValues((c: any) => ({ ...c, duration: e.target.value }))} />
            {errors.duration && <span style={{ color: 'red' }}>{errors.duration}</span>}
          </div>
          <div style={{ marginBottom: '10px' }}>
            <label>Notas: </label>
            <textarea value={formValues.notes} onChange={(e) => setFormValues((c: any) => ({ ...c, notes: e.target.value }))} maxLength={500} />
          </div>
          <button type="submit" disabled={isSubmitting}>Criar Treino</button>
        </form>
        {submitError && <p style={{ color: 'red' }}>{submitError}</p>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div>
          <h3>Histórico</h3>
          {sessionError && <p style={{ color: 'red' }}>{sessionError}</p>}
          {sessions.map((session: WorkoutSession) => (
            <div key={session.id} style={{ padding: '10px', marginBottom: '8px', background: '#f5f5f5', borderRadius: '4px' }}>
              <strong>{formatSessionDate(session.date)}</strong> - {session.duration}min
              {session.exercises.map((ex: WorkoutExercise) => (
                <button key={ex.id} onClick={() => handleSelectExercise(ex)} style={{ marginLeft: '5px', fontSize: '12px' }}>
                  {ex.name}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div>
          <h3>Detalhes do Exercício</h3>
          {isExerciseDetailLoading && <p>Carregando...</p>}
          {exerciseDetailError && <p style={{ color: 'red' }}>{exerciseDetailError}</p>}
          {exerciseDetail && (
            <div>
              <h4>{exerciseDetail.exerciseName}</h4>
              {exerciseDetail.performances.map((p: any, i: number) => (
                <div key={p.setId}>{i + 1}. {formatDate(p.sessionDate)} - {p.weight}kg × {p.reps}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// Nutrition Component
function NutritionView({ foodItems, dailySummary, nutritionTarget, onUpdate }: { foodItems: FoodItem[]; dailySummary: DailySummary | null; nutritionTarget: NutritionTarget | null; onUpdate: () => void }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState('');
  const [mealType, setMealType] = useState<'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK'>('BREAKFAST');

  const filteredFoods = foodItems.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

  async function handleAddFood(e: FormEvent) {
    e.preventDefault();
    if (!selectedFood || !quantity) return;
    try {
      await fetch(`${apiBaseUrl}/nutrition/log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ foodItemId: selectedFood.id, mealType, quantity: Number(quantity) })
      });
      setSelectedFood(null);
      setQuantity('');
      onUpdate();
    } catch { /* ignore */ }
  }

  const caloriesProgress = dailySummary && nutritionTarget
    ? Math.round((dailySummary.calories / nutritionTarget.calories) * 100)
    : 0;

  return (
    <section>
      <h2>🍎 Nutrição</h2>

      {dailySummary && nutritionTarget && (
        <div style={{ padding: '15px', background: '#e8f5e9', borderRadius: '8px', marginBottom: '20px' }}>
          <h3>Resumo de Hoje</h3>
          <div style={{ display: 'flex', gap: '20px' }}>
            <div>Calorias: <strong>{dailySummary.calories}</strong> / {nutritionTarget.calories} ({caloriesProgress}%)</div>
            <div>Proteína: <strong>{(dailySummary.protein || 0).toFixed(1)}g</strong> / {nutritionTarget.protein}g</div>
            <div>Carbs: <strong>{(dailySummary.carbs || 0).toFixed(1)}g</strong></div>
            <div>Gordura: <strong>{(dailySummary.fat || 0).toFixed(1)}g</strong></div>
          </div>
          <div style={{ marginTop: '10px', height: '10px', background: '#ddd', borderRadius: '5px' }}>
            <div style={{ width: `${Math.min(caloriesProgress, 100)}%`, height: '100%', background: caloriesProgress > 100 ? '#f44336' : '#4caf50', borderRadius: '5px' }} />
          </div>
        </div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <h3>Adicionar Alimento</h3>
        <input type="text" placeholder="Pesquisar alimentos..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '8px', marginBottom: '10px' }} />
        
        {searchQuery && (
          <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid #ccc', marginBottom: '10px' }}>
            {filteredFoods.slice(0, 10).map(food => (
              <div key={food.id} onClick={() => setSelectedFood(food)} style={{ padding: '8px', cursor: 'pointer', background: selectedFood?.id === food.id ? '#e3f2fd' : 'white' }}>
                {food.name} ({food.calories} kcal / {food.servingSizeGrams}g)
              </div>
            ))}
          </div>
        )}

        {selectedFood && (
          <form onSubmit={handleAddFood}>
            <p>Selecionado: <strong>{selectedFood.name}</strong></p>
            <select value={mealType} onChange={(e) => setMealType(e.target.value as any)} style={{ marginRight: '10px' }}>
              <option value="BREAKFAST">Pequeno-almoço</option>
              <option value="LUNCH">Almoço</option>
              <option value="DINNER">Jantar</option>
              <option value="SNACK">Lanche</option>
            </select>
            <input type="number" placeholder="Quantidade (g)" value={quantity} onChange={(e) => setQuantity(e.target.value)} style={{ marginRight: '10px' }} />
            <button type="submit">Adicionar</button>
          </form>
        )}
      </div>
    </section>
  );
}

// Plans Component
function PlansView({ plans, activePlan, onUpdate }: { plans: TrainingPlan[]; activePlan: TrainingPlan | null; onUpdate: () => void }) {
  const [selectedPlan, setSelectedPlan] = useState<TrainingPlan | null>(null);

  async function activatePlan(planId: string) {
    try {
      await fetch(`${apiBaseUrl}/training/plans/${planId}/activate`, { method: 'POST' });
      onUpdate();
    } catch { /* ignore */ }
  }

  return (
    <section>
      <h2>📋 Planos de Treino</h2>

      {activePlan && (
        <div style={{ padding: '15px', background: '#e3f2fd', borderRadius: '8px', marginBottom: '20px' }}>
          <h3>📌 Plano Ativo: {activePlan.name}</h3>
          {activePlan.days.map(day => (
            <div key={day.id} style={{ marginTop: '10px' }}>
              <strong>{day.dayName}</strong>
              <ul>
                {day.exercises.map(ex => (
                  <li key={ex.id}>{ex.exerciseName} - {ex.sets} sets × {ex.reps}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <h3>Todos os Planos ({plans.length})</h3>
      {plans.map(plan => (
        <div key={plan.id} style={{ padding: '10px', marginBottom: '10px', background: '#f5f5f5', borderRadius: '4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>{plan.name}</strong>
            {plan.isActive ? <span style={{ color: 'green' }}>✓ Ativo</span> : (
              <button onClick={() => activatePlan(plan.id)}>Ativar</button>
            )}
          </div>
          <p style={{ margin: '5px 0', color: '#666' }}>{plan.description}</p>
          <p style={{ margin: 0, fontSize: '12px' }}>{plan.days.length} dias de treino</p>
        </div>
      ))}
    </section>
  );
}

// Profile Component
function ProfileView({ profile, bodyweightEntries, onUpdate }: { profile: UserProfile | null; bodyweightEntries: BodyweightEntry[]; onUpdate: () => void }) {
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState(profile?.heightCm?.toString() || '');
  const [age, setAge] = useState(profile?.age?.toString() || '');

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    try {
      await fetch(`${apiBaseUrl}/users/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ heightCm: Number(height), age: Number(age), gender: 'male', activityLevel: 'active' })
      });
      onUpdate();
    } catch { /* ignore */ }
  }

  async function addBodyweight(e: FormEvent) {
    e.preventDefault();
    if (!weight) return;
    try {
      await fetch(`${apiBaseUrl}/users/bodyweight`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weightKg: Number(weight), date: new Date().toISOString().split('T')[0] })
      });
      setWeight('');
      onUpdate();
    } catch { /* ignore */ }
  }

  return (
    <section>
      <h2>👤 Perfil</h2>

      <div style={{ marginBottom: '20px', padding: '15px', background: '#f5f5f5', borderRadius: '8px' }}>
        <h3>Dados Pessoais</h3>
        <form onSubmit={saveProfile}>
          <div style={{ marginBottom: '10px' }}>
            <label>Altura (cm): </label>
            <input type="number" value={height} onChange={(e) => setHeight(e.target.value)} />
          </div>
          <div style={{ marginBottom: '10px' }}>
            <label>Idade: </label>
            <input type="number" value={age} onChange={(e) => setAge(e.target.value)} />
          </div>
          <button type="submit">Guardar</button>
        </form>
      </div>

      <div style={{ marginBottom: '20px', padding: '15px', background: '#f5f5f5', borderRadius: '8px' }}>
        <h3>Registar Peso</h3>
        <form onSubmit={addBodyweight}>
          <input type="number" step="0.1" placeholder="Peso (kg)" value={weight} onChange={(e) => setWeight(e.target.value)} style={{ marginRight: '10px' }} />
          <button type="submit">Adicionar</button>
        </form>
      </div>

      <div>
        <h3>Histórico de Peso</h3>
        {bodyweightEntries.slice(0, 10).map(entry => (
          <div key={entry.id} style={{ padding: '8px', marginBottom: '5px', background: '#f9f9f9', borderRadius: '4px' }}>
            <strong>{formatDate(entry.date)}</strong>: {entry.weightKg}kg
            {entry.notes && <span style={{ color: '#666', marginLeft: '10px' }}>({entry.notes})</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
