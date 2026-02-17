import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { NutritionService } from './nutrition.service';
import { CreateFoodItemDto } from './dto/create-food-item.dto';
import { CreateFoodLogEntryDto } from './dto/create-food-log-entry.dto';
import { CreateNutritionTargetDto } from './dto/create-nutrition-target.dto';

@Controller('nutrition')
export class NutritionController {
  constructor(private readonly nutritionService: NutritionService) {}

  @Post('targets')
  async setTarget(@Body() dto: CreateNutritionTargetDto) {
    return this.nutritionService.setTarget(dto);
  }

  @Get('targets/current')
  async getCurrentTarget() {
    return this.nutritionService.getCurrentTarget();
  }

  @Post('foods')
  async createFoodItem(@Body() dto: CreateFoodItemDto) {
    return this.nutritionService.createFoodItem(dto);
  }

  @Get('foods')
  async searchFoodItems(@Query('q') query?: string) {
    return this.nutritionService.searchFoodItems(query);
  }

  @Post('log')
  async logFood(@Body() dto: CreateFoodLogEntryDto) {
    return this.nutritionService.logFood(dto);
  }

  @Get('log')
  async getFoodLog(
    @Query('date') date?: string,
    @Query('limit') limit?: string,
  ) {
    return this.nutritionService.getFoodLog(date, limit ? parseInt(limit, 10) : undefined);
  }

  @Get('summary')
  async getDailySummary(@Query('date') date?: string) {
    return this.nutritionService.getDailySummary(date);
  }
}
