import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DataSource } from 'typeorm';
import { ExerciseSetEntity } from '../workouts/entities/exercise-set.entity';
import { WorkoutExerciseEntity } from '../workouts/entities/workout-exercise.entity';
import { WorkoutSessionEntity } from '../workouts/entities/workout-session.entity';
import { UserProfileEntity } from '../users/entities/user-profile.entity';
import { BodyweightEntryEntity } from '../users/entities/bodyweight-entry.entity';
import { NutritionTargetEntity } from '../nutrition/entities/nutrition-target.entity';
import { FoodItemEntity } from '../nutrition/entities/food-item.entity';
import { FoodLogEntryEntity } from '../nutrition/entities/food-log-entry.entity';
import { TrainingPlanEntity } from '../training/entities/training-plan.entity';
import { PlanDayEntity } from '../training/entities/plan-day.entity';
import { PlanDayExerciseEntity } from '../training/entities/plan-day-exercise.entity';

const entities = [
  WorkoutSessionEntity, WorkoutExerciseEntity, ExerciseSetEntity,
  UserProfileEntity, BodyweightEntryEntity,
  NutritionTargetEntity, FoodItemEntity, FoodLogEntryEntity,
  TrainingPlanEntity, PlanDayEntity, PlanDayExerciseEntity
];

function createDataSource(databasePath: string) {
  return new DataSource({
    type: 'sqlite',
    database: databasePath,
    entities,
    synchronize: true
  });
}

describe('SQLite persistence schema', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const tempDir of tempDirs.splice(0, tempDirs.length)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('creates schema tables and persists data across restarts', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-api-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'workout.sqlite');

    const firstDataSource = createDataSource(databasePath);
    await firstDataSource.initialize();

    const tables = await firstDataSource.query(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );

    expect(tables.some((table: { name: string }) => table.name === 'workout_session')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'workout_exercise')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'exercise_set')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'user_profile')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'bodyweight_entry')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'nutrition_target')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'food_item')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'food_log_entry')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'training_plan')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'plan_day')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'plan_day_exercise')).toBe(true);

    const workoutRepository = firstDataSource.getRepository(WorkoutSessionEntity);
    const createdWorkout = workoutRepository.create({
      date: new Date('2026-02-16T12:00:00.000Z'),
      duration: 45,
      notes: 'Push day',
      exercises: [
        {
          name: 'Bench Press',
          sets: [
            { weight: 80, reps: 8 },
            { weight: 82.5, reps: 6 }
          ]
        }
      ]
    });

    await workoutRepository.save(createdWorkout);
    await firstDataSource.destroy();

    const secondDataSource = createDataSource(databasePath);
    await secondDataSource.initialize();

    const persistedWorkout = await secondDataSource.getRepository(WorkoutSessionEntity).findOne({
      where: { id: createdWorkout.id },
      relations: {
        exercises: {
          sets: true
        }
      }
    });

    expect(persistedWorkout).not.toBeNull();
    expect(persistedWorkout?.duration).toBe(45);
    expect(persistedWorkout?.exercises).toHaveLength(1);
    expect(persistedWorkout?.exercises[0]?.sets).toHaveLength(2);

    const persistedWeights = persistedWorkout?.exercises[0]?.sets
      .map((set) => set.weight)
      .sort((left, right) => left - right);

    expect(persistedWeights).toEqual([80, 82.5]);

    await secondDataSource.destroy();
  });
});
