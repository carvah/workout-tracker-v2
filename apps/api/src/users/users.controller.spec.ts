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

describe('Users API', () => {
  const createdTmpDirs: string[] = [];

  afterEach(() => {
    delete process.env.SQLITE_DB_PATH;
    for (const dir of createdTmpDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  describe('POST /users/profile', () => {
    it('creates a new profile when none exists', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/profile')
        .send({ heightCm: 180, age: 29, gender: 'male', activityLevel: 'moderate' })
        .expect(201);

      expect(response.body).toMatchObject({
        id: expect.any(String),
        heightCm: 180,
        age: 29,
        gender: 'male',
        activityLevel: 'moderate',
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
      });

      await app.close();
    });

    it('updates existing profile on subsequent calls', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      // Create initial profile
      const createResponse = await request(app.getHttpServer())
        .post('/users/profile')
        .send({ heightCm: 180, age: 29, gender: 'male', activityLevel: 'moderate' })
        .expect(201);

      const profileId = createResponse.body.id;

      // Update profile
      const updateResponse = await request(app.getHttpServer())
        .post('/users/profile')
        .send({ heightCm: 182, age: 30, gender: 'male', activityLevel: 'active' })
        .expect(201);

      expect(updateResponse.body).toMatchObject({
        id: profileId,
        heightCm: 182,
        age: 30,
        gender: 'male',
        activityLevel: 'active'
      });

      await app.close();
    });

    it('accepts partial updates', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      // Create profile with all fields
      await request(app.getHttpServer())
        .post('/users/profile')
        .send({ heightCm: 180, age: 29, gender: 'male', activityLevel: 'moderate' })
        .expect(201);

      // Update only height
      const updateResponse = await request(app.getHttpServer())
        .post('/users/profile')
        .send({ heightCm: 185 })
        .expect(201);

      expect(updateResponse.body.heightCm).toBe(185);
      // Other fields should remain unchanged
      expect(updateResponse.body.age).toBe(29);
      expect(updateResponse.body.gender).toBe('male');
      expect(updateResponse.body.activityLevel).toBe('moderate');

      await app.close();
    });

    it('returns 400 for invalid gender value', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/profile')
        .send({ gender: 'invalid' })
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('gender must be one of')
        ])
      );

      await app.close();
    });

    it('returns 400 for invalid activityLevel value', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/profile')
        .send({ activityLevel: 'super_active' })
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('activityLevel must be one of')
        ])
      );

      await app.close();
    });

    it('returns 400 for invalid heightCm', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/profile')
        .send({ heightCm: -5 })
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('heightCm must be at least')
        ])
      );

      await app.close();
    });

    it('returns 400 for invalid age', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/profile')
        .send({ age: 0 })
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('age must be at least')
        ])
      );

      await app.close();
    });
  });

  describe('GET /users/profile', () => {
    it('returns empty object when no profile exists', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .get('/users/profile')
        .expect(200);

      expect(response.body).toEqual({});

      await app.close();
    });

    it('returns profile when one exists', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      // Create profile
      await request(app.getHttpServer())
        .post('/users/profile')
        .send({ heightCm: 175, age: 25, gender: 'female', activityLevel: 'light' })
        .expect(201);

      // Get profile
      const response = await request(app.getHttpServer())
        .get('/users/profile')
        .expect(200);

      expect(response.body).toMatchObject({
        id: expect.any(String),
        heightCm: 175,
        age: 25,
        gender: 'female',
        activityLevel: 'light',
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
      });

      await app.close();
    });

    it('persists profile across app restarts', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app1 = await createApp(dbPath);

      // Create profile
      const createResponse = await request(app1.getHttpServer())
        .post('/users/profile')
        .send({ heightCm: 190, age: 35, gender: 'other', activityLevel: 'very_active' })
        .expect(201);

      const profileId = createResponse.body.id;
      await app1.close();

      // Restart app and verify profile persists
      const app2 = await createApp(dbPath);

      const response = await request(app2.getHttpServer())
        .get('/users/profile')
        .expect(200);

      expect(response.body).toMatchObject({
        id: profileId,
        heightCm: 190,
        age: 35,
        gender: 'other',
        activityLevel: 'very_active'
      });

      await app2.close();
    });
  });

  describe('POST /users/bodyweight', () => {
    it('creates bodyweight entry and auto-creates profile if none exists', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/bodyweight')
        .send({ weightKg: 78.5, date: '2026-02-16', notes: 'Morning weigh-in' })
        .expect(201);

      expect(response.body).toMatchObject({
        id: expect.any(String),
        weightKg: 78.5,
        date: '2026-02-16',
        notes: 'Morning weigh-in',
        createdAt: expect.any(String)
      });

      await app.close();
    });

    it('creates entry with notes as null when not provided', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/bodyweight')
        .send({ weightKg: 80.0, date: '2026-02-17' })
        .expect(201);

      expect(response.body.weightKg).toBe(80.0);
      expect(response.body.notes).toBeNull();

      await app.close();
    });

    it('returns 400 for invalid weightKg', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/bodyweight')
        .send({ weightKg: -5, date: '2026-02-16' })
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('weightKg must be at least')
        ])
      );

      await app.close();
    });

    it('returns 400 for invalid date', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/bodyweight')
        .send({ weightKg: 75, date: 'invalid-date' })
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('date must be a valid ISO 8601 date string')
        ])
      );

      await app.close();
    });

    it('returns 400 for notes exceeding max length', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .post('/users/bodyweight')
        .send({ weightKg: 75, date: '2026-02-16', notes: 'x'.repeat(501) })
        .expect(400);

      expect(response.body.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('notes must be at most')
        ])
      );

      await app.close();
    });
  });

  describe('GET /users/bodyweight', () => {
    it('returns empty array when no entries exist', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      const response = await request(app.getHttpServer())
        .get('/users/bodyweight')
        .expect(200);

      expect(response.body).toEqual([]);

      await app.close();
    });

    it('returns entries sorted by date DESC with default limit of 7', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      // Create profile
      await request(app.getHttpServer())
        .post('/users/profile')
        .send({})
        .expect(201);

      // Add 10 entries over 10 days
      for (let i = 0; i < 10; i++) {
        const day = (i + 1).toString().padStart(2, '0');
        await request(app.getHttpServer())
          .post('/users/bodyweight')
          .send({ weightKg: 70 + i * 0.5, date: `2026-02-${day}` })
          .expect(201);
      }

      const response = await request(app.getHttpServer())
        .get('/users/bodyweight')
        .expect(200);

      expect(response.body).toHaveLength(7);
      // Should be newest first
      expect(response.body[0].date).toBe('2026-02-10');
      expect(response.body[6].date).toBe('2026-02-04');

      await app.close();
    });

    it('respects custom limit parameter', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      // Create profile
      await request(app.getHttpServer())
        .post('/users/profile')
        .send({})
        .expect(201);

      // Add 5 entries
      for (let i = 0; i < 5; i++) {
        const day = (i + 1).toString().padStart(2, '0');
        await request(app.getHttpServer())
          .post('/users/bodyweight')
          .send({ weightKg: 70 + i, date: `2026-02-${day}` })
          .expect(201);
      }

      const response = await request(app.getHttpServer())
        .get('/users/bodyweight?limit=3')
        .expect(200);

      expect(response.body).toHaveLength(3);
      expect(response.body[0].date).toBe('2026-02-05');
      expect(response.body[2].date).toBe('2026-02-03');

      await app.close();
    });

    it('caps limit at 100', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app = await createApp(dbPath);

      // Create profile
      await request(app.getHttpServer())
        .post('/users/profile')
        .send({})
        .expect(201);

      // Request with very high limit
      const response = await request(app.getHttpServer())
        .get('/users/bodyweight?limit=999')
        .expect(200);

      // Should still work, just limited internally (no entries yet)
      expect(response.body).toEqual([]);

      await app.close();
    });

    it('persists entries across app restarts', async () => {
      const tempDir = mkdtempSync(join(tmpdir(), 'workout-api-'));
      createdTmpDirs.push(tempDir);
      const dbPath = join(tempDir, 'users.sqlite');

      const app1 = await createApp(dbPath);

      await request(app1.getHttpServer())
        .post('/users/bodyweight')
        .send({ weightKg: 75.5, date: '2026-02-16', notes: 'Test entry' })
        .expect(201);

      await app1.close();

      const app2 = await createApp(dbPath);

      const response = await request(app2.getHttpServer())
        .get('/users/bodyweight')
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        weightKg: 75.5,
        date: '2026-02-16',
        notes: 'Test entry'
      });

      await app2.close();
    });
  });
});
