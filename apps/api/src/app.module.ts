import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { WorkoutsModule } from './workouts/workouts.module';

@Module({
  imports: [DatabaseModule, WorkoutsModule],
  controllers: [AppController]
})
export class AppModule {}
