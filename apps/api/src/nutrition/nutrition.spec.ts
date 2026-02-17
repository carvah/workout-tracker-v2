import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DataSource } from 'typeorm';
import { UserProfileEntity } from '../users/entities/user-profile.entity';
import { BodyweightEntryEntity } from '../users/entities/bodyweight-entry.entity';
import { NutritionTargetEntity } from './entities/nutrition-target.entity';
import { FoodItemEntity } from './entities/food-item.entity';
import { FoodLogEntryEntity } from './entities/food-log-entry.entity';
import { MealType } from './entities/meal-type.enum';

const entities = [UserProfileEntity, BodyweightEntryEntity, NutritionTargetEntity, FoodItemEntity, FoodLogEntryEntity];

function createDataSource(databasePath: string) {
  return new DataSource({
    type: 'sqlite',
    database: databasePath,
    entities,
    synchronize: true,
    enableWAL: true
  });
}

describe('Nutrition entities', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const tempDir of tempDirs.splice(0, tempDirs.length)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('creates all nutrition tables on sync', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-nutrition-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'nutrition.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const tables = await dataSource.query(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );

    expect(tables.some((table: { name: string }) => table.name === 'nutrition_target')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'food_item')).toBe(true);
    expect(tables.some((table: { name: string }) => table.name === 'food_log_entry')).toBe(true);

    await dataSource.destroy();
  });

  it('creates and persists nutrition target with all fields', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-nutrition-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'nutrition.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const userRepository = dataSource.getRepository(UserProfileEntity);
    const targetRepository = dataSource.getRepository(NutritionTargetEntity);

    const user = userRepository.create({
      heightCm: 180,
      age: 29,
      gender: 'male',
      activityLevel: 'moderate'
    });
    await userRepository.save(user);

    const target = targetRepository.create({
      userId: user.id,
      calories: 2500,
      protein: 180,
      carbs: 250,
      fat: 80,
      date: new Date('2026-02-17')
    });
    await targetRepository.save(target);

    const persistedTarget = await targetRepository.findOne({
      where: { id: target.id }
    });

    expect(persistedTarget).not.toBeNull();
    expect(persistedTarget?.userId).toBe(user.id);
    expect(persistedTarget?.calories).toBe(2500);
    expect(persistedTarget?.protein).toBe(180);
    expect(persistedTarget?.carbs).toBe(250);
    expect(persistedTarget?.fat).toBe(80);
    expect(persistedTarget?.date).toBe('2026-02-17');
    expect(persistedTarget?.id).toBeTruthy();

    await dataSource.destroy();
  });

  it('creates and persists food item with all fields', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-nutrition-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'nutrition.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const foodItemRepository = dataSource.getRepository(FoodItemEntity);

    const foodItem = foodItemRepository.create({
      name: 'Chicken Breast',
      calories: 165,
      protein: 31,
      carbs: 0,
      fat: 3.6,
      servingSizeGrams: 100
    });
    await foodItemRepository.save(foodItem);

    const persistedFoodItem = await foodItemRepository.findOne({
      where: { id: foodItem.id }
    });

    expect(persistedFoodItem).not.toBeNull();
    expect(persistedFoodItem?.name).toBe('Chicken Breast');
    expect(persistedFoodItem?.calories).toBe(165);
    expect(persistedFoodItem?.protein).toBe(31);
    expect(persistedFoodItem?.carbs).toBe(0);
    expect(persistedFoodItem?.fat).toBe(3.6);
    expect(persistedFoodItem?.servingSizeGrams).toBe(100);
    expect(persistedFoodItem?.createdAt).toBeInstanceOf(Date);
    expect(persistedFoodItem?.id).toBeTruthy();

    await dataSource.destroy();
  });

  it('creates and persists food log entry linked to user and food item', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-nutrition-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'nutrition.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const userRepository = dataSource.getRepository(UserProfileEntity);
    const foodItemRepository = dataSource.getRepository(FoodItemEntity);
    const foodLogRepository = dataSource.getRepository(FoodLogEntryEntity);

    const user = userRepository.create({
      heightCm: 175,
      age: 30,
      gender: 'female',
      activityLevel: 'light'
    });
    await userRepository.save(user);

    const foodItem = foodItemRepository.create({
      name: 'Oatmeal',
      calories: 68,
      protein: 2.4,
      carbs: 12,
      fat: 1.4,
      servingSizeGrams: 40
    });
    await foodItemRepository.save(foodItem);

    const foodLogEntry: FoodLogEntryEntity = foodLogRepository.create({
      userId: user.id,
      foodItemId: foodItem.id,
      mealType: MealType.BREAKFAST,
      quantity: 2.5,
      date: new Date('2026-02-17')
    } as any) as any;
    await foodLogRepository.save(foodLogEntry);

    const persistedEntry = await foodLogRepository.findOne({
      where: { id: foodLogEntry.id }
    });

    expect(persistedEntry).not.toBeNull();
    expect(persistedEntry?.userId).toBe(user.id);
    expect(persistedEntry?.foodItemId).toBe(foodItem.id);
    expect(persistedEntry?.mealType).toBe(MealType.BREAKFAST);
    expect(persistedEntry?.quantity).toBe(2.5);
    expect(persistedEntry?.date).toBe('2026-02-17');
    expect(persistedEntry?.id).toBeTruthy();

    await dataSource.destroy();
  });

  it('supports all meal types', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-nutrition-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'nutrition.sqlite');
    const dataSource = createDataSource(databasePath);
    await dataSource.initialize();

    const userRepository = dataSource.getRepository(UserProfileEntity);
    const foodItemRepository = dataSource.getRepository(FoodItemEntity);
    const foodLogRepository = dataSource.getRepository(FoodLogEntryEntity);

    const user = userRepository.create({
      heightCm: 170,
      age: 25,
      gender: 'male',
      activityLevel: 'active'
    });
    await userRepository.save(user);

    const foodItem = foodItemRepository.create({
      name: 'Generic Food',
      calories: 100,
      protein: 10,
      carbs: 10,
      fat: 10,
      servingSizeGrams: 100
    });
    await foodItemRepository.save(foodItem);

    const mealTypes = [MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER, MealType.SNACK];
    const entries: any[] = [];

    for (const mealType of mealTypes) {
      const entry = foodLogRepository.create({
        userId: user.id,
        foodItemId: foodItem.id,
        mealType,
        quantity: 1,
        date: new Date('2026-02-17')
      } as any);
      entries.push(entry);
    }

    await foodLogRepository.save(entries as any);

    const persistedEntries = await foodLogRepository.find({
      where: { userId: user.id }
    });

    expect(persistedEntries).toHaveLength(4);
    expect(persistedEntries.map(e => e.mealType).sort()).toEqual([MealType.BREAKFAST, MealType.DINNER, MealType.LUNCH, MealType.SNACK]);

    await dataSource.destroy();
  });

  it('persists nutrition data across restarts', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'workout-tracker-nutrition-'));
    tempDirs.push(tempDir);

    const databasePath = join(tempDir, 'nutrition.sqlite');

    const firstDataSource = createDataSource(databasePath);
    await firstDataSource.initialize();

    const userRepository = firstDataSource.getRepository(UserProfileEntity);
    const targetRepository = firstDataSource.getRepository(NutritionTargetEntity);
    const foodItemRepository = firstDataSource.getRepository(FoodItemEntity);
    const foodLogRepository = firstDataSource.getRepository(FoodLogEntryEntity);

    const user = userRepository.create({
      heightCm: 182,
      age: 29,
      gender: 'male',
      activityLevel: 'very_active'
    });
    await userRepository.save(user);

    const target = targetRepository.create({
      userId: user.id,
      calories: 3000,
      protein: 200,
      carbs: 350,
      fat: 90,
      date: new Date('2026-02-17')
    });
    await targetRepository.save(target);

    const foodItem = foodItemRepository.create({
      name: 'Greek Yogurt',
      calories: 59,
      protein: 10,
      carbs: 3.6,
      fat: 0.4,
      servingSizeGrams: 100
    });
    await foodItemRepository.save(foodItem);

    const foodLogEntry = foodLogRepository.create({
      userId: user.id,
      foodItemId: foodItem.id,
      mealType: MealType.SNACK,
      quantity: 1.5,
      date: new Date('2026-02-17')
    } as any);
    await foodLogRepository.save(foodLogEntry);

    await firstDataSource.destroy();

    const secondDataSource = createDataSource(databasePath);
    await secondDataSource.initialize();

    const persistedTarget = await secondDataSource.getRepository(NutritionTargetEntity).findOne({
      where: { userId: user.id }
    });

    const persistedFoodItem = await secondDataSource.getRepository(FoodItemEntity).findOne({
      where: { id: foodItem.id }
    });

    const persistedFoodLog = await secondDataSource.getRepository(FoodLogEntryEntity).findOne({
      where: { userId: user.id }
    });

    expect(persistedTarget).not.toBeNull();
    expect(persistedTarget?.calories).toBe(3000);
    expect(persistedTarget?.protein).toBe(200);

    expect(persistedFoodItem).not.toBeNull();
    expect(persistedFoodItem?.name).toBe('Greek Yogurt');
    expect(persistedFoodItem?.protein).toBe(10);

    expect(persistedFoodLog).not.toBeNull();
    expect(persistedFoodLog?.mealType).toBe(MealType.SNACK);
    expect(persistedFoodLog?.quantity).toBe(1.5);

    await secondDataSource.destroy();
  });
});
