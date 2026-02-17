import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DataSource } from 'typeorm';
import { UserProfileEntity } from '../users/entities/user-profile.entity';
import { BodyweightEntryEntity } from '../users/entities/bodyweight-entry.entity';
import { NutritionTargetEntity } from '../nutrition/entities/nutrition-target.entity';
import { FoodItemEntity } from '../nutrition/entities/food-item.entity';
import { FoodLogEntryEntity } from '../nutrition/entities/food-log-entry.entity';

const entities = [UserProfileEntity, BodyweightEntryEntity, NutritionTargetEntity, FoodItemEntity, FoodLogEntryEntity];

function createDataSource(databasePath: string) {
  return new DataSource({
    type: 'sqlite',
    database: databasePath,
    entities,
    synchronize: true,
    enableWAL: true
  });
}

describe('UserProfile and BodyweightEntry entities', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const tempDir of tempDirs.splice(0, tempDirs.length)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('creates user_profile and bodyweight_entry tables on sync', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-users-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'users.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const tables = await dataSource.query(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );

    expect(tables.some((table: { name: string }) => table.name === 'user_profile')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'bodyweight_entry')).toBe(true);

    await dataSource.destroy();
  });

  it('creates and persists a user profile with all fields', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-users-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'users.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const userRepository = dataSource.getRepository(UserProfileEntity);
    const createdUser = userRepository.create({
      heightCm: 180,
      age: 29,
      gender: 'male',
      activityLevel: 'moderate'
    });

    await userRepository.save(createdUser);

    const persistedUser = await userRepository.findOne({
      where: { id: createdUser.id }
    });

    expect(persistedUser).not.toBeNull();
    expect(persistedUser?.heightCm).toBe(180);
    expect(persistedUser?.age).toBe(29);
    expect(persistedUser?.gender).toBe('male');
    expect(persistedUser?.activityLevel).toBe('moderate');
    expect(persistedUser?.createdAt).toBeInstanceOf(Date);
    expect(persistedUser?.updatedAt).toBeInstanceOf(Date);
    expect(persistedUser?.id).toBeTruthy();

    await dataSource.destroy();
  });

  it('creates user profile with nullable fields', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-users-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'users.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const userRepository = dataSource.getRepository(UserProfileEntity);
    const createdUser = userRepository.create({
      heightCm: null,
      age: null,
      gender: null,
      activityLevel: null
    });

    await userRepository.save(createdUser);

    const persistedUser = await userRepository.findOne({
      where: { id: createdUser.id }
    });

    expect(persistedUser).not.toBeNull();
    expect(persistedUser?.heightCm).toBeNull();
    expect(persistedUser?.age).toBeNull();
    expect(persistedUser?.gender).toBeNull();
    expect(persistedUser?.activityLevel).toBeNull();

    await dataSource.destroy();
  });

  it('creates and persists bodyweight entries linked to a user', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-users-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'users.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const userRepository = dataSource.getRepository(UserProfileEntity);
    const entryRepository = dataSource.getRepository(BodyweightEntryEntity);

    const user = userRepository.create({
      heightCm: 175,
      age: 30,
      gender: 'female',
      activityLevel: 'light'
    });
    await userRepository.save(user);

    const entry1 = entryRepository.create({
      userId: user.id,
      weightKg: 65.5,
      date: new Date('2026-02-10'),
      notes: 'Morning weigh-in'
    });

    const entry2 = entryRepository.create({
      userId: user.id,
      weightKg: 65.2,
      date: new Date('2026-02-11'),
      notes: null
    });

    await entryRepository.save([entry1, entry2]);

    const persistedEntries = await entryRepository.find({
      where: { userId: user.id },
      order: { date: 'ASC' }
    });

    expect(persistedEntries).toHaveLength(2);
    expect(persistedEntries[0].weightKg).toBe(65.5);
    expect(persistedEntries[0].notes).toBe('Morning weigh-in');
    expect(persistedEntries[1].weightKg).toBe(65.2);
    expect(persistedEntries[1].notes).toBeNull();

    await dataSource.destroy();
  });

  it('persists data across restarts', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-users-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'users.sqlite');

    const firstDataSource = createDataSource(databasePath);
    await firstDataSource.initialize();

    const userRepository = firstDataSource.getRepository(UserProfileEntity);
    const entryRepository = firstDataSource.getRepository(BodyweightEntryEntity);

    const user = userRepository.create({
      heightCm: 182,
      age: 29,
      gender: 'male',
      activityLevel: 'very_active'
    });
    await userRepository.save(user);

    const entry = entryRepository.create({
      userId: user.id,
      weightKg: 78.5,
      date: new Date('2026-02-16'),
      notes: 'Post-workout'
    });
    await entryRepository.save(entry);

    await firstDataSource.destroy();

    const secondDataSource = createDataSource(databasePath);
    await secondDataSource.initialize();

    const persistedUser = await secondDataSource.getRepository(UserProfileEntity).findOne({
      where: { id: user.id }
    });

    const persistedEntry = await secondDataSource.getRepository(BodyweightEntryEntity).findOne({
      where: { userId: user.id }
    });

    expect(persistedUser).not.toBeNull();
    expect(persistedUser?.heightCm).toBe(182);
    expect(persistedUser?.activityLevel).toBe('very_active');

    expect(persistedEntry).not.toBeNull();
    expect(persistedEntry?.weightKg).toBe(78.5);
    expect(persistedEntry?.notes).toBe('Post-workout');

    await secondDataSource.destroy();
  });
});
