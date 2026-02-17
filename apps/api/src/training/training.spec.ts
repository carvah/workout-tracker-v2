import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DataSource } from 'typeorm';
import { TrainingPlanEntity } from './entities/training-plan.entity';
import { PlanDayEntity } from './entities/plan-day.entity';
import { PlanDayExerciseEntity } from './entities/plan-day-exercise.entity';
import { WorkoutSessionEntity } from '../workouts/entities/workout-session.entity';
import { WorkoutExerciseEntity } from '../workouts/entities/workout-exercise.entity';
import { ExerciseSetEntity } from '../workouts/entities/exercise-set.entity';
import { UserProfileEntity } from '../users/entities/user-profile.entity';
import { BodyweightEntryEntity } from '../users/entities/bodyweight-entry.entity';
import { NutritionTargetEntity } from '../nutrition/entities/nutrition-target.entity';
import { FoodItemEntity } from '../nutrition/entities/food-item.entity';
import { FoodLogEntryEntity } from '../nutrition/entities/food-log-entry.entity';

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
    synchronize: true,
    enableWAL: true
  });
}

describe('Training Plan entities', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const tempDir of tempDirs.splice(0, tempDirs.length)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  function mkTempDir() {
    const dir = mkdtempSync(join(tmpdir(), 'training-test-'));
    tempDirs.push(dir);
    return dir;
  }

  describe('TrainingPlan entity', () => {
    it('should create training_plan table with required columns', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const plan = planRepo.create({
          name: 'Push Pull Legs',
          description: 'Classic PPL split for hypertrophy',
          isActive: true
        });

        const saved = await planRepo.save(plan);

        expect(saved.id).toBeDefined();
        expect(saved.name).toBe('Push Pull Legs');
        expect(saved.description).toBe('Classic PPL split for hypertrophy');
        expect(saved.isActive).toBe(true);
        expect(saved.createdAt).toBeInstanceOf(Date);
      } finally {
        await ds.destroy();
      }
    });

    it('should allow nullable description', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const plan = planRepo.create({
          name: 'Simple Plan',
          isActive: false
        });

        const saved = await planRepo.save(plan);

        expect(saved.description).toBeNull();
      } finally {
        await ds.destroy();
      }
    });

    it('should default isActive to false', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const plan = planRepo.create({
          name: 'Draft Plan'
        });

        const saved = await planRepo.save(plan);

        expect(saved.isActive).toBe(false);
      } finally {
        await ds.destroy();
      }
    });
  });

  describe('PlanDay entity', () => {
    it('should create plan_day table with required columns', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const dayRepo = ds.getRepository(PlanDayEntity);

        const plan = await planRepo.save(planRepo.create({
          name: 'Push Pull Legs',
          isActive: true
        }));

        const day = dayRepo.create({
          planId: plan.id,
          dayName: 'Push Day',
          orderIndex: 1
        });

        const saved = await dayRepo.save(day);

        expect(saved.id).toBeDefined();
        expect(saved.planId).toBe(plan.id);
        expect(saved.dayName).toBe('Push Day');
        expect(saved.orderIndex).toBe(1);
      } finally {
        await ds.destroy();
      }
    });

    it('should enforce orderIndex for sorting', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const dayRepo = ds.getRepository(PlanDayEntity);

        const plan = await planRepo.save(planRepo.create({
          name: 'Test Plan',
          isActive: true
        }));

        await dayRepo.save([
          dayRepo.create({ planId: plan.id, dayName: 'Day 3', orderIndex: 3 }),
          dayRepo.create({ planId: plan.id, dayName: 'Day 1', orderIndex: 1 }),
          dayRepo.create({ planId: plan.id, dayName: 'Day 2', orderIndex: 2 })
        ]);

        const retrieved = await dayRepo.find({
          where: { planId: plan.id },
          order: { orderIndex: 'ASC' }
        });

        expect(retrieved.map(d => d.dayName)).toEqual(['Day 1', 'Day 2', 'Day 3']);
      } finally {
        await ds.destroy();
      }
    });

    it('should delete plan without error', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const dayRepo = ds.getRepository(PlanDayEntity);

        const plan = await planRepo.save(planRepo.create({
          name: 'To Delete',
          isActive: true
        }));

        await dayRepo.save([
          dayRepo.create({ planId: plan.id, dayName: 'Day 1', orderIndex: 1 }),
          dayRepo.create({ planId: plan.id, dayName: 'Day 2', orderIndex: 2 })
        ]);

        await planRepo.delete(plan.id);

        const remainingPlan = await planRepo.findOne({ where: { id: plan.id } });
        expect(remainingPlan).toBeNull();
      } finally {
        await ds.destroy();
      }
    });
  });

  describe('PlanDayExercise entity', () => {
    it('should create plan_day_exercise table with required columns', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const dayRepo = ds.getRepository(PlanDayEntity);
        const exerciseRepo = ds.getRepository(PlanDayExerciseEntity);

        const plan = await planRepo.save(planRepo.create({
          name: 'Test Plan',
          isActive: true
        }));

        const day = await dayRepo.save(dayRepo.create({
          planId: plan.id,
          dayName: 'Chest Day',
          orderIndex: 1
        }));

        const exercise = exerciseRepo.create({
          planDayId: day.id,
          exerciseName: 'Bench Press',
          sets: 4,
          reps: '8-10',
          orderIndex: 1
        });

        const saved = await exerciseRepo.save(exercise);

        expect(saved.id).toBeDefined();
        expect(saved.planDayId).toBe(day.id);
        expect(saved.exerciseName).toBe('Bench Press');
        expect(saved.sets).toBe(4);
        expect(saved.reps).toBe('8-10');
        expect(saved.orderIndex).toBe(1);
      } finally {
        await ds.destroy();
      }
    });

    it('should support flexible rep schemes', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const dayRepo = ds.getRepository(PlanDayEntity);
        const exerciseRepo = ds.getRepository(PlanDayExerciseEntity);

        const plan = await planRepo.save(planRepo.create({
          name: 'Test Plan',
          isActive: true
        }));

        const day = await dayRepo.save(dayRepo.create({
          planId: plan.id,
          dayName: 'Leg Day',
          orderIndex: 1
        }));

        const exercises = await exerciseRepo.save([
          exerciseRepo.create({ planDayId: day.id, exerciseName: 'Squats', sets: 5, reps: '5', orderIndex: 1 }),
          exerciseRepo.create({ planDayId: day.id, exerciseName: 'Lunges', sets: 3, reps: '12 each leg', orderIndex: 2 }),
          exerciseRepo.create({ planDayId: day.id, exerciseName: 'Leg Press', sets: 3, reps: '10-15', orderIndex: 3 })
        ]);

        expect(exercises[0].reps).toBe('5');
        expect(exercises[1].reps).toBe('12 each leg');
        expect(exercises[2].reps).toBe('10-15');
      } finally {
        await ds.destroy();
      }
    });

    it('should delete day without error', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const dayRepo = ds.getRepository(PlanDayEntity);
        const exerciseRepo = ds.getRepository(PlanDayExerciseEntity);

        const plan = await planRepo.save(planRepo.create({
          name: 'Test Plan',
          isActive: true
        }));

        const day = await dayRepo.save(dayRepo.create({
          planId: plan.id,
          dayName: 'Test Day',
          orderIndex: 1
        }));

        await exerciseRepo.save([
          exerciseRepo.create({ planDayId: day.id, exerciseName: 'Ex 1', sets: 3, reps: '10', orderIndex: 1 }),
          exerciseRepo.create({ planDayId: day.id, exerciseName: 'Ex 2', sets: 3, reps: '10', orderIndex: 2 })
        ]);

        await dayRepo.delete(day.id);

        const remainingDay = await dayRepo.findOne({ where: { id: day.id } });
        expect(remainingDay).toBeNull();
      } finally {
        await ds.destroy();
      }
    });
  });

  describe('Training Plan with nested entities', () => {
    it('should persist complete plan with days and exercises', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);

        const plan = planRepo.create({
          name: 'Upper Lower Split',
          description: '4 day split',
          isActive: true,
          days: [
            {
              planId: '',
              dayName: 'Upper A',
              orderIndex: 1,
              exercises: [
                { planDayId: '', exerciseName: 'Bench Press', sets: 4, reps: '8-10', orderIndex: 1 },
                { planDayId: '', exerciseName: 'Rows', sets: 4, reps: '10-12', orderIndex: 2 }
              ]
            },
            {
              planId: '',
              dayName: 'Lower A',
              orderIndex: 2,
              exercises: [
                { planDayId: '', exerciseName: 'Squats', sets: 4, reps: '6-8', orderIndex: 1 },
                { planDayId: '', exerciseName: 'RDL', sets: 3, reps: '10', orderIndex: 2 }
              ]
            }
          ]
        });

        const saved = await planRepo.save(plan);

        const retrieved = await planRepo.findOne({
          where: { id: saved.id }
        });

        expect(retrieved).toBeDefined();
        expect(retrieved!.days).toHaveLength(2);
        expect(retrieved!.days[0].exercises).toHaveLength(2);
        expect(retrieved!.days[1].exercises).toHaveLength(2);
      } finally {
        await ds.destroy();
      }
    });
  });

  describe('WorkoutSession planDayId field', () => {
    it('should create workout session with null planDayId', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const sessionRepo = ds.getRepository(WorkoutSessionEntity);

        const session = sessionRepo.create({
          date: new Date('2026-02-17'),
          duration: 60,
          notes: 'Good session',
          planDayId: null
        });

        const saved = await sessionRepo.save(session);

        expect(saved.id).toBeDefined();
        expect(saved.planDayId).toBeNull();
      } finally {
        await ds.destroy();
      }
    });

    it('should create workout session linked to plan day', async () => {
      const tempDir = mkTempDir();
      const ds = createDataSource(join(tempDir, 'test.db'));
      await ds.initialize();

      try {
        const planRepo = ds.getRepository(TrainingPlanEntity);
        const dayRepo = ds.getRepository(PlanDayEntity);
        const sessionRepo = ds.getRepository(WorkoutSessionEntity);

        const plan = await planRepo.save(planRepo.create({
          name: 'Test Plan',
          isActive: true
        }));

        const day = await dayRepo.save(dayRepo.create({
          planId: plan.id,
          dayName: 'Push Day',
          orderIndex: 1
        }));

        const session = sessionRepo.create({
          date: new Date('2026-02-17'),
          duration: 60,
          notes: 'Following Push Day template',
          planDayId: day.id
        });

        const saved = await sessionRepo.save(session);

        expect(saved.planDayId).toBe(day.id);
      } finally {
        await ds.destroy();
      }
    });
  });

  describe('Persistence across restarts', () => {
    it('should persist training plans across DataSource restarts', async () => {
      const tempDir = mkTempDir();
      const dbPath = join(tempDir, 'persist.db');

      const ds1 = createDataSource(dbPath);
      await ds1.initialize();

      let planId: string;
      try {
        const planRepo = ds1.getRepository(TrainingPlanEntity);
        const dayRepo = ds1.getRepository(PlanDayEntity);

        const plan = await planRepo.save(planRepo.create({
          name: 'Persistent Plan',
          description: 'Should survive restart',
          isActive: true
        }));
        planId = plan.id;

        await dayRepo.save([
          dayRepo.create({ planId: plan.id, dayName: 'Day A', orderIndex: 1 }),
          dayRepo.create({ planId: plan.id, dayName: 'Day B', orderIndex: 2 })
        ]);
      } finally {
        await ds1.destroy();
      }

      const ds2 = createDataSource(dbPath);
      await ds2.initialize();

      try {
        const retrievedPlan = await ds2.getRepository(TrainingPlanEntity).findOne({
          where: { id: planId }
        });

        expect(retrievedPlan).toBeDefined();
        expect(retrievedPlan!.name).toBe('Persistent Plan');

        const days = await ds2.getRepository(PlanDayEntity).find({
          where: { planId: planId }
        });

        expect(days).toHaveLength(2);
      } finally {
        await ds2.destroy();
      }
    });
  });
});
