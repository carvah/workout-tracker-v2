import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SQLITE_DB_PATH } from './database.constants';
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

const resolvedSqlitePath = SQLITE_DB_PATH;
mkdirSync(dirname(resolvedSqlitePath), { recursive: true });

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: resolvedSqlitePath,
      entities: [
        WorkoutSessionEntity, WorkoutExerciseEntity, ExerciseSetEntity,
        UserProfileEntity, BodyweightEntryEntity,
        NutritionTargetEntity, FoodItemEntity, FoodLogEntryEntity,
        TrainingPlanEntity, PlanDayEntity, PlanDayExerciseEntity
      ],
      synchronize: true
    })
  ]
})
export class DatabaseModule {}
