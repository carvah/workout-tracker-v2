import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExerciseSetEntity } from './entities/exercise-set.entity';
import { WorkoutExerciseEntity } from './entities/workout-exercise.entity';
import { WorkoutSessionEntity } from './entities/workout-session.entity';
import { WorkoutsController } from './workouts.controller';
import { WorkoutsService } from './workouts.service';

@Module({
  imports: [TypeOrmModule.forFeature([WorkoutSessionEntity, WorkoutExerciseEntity, ExerciseSetEntity])],
  controllers: [WorkoutsController],
  providers: [WorkoutsService],
  exports: [WorkoutsService]
})
export class WorkoutsModule {}
