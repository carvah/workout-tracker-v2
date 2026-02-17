import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrainingController } from './training.controller';
import { TrainingService } from './training.service';
import { TrainingPlanEntity } from './entities/training-plan.entity';
import { PlanDayEntity } from './entities/plan-day.entity';
import { PlanDayExerciseEntity } from './entities/plan-day-exercise.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TrainingPlanEntity, PlanDayEntity, PlanDayExerciseEntity])],
  controllers: [TrainingController],
  providers: [TrainingService],
  exports: [TrainingService],
})
export class TrainingModule {}
