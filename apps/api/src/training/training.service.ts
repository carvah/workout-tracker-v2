import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrainingPlanEntity } from './entities/training-plan.entity';
import { PlanDayEntity } from './entities/plan-day.entity';
import { PlanDayExerciseEntity } from './entities/plan-day-exercise.entity';
import { CreateTrainingPlanDto } from './dto/create-training-plan.dto';
import { CreatePlanDayDto } from './dto/create-plan-day.dto';
import { CreatePlanDayExerciseDto } from './dto/create-plan-day-exercise.dto';

@Injectable()
export class TrainingService {
  constructor(
    @InjectRepository(TrainingPlanEntity)
    private readonly planRepo: Repository<TrainingPlanEntity>,
    @InjectRepository(PlanDayEntity)
    private readonly dayRepo: Repository<PlanDayEntity>,
    @InjectRepository(PlanDayExerciseEntity)
    private readonly exerciseRepo: Repository<PlanDayExerciseEntity>,
  ) {}

  async createPlan(dto: CreateTrainingPlanDto): Promise<TrainingPlanEntity> {
    const plan = this.planRepo.create(dto);
    return this.planRepo.save(plan);
  }

  async getAllPlans(): Promise<TrainingPlanEntity[]> {
    return this.planRepo.find({
      relations: ['days', 'days.exercises'],
      order: { createdAt: 'DESC' },
    });
  }

  async getPlanById(id: string): Promise<TrainingPlanEntity> {
    const plan = await this.planRepo.findOne({
      where: { id },
      relations: ['days', 'days.exercises'],
    });
    if (!plan) {
      throw new NotFoundException('Training plan not found');
    }
    return plan;
  }

  async updatePlan(id: string, dto: Partial<CreateTrainingPlanDto>): Promise<TrainingPlanEntity> {
    const plan = await this.getPlanById(id);
    Object.assign(plan, dto);
    return this.planRepo.save(plan);
  }

  async deletePlan(id: string): Promise<void> {
    const result = await this.planRepo.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Training plan not found');
    }
  }

  async addDayToPlan(planId: string, dto: CreatePlanDayDto): Promise<PlanDayEntity> {
    await this.getPlanById(planId); // validate plan exists
    
    const day = this.dayRepo.create({
      ...dto,
      planId,
    });
    return this.dayRepo.save(day);
  }

  async addExerciseToDay(dayId: string, dto: CreatePlanDayExerciseDto): Promise<PlanDayExerciseEntity> {
    const day = await this.dayRepo.findOne({ where: { id: dayId } });
    if (!day) {
      throw new NotFoundException('Plan day not found');
    }
    
    const exercise = this.exerciseRepo.create({
      ...dto,
      planDayId: dayId,
    });
    return this.exerciseRepo.save(exercise);
  }

  async activatePlan(planId: string): Promise<TrainingPlanEntity> {
    // Deactivate all other plans
    await this.planRepo.update({}, { isActive: false });
    
    // Activate this plan
    return this.updatePlan(planId, { isActive: true });
  }

  async getActivePlan(): Promise<TrainingPlanEntity | null> {
    return this.planRepo.findOne({
      where: { isActive: true },
      relations: ['days', 'days.exercises'],
    });
  }
}
