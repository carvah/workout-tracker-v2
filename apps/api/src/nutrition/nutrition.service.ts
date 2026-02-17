import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { FoodItemEntity } from './entities/food-item.entity';
import { FoodLogEntryEntity } from './entities/food-log-entry.entity';
import { NutritionTargetEntity } from './entities/nutrition-target.entity';
import { CreateFoodItemDto } from './dto/create-food-item.dto';
import { CreateFoodLogEntryDto } from './dto/create-food-log-entry.dto';
import { CreateNutritionTargetDto } from './dto/create-nutrition-target.dto';

@Injectable()
export class NutritionService {
  constructor(
    @InjectRepository(NutritionTargetEntity)
    private readonly targetRepo: Repository<NutritionTargetEntity>,
    @InjectRepository(FoodItemEntity)
    private readonly foodRepo: Repository<FoodItemEntity>,
    @InjectRepository(FoodLogEntryEntity)
    private readonly logRepo: Repository<FoodLogEntryEntity>,
  ) {}

  async setTarget(dto: CreateNutritionTargetDto): Promise<NutritionTargetEntity> {
    const today = dto.date ?? new Date().toISOString().split('T')[0];
    
    // Delete existing target for this date - need to query and delete by ID
    const existing = await this.targetRepo.findOne({
      where: { date: today as any }
    });
    if (existing) {
      await this.targetRepo.delete(existing.id);
    }
    
    const target = this.targetRepo.create({
      ...dto,
      date: today,
    } as any);
    
    return this.targetRepo.save(target) as unknown as Promise<NutritionTargetEntity>;
  }

  async getCurrentTarget(): Promise<NutritionTargetEntity | null> {
    const targets = await this.targetRepo.find({
      order: { date: 'DESC' },
      take: 1,
    });
    return targets[0] ?? null;
  }

  async createFoodItem(dto: CreateFoodItemDto): Promise<FoodItemEntity> {
    const food = this.foodRepo.create(dto);
    return this.foodRepo.save(food);
  }

  async searchFoodItems(query?: string): Promise<FoodItemEntity[]> {
    if (!query || query.trim() === '') {
      return this.foodRepo.find({ order: { name: 'ASC' } });
    }
    
    return this.foodRepo
      .createQueryBuilder('food')
      .where('LOWER(food.name) LIKE LOWER(:query)', { query: `%${query}%` })
      .orderBy('food.name', 'ASC')
      .getMany();
  }

  async logFood(dto: CreateFoodLogEntryDto): Promise<FoodLogEntryEntity> {
    const entry = this.logRepo.create({
      ...dto,
      date: dto.date ?? new Date().toISOString().split('T')[0],
    });
    return this.logRepo.save(entry);
  }

  async getFoodLog(date?: string, limit?: number): Promise<FoodLogEntryEntity[]> {
    const targetDate = date ?? new Date().toISOString().split('T')[0];
    
    const query = this.logRepo
      .createQueryBuilder('entry')
      .leftJoinAndSelect('entry.foodItem', 'foodItem')
      .where('entry.date = :date', { date: targetDate })
      .orderBy('entry.mealType', 'ASC')
      .addOrderBy('entry.createdAt', 'DESC');
    
    if (limit) {
      query.take(limit);
    }
    
    return query.getMany();
  }

  async getDailySummary(date?: string): Promise<{
    date: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    target?: NutritionTargetEntity;
  }> {
    const targetDate = date ?? new Date().toISOString().split('T')[0];
    
    const entries = await this.getFoodLog(targetDate);
    const target = await this.getCurrentTarget();
    
    const summary = entries.reduce(
      (acc, entry) => {
        const food = entry.foodItem;
        const ratio = entry.quantity / food.servingSizeGrams;
        
        acc.calories += Math.round(food.calories * ratio);
        acc.protein += Math.round(food.protein * ratio * 10) / 10;
        acc.carbs += Math.round(food.carbs * ratio * 10) / 10;
        acc.fat += Math.round(food.fat * ratio * 10) / 10;
        
        return acc;
      },
      { date: targetDate, calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
    
    return {
      ...summary,
      target: target ?? undefined,
    };
  }
}
