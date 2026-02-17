import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { UsersModule } from './users/users.module';
import { WorkoutsModule } from './workouts/workouts.module';
import { NutritionModule } from './nutrition/nutrition.module';
import { TrainingModule } from './training/training.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [DatabaseModule, UsersModule, WorkoutsModule, NutritionModule, TrainingModule, DashboardModule],
  controllers: [AppController]
})
export class AppModule {}
