import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkoutSessionEntity } from './entities/workout-session.entity';
import { WorkoutsController } from './workouts.controller';
import { WorkoutsService } from './workouts.service';

@Module({
  imports: [TypeOrmModule.forFeature([WorkoutSessionEntity])],
  controllers: [WorkoutsController],
  providers: [WorkoutsService],
  exports: [WorkoutsService]
})
export class WorkoutsModule {}
