import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { WorkoutSessionEntity } from '../workouts/entities/workout-session.entity';
import { FoodLogEntryEntity } from '../nutrition/entities/food-log-entry.entity';
import { BodyweightEntryEntity } from '../users/entities/bodyweight-entry.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WorkoutSessionEntity,
      FoodLogEntryEntity,
      BodyweightEntryEntity,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
