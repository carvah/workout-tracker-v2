const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export function App() {
  return (
    <main>
      <h1>Workout Tracker</h1>
      <p>API base URL: {apiBaseUrl}</p>
    </main>
  );
}
