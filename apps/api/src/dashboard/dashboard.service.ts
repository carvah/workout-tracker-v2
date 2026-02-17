import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { WorkoutSessionEntity } from '../workouts/entities/workout-session.entity';
import { FoodLogEntryEntity } from '../nutrition/entities/food-log-entry.entity';
import { BodyweightEntryEntity } from '../users/entities/bodyweight-entry.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(WorkoutSessionEntity)
    private readonly workoutRepo: Repository<WorkoutSessionEntity>,
    @InjectRepository(FoodLogEntryEntity)
    private readonly foodLogRepo: Repository<FoodLogEntryEntity>,
    @InjectRepository(BodyweightEntryEntity)
    private readonly bodyweightRepo: Repository<BodyweightEntryEntity>,
  ) {}

  async getMetrics(days: number = 7): Promise<{
    totalWorkouts: number;
    totalDuration: number;
    avgWorkoutDuration: number;
    currentStreak: number;
    caloriesConsumed: number;
    bodyweightChange: number | null;
  }> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const dateStrStart = startDate.toISOString().split('T')[0];
    const dateStrEnd = endDate.toISOString().split('T')[0];

    // Workout metrics
    const workouts = await this.workoutRepo.find({
      where: {
        date: Between(dateStrStart, dateStrEnd) as any,
      },
    });

    const totalWorkouts = workouts.length;
    const totalDuration = workouts.reduce((sum, w) => sum + (w.duration || 0), 0);
    const avgWorkoutDuration = totalWorkouts > 0 ? Math.round(totalDuration / totalWorkouts) : 0;

    // Calculate workout streak
    const currentStreak = await this.calculateStreak();

    // Nutrition metrics
    const foodEntries = await this.foodLogRepo.find({
      where: { date: Between(dateStrStart, dateStrEnd) as any },
      relations: ['foodItem'],
    });

    const caloriesConsumed = foodEntries.reduce((sum, entry) => {
      const ratio = entry.quantity / entry.foodItem.servingSizeGrams;
      return sum + Math.round(entry.foodItem.calories * ratio);
    }, 0);

    // Bodyweight change
    const bodyweightEntries = await this.bodyweightRepo.find({
      order: { date: 'ASC' },
      take: days,
    });

    const bodyweightChange = bodyweightEntries.length >= 2
      ? Math.round((bodyweightEntries[bodyweightEntries.length - 1].weightKg - bodyweightEntries[0].weightKg) * 10) / 10
      : null;

    return {
      totalWorkouts,
      totalDuration,
      avgWorkoutDuration,
      currentStreak,
      caloriesConsumed,
      bodyweightChange,
    };
  }

  private async calculateStreak(): Promise<number> {
    const allWorkouts = await this.workoutRepo.find({
      order: { date: 'DESC' },
    });

    if (allWorkouts.length === 0) return 0;

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const workoutDates = new Set(allWorkouts.map(w => 
      typeof w.date === 'string' ? w.date : w.date.toISOString().split('T')[0]
    ));

    // Check today or yesterday for streak start
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let checkDate = workoutDates.has(today.toISOString().split('T')[0]) 
      ? today 
      : yesterday;

    while (workoutDates.has(checkDate.toISOString().split('T')[0])) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    return streak;
  }

  async getWeeklySummary(): Promise<{
    workoutsThisWeek: number;
    workoutsLastWeek: number;
    caloriesThisWeek: number;
    caloriesLastWeek: number;
  }> {
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    
    const lastWeekStart = new Date(weekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    
    const lastWeekEnd = new Date(weekStart);
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 1);

    // This week workouts
    const workoutsThisWeek = await this.workoutRepo.count({
      where: {
        date: Between(weekStart.toISOString().split('T')[0], today.toISOString().split('T')[0]) as any,
      },
    });

    // Last week workouts
    const workoutsLastWeek = await this.workoutRepo.count({
      where: {
        date: Between(lastWeekStart.toISOString().split('T')[0], lastWeekEnd.toISOString().split('T')[0]) as any,
      },
    });

    return {
      workoutsThisWeek,
      workoutsLastWeek,
      caloriesThisWeek: 0, // Will be calculated if needed
      caloriesLastWeek: 0,
    };
  }

  async getProgress(): Promise<{
    workoutsByWeek: { week: string; count: number; duration: number }[];
    bodyweightHistory: { date: string; weight: number }[];
  }> {
    // Last 8 weeks of workouts
    const eightWeeksAgo = new Date();
    eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56);

    const workouts = await this.workoutRepo.find({
      where: {
        date: Between(eightWeeksAgo.toISOString().split('T')[0], new Date().toISOString().split('T')[0]) as any,
      },
      order: { date: 'ASC' },
    });

    // Group by week
    const workoutsByWeek = this.groupWorkoutsByWeek(workouts);

    // Bodyweight history
    const bodyweight = await this.bodyweightRepo.find({
      order: { date: 'DESC' },
      take: 30,
    });

    const bodyweightHistory = bodyweight.map(b => ({
      date: typeof b.date === 'string' ? b.date : b.date.toISOString().split('T')[0],
      weight: b.weightKg,
    })).reverse();

    return {
      workoutsByWeek,
      bodyweightHistory,
    };
  }

  private groupWorkoutsByWeek(workouts: WorkoutSessionEntity[]): { week: string; count: number; duration: number }[] {
    const grouped = new Map<string, { count: number; duration: number }>();

    workouts.forEach(w => {
      const date = new Date(w.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];

      const current = grouped.get(weekKey) || { count: 0, duration: 0 };
      current.count++;
      current.duration += w.duration || 0;
      grouped.set(weekKey, current);
    });

    return Array.from(grouped.entries())
      .map(([week, data]) => ({ week, ...data }))
      .sort((a, b) => a.week.localeCompare(b.week));
  }
}
