import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function createApp(sqlitePath: string): Promise<INestApplication> {
  process.env.SQLITE_DB_PATH = sqlitePath;
  vi.resetModules();
  const { AppModule } = await import('../app.module');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(
    new (await import('@nestjs/common')).ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true
    })
  );
  await app.init();
  return app;
}

describe('Workout sessions API', () => {
  const createdTmpDirs: string[] = [];

  afterEach(() => {
    delete process.env.SQLITE_DB_PATH;
    for (const dir of createdTmpDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('creates workout session and persists it across app restart', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app1 = await createApp(dbPath);

    const createResponse = await request(app1.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-16T09:30:00.000Z', duration: 50, notes: 'Leg day' })
      .expect(201);

    expect(createResponse.body).toMatchObject({
      id: expect.any(String),
      duration: 50,
      notes: 'Leg day'
    });

    await app1.close();

    const app2 = await createApp(dbPath);

    const listResponse = await request(app2.getHttpServer())
      .get('/workouts/sessions')
      .expect(200);

    expect(Array.isArray(listResponse.body)).toBe(true);
    expect(listResponse.body).toHaveLength(1);
    expect(listResponse.body[0]).toMatchObject({
      id: createResponse.body.id,
      duration: 50,
      notes: 'Leg day'
    });

    await app2.close();
  });

  it('returns 400 validation details for invalid payload', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    const response = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: 'invalid-date', duration: 0, notes: 42 })
      .expect(400);

    expect(response.body.message).toEqual(
      expect.arrayContaining([
        'date must be a valid ISO 8601 date string',
        'duration must be at least 1 minute',
        'notes must be a string'
      ])
    );

    await app.close();
  });

  it('adds exercise to an existing workout session', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    const createSession = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-16T10:00:00.000Z', duration: 60, notes: 'Upper body' })
      .expect(201);

    const addExercise = await request(app.getHttpServer())
      .post(`/workouts/sessions/${createSession.body.id}/exercises`)
      .send({ name: 'Bench Press' })
      .expect(201);

    expect(addExercise.body).toMatchObject({
      id: expect.any(String),
      name: 'Bench Press',
      workoutSessionId: createSession.body.id
    });

    const listSessions = await request(app.getHttpServer()).get('/workouts/sessions').expect(200);
    expect(listSessions.body[0].id).toBe(createSession.body.id);
    expect(listSessions.body[0].exercises).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: addExercise.body.id,
          name: 'Bench Press'
        })
      ])
    );

    await app.close();
  });

  it('returns 404 when adding exercise to a missing session', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    await request(app.getHttpServer())
      .post('/workouts/sessions/non-existent-session/exercises')
      .send({ name: 'Squat' })
      .expect(404);

    await app.close();
  });

  it('adds set to an existing exercise', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    const createSession = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-16T11:00:00.000Z', duration: 45, notes: 'Push day' })
      .expect(201);

    const addExercise = await request(app.getHttpServer())
      .post(`/workouts/sessions/${createSession.body.id}/exercises`)
      .send({ name: 'Overhead Press' })
      .expect(201);

    const addSet = await request(app.getHttpServer())
      .post(`/workouts/sessions/exercises/${addExercise.body.id}/sets`)
      .send({ weight: 40, reps: 8 })
      .expect(201);

    expect(addSet.body).toMatchObject({
      id: expect.any(String),
      weight: 40,
      reps: 8,
      workoutExerciseId: addExercise.body.id
    });

    const listSessions = await request(app.getHttpServer()).get('/workouts/sessions').expect(200);
    expect(listSessions.body[0].exercises).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: addExercise.body.id,
          sets: expect.arrayContaining([
            expect.objectContaining({ id: addSet.body.id, weight: 40, reps: 8 })
          ])
        })
      ])
    );

    await app.close();
  });

  it('returns 400 validation details for invalid set payload', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    const createSession = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-16T11:30:00.000Z', duration: 40, notes: 'Arms' })
      .expect(201);

    const addExercise = await request(app.getHttpServer())
      .post(`/workouts/sessions/${createSession.body.id}/exercises`)
      .send({ name: 'Bicep Curl' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post(`/workouts/sessions/exercises/${addExercise.body.id}/sets`)
      .send({ weight: -5, reps: 0 })
      .expect(400);

    expect(response.body.message).toEqual(
      expect.arrayContaining(['weight must be greater than 0', 'reps must be at least 1'])
    );

    await app.close();
  });

  it('returns 404 when adding set to a missing exercise', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    await request(app.getHttpServer())
      .post('/workouts/sessions/exercises/non-existent-exercise/sets')
      .send({ weight: 50, reps: 5 })
      .expect(404);

    await app.close();
  });

  it('lists workout history newest-first with deterministic tie-breaker', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    const older = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-10T08:00:00.000Z', duration: 30, notes: 'Older' })
      .expect(201);

    const sameDateA = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-12T08:00:00.000Z', duration: 35, notes: 'Same date A' })
      .expect(201);

    const sameDateB = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-12T08:00:00.000Z', duration: 40, notes: 'Same date B' })
      .expect(201);

    const newest = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-15T08:00:00.000Z', duration: 45, notes: 'Newest' })
      .expect(201);

    const history = await request(app.getHttpServer()).get('/workouts/sessions').expect(200);

    expect(history.body).toHaveLength(4);
    expect(history.body[0].id).toBe(newest.body.id);
    expect(history.body[3].id).toBe(older.body.id);

    const sameDateIdsFromApi = history.body
      .filter((session: { date: string }) => session.date === '2026-02-12T08:00:00.000Z')
      .map((session: { id: string }) => session.id);

    const expectedTieOrder = [sameDateA.body.id, sameDateB.body.id].sort((a, b) => b.localeCompare(a));
    expect(sameDateIdsFromApi).toEqual(expectedTieOrder);

    await app.close();
  });

  it('returns exactly last 5 performances for an exercise name in reverse-chronological order', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    const expectedInOrder: Array<{ weight: number; reps: number; date: string }> = [];

    for (let day = 1; day <= 6; day += 1) {
      const date = `2026-02-0${day}T07:00:00.000Z`;

      const session = await request(app.getHttpServer())
        .post('/workouts/sessions')
        .send({ date, duration: 50, notes: `Push ${day}` })
        .expect(201);

      const exercise = await request(app.getHttpServer())
        .post(`/workouts/sessions/${session.body.id}/exercises`)
        .send({ name: 'Bench Press' })
        .expect(201);

      const set = await request(app.getHttpServer())
        .post(`/workouts/sessions/exercises/${exercise.body.id}/sets`)
        .send({ weight: 60 + day, reps: 10 - day })
        .expect(201);

      expect(set.body.id).toEqual(expect.any(String));
      expectedInOrder.unshift({ weight: 60 + day, reps: 10 - day, date });
    }

    const detail = await request(app.getHttpServer())
      .get('/workouts/sessions/exercises/Bench%20Press')
      .expect(200);

    expect(detail.body.exerciseName).toBe('Bench Press');
    expect(detail.body.performances).toHaveLength(5);
    expect(detail.body.performances.map((p: { weight: number }) => p.weight)).toEqual(
      expectedInOrder.slice(0, 5).map((p) => p.weight)
    );
    expect(detail.body.performances.map((p: { reps: number }) => p.reps)).toEqual(
      expectedInOrder.slice(0, 5).map((p) => p.reps)
    );

    await app.close();
  });

  it('returns all performances when fewer than 5 exist for an exercise', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
    createdTmpDirs.push(tempDir);
    const dbPath = join(tempDir, 'sessions.sqlite');

    const app = await createApp(dbPath);

    const session = await request(app.getHttpServer())
      .post('/workouts/sessions')
      .send({ date: '2026-02-16T12:00:00.000Z', duration: 55, notes: 'Legs' })
      .expect(201);

    const exercise = await request(app.getHttpServer())
      .post(`/workouts/sessions/${session.body.id}/exercises`)
      .send({ name: 'Squat' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/workouts/sessions/exercises/${exercise.body.id}/sets`)
      .send({ weight: 90, reps: 5 })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/workouts/sessions/exercises/${exercise.body.id}/sets`)
      .send({ weight: 95, reps: 4 })
      .expect(201);

    const detail = await request(app.getHttpServer()).get('/workouts/sessions/exercises/Squat').expect(200);

    expect(detail.body.exerciseName).toBe('Squat');
    expect(detail.body.performances).toHaveLength(2);

    await app.close();
  });
});
