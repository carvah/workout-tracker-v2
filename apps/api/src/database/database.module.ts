import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SQLITE_DB_PATH } from './database.constants';
import { ExerciseSetEntity } from '../workouts/entities/exercise-set.entity';
import { WorkoutExerciseEntity } from '../workouts/entities/workout-exercise.entity';
import { WorkoutSessionEntity } from '../workouts/entities/workout-session.entity';

const resolvedSqlitePath = SQLITE_DB_PATH;
mkdirSync(dirname(resolvedSqlitePath), { recursive: true });

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: resolvedSqlitePath,
      entities: [WorkoutSessionEntity, WorkoutExerciseEntity, ExerciseSetEntity],
      synchronize: true
    })
  ]
})
export class DatabaseModule {}
