import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { MealType } from '../entities/meal-type.enum';

export class CreateFoodLogEntryDto {
  @IsString()
  foodItemId!: string;

  @IsEnum(MealType)
  mealType!: MealType;

  @IsNumber()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsDateString()
  date?: string;
}
