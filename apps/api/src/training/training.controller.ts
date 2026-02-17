import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { TrainingService } from './training.service';
import { CreateTrainingPlanDto } from './dto/create-training-plan.dto';
import { CreatePlanDayDto } from './dto/create-plan-day.dto';
import { CreatePlanDayExerciseDto } from './dto/create-plan-day-exercise.dto';

@Controller('training')
export class TrainingController {
  constructor(private readonly trainingService: TrainingService) {}

  @Post('plans')
  async createPlan(@Body() dto: CreateTrainingPlanDto) {
    return this.trainingService.createPlan(dto);
  }

  @Get('plans')
  async getAllPlans() {
    return this.trainingService.getAllPlans();
  }

  @Get('plans/:id')
  async getPlanById(@Param('id') id: string) {
    return this.trainingService.getPlanById(id);
  }

  @Put('plans/:id')
  async updatePlan(@Param('id') id: string, @Body() dto: Partial<CreateTrainingPlanDto>) {
    return this.trainingService.updatePlan(id, dto);
  }

  @Delete('plans/:id')
  async deletePlan(@Param('id') id: string) {
    return this.trainingService.deletePlan(id);
  }

  @Post('plans/:planId/days')
  async addDayToPlan(@Param('planId') planId: string, @Body() dto: CreatePlanDayDto) {
    return this.trainingService.addDayToPlan(planId, dto);
  }

  @Post('days/:dayId/exercises')
  async addExerciseToDay(@Param('dayId') dayId: string, @Body() dto: CreatePlanDayExerciseDto) {
    return this.trainingService.addExerciseToDay(dayId, dto);
  }

  @Post('plans/:planId/activate')
  async activatePlan(@Param('planId') planId: string) {
    return this.trainingService.activatePlan(planId);
  }

  @Get('plans/active')
  async getActivePlan() {
    return this.trainingService.getActivePlan();
  }
}
