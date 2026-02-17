import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NutritionController } from './nutrition.controller';
import { NutritionService } from './nutrition.service';
import { FoodItemEntity } from './entities/food-item.entity';
import { FoodLogEntryEntity } from './entities/food-log-entry.entity';
import { NutritionTargetEntity } from './entities/nutrition-target.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FoodItemEntity, FoodLogEntryEntity, NutritionTargetEntity])],
  controllers: [NutritionController],
  providers: [NutritionService],
  exports: [NutritionService],
})
export class NutritionModule {}
